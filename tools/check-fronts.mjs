// Check actual GPU renders and geometry, including rooms beyond the walk limits.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { shopViews } from '../src/route.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 450 } })
  const url = new URL(process.env.BASE_URL || 'http://localhost:5173/')
  url.searchParams.set('capture', '1')
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url.href)
  await page.waitForFunction(() => window.test)
  const shops = await page.evaluate(() => {
    const { boat, draw, setView } = window.test
    const gl = document.querySelector('canvas').getContext('webgl2')
    const sample = new Uint8Array(128 * 128 * 4)
    return boat.parent.children
      .filter((m) => m.userData.shop)
      .map((m) => {
        const { side, z, style, depth, simpleCount } = m.userData.shop
        const { index, attributes } = m.geometry
        const { position, kind } = attributes
        let furnished = 0,
          wall = 0,
          front = 0
        for (let i = 0; i < position.count; i++) {
          const d = -position.getZ(i),
            y = position.getY(i)
          if (d > depth - 0.15) wall++
          if (d < 0.1) front++
          if (
            d > 0.44 &&
            d < depth - 0.54 &&
            y > 0.12 &&
            y < 2.72 &&
            Math.abs(position.getX(i)) < 3.1 &&
            kind.getX(i) < 10
          )
            furnished++
        }
        const distance = Math.abs(z) < 13 ? 13.8 : side < 0 && Math.abs(z + 52.4) < 10.4 ? 13.14 : 12.14
        setView([side * distance, 3.69, z, (side * Math.PI) / 2, -0.048])
        draw(0)
        gl.readPixels(296, 161, 128, 128, gl.RGBA, gl.UNSIGNED_BYTE, sample)
        let min = 255,
          max = 0
        for (let i = 0; i < sample.length; i += 4) {
          min = Math.min(sample[i], min)
          max = Math.max(sample[i], max)
        }
        return {
          side,
          z,
          style,
          depth,
          wall,
          furnished,
          front,
          contrast: max - min,
          indices: index.count,
          simpleCount,
          err: gl.getError(),
        }
      })
  })
  assert.equal(shops.length, 61)
  assert.equal(new Set(shops.map((s) => s.side + '/' + s.z)).size, 61)
  assert.equal(new Set(shops.map((s) => s.style)).size, 9)
  for (const s of shops) {
    assert.ok(s.wall > 0 && s.furnished > 100 && s.front > 0 && s.depth >= 4.9, JSON.stringify(s))
    assert.ok(s.simpleCount > 0 && s.simpleCount <= s.indices)
    assert.ok(s.contrast > 30 && s.err === 0, JSON.stringify(s))
  }
  await page.keyboard.press('1')
  for (const view of [...shopViews, shopViews[0]]) {
    await page.keyboard.press('b')
    const state = await page.evaluate(() => {
      const { sim, boat, draw } = window.test
      draw(0)
      const p = sim.p
      const rooms = boat.parent.children.filter((m) => m.userData.shop)
      const nearest = rooms.find(
        (m) =>
          Math.sign(p.x) === m.userData.shop.side && Math.abs(p.z - m.position.z) < m.userData.shop.width / 2
      )
      return {
        name: p.name,
        style: nearest?.userData.shop.style,
        near: nearest?.geometry.drawRange.count === Infinity,
        far: rooms.some(
          (m) =>
            m.geometry.drawRange.count === m.userData.shop.simpleCount &&
            m.geometry.index.count > m.geometry.drawRange.count
        ),
      }
    })
    assert.equal(state.name, view.name)
    assert.ok(state.style && view.name.startsWith(state.style), view.name + ' faces ' + state.style)
    assert.ok(state.near && state.far)
  }
  assert.deepEqual(errors, [])
  console.log('Rendered all 61 furnished bays, checked detail switching and cycled the nine shop viewpoints.')
  console.table(
    shops.reduce((totals, s) => {
      totals[s.style] = (totals[s.style] || 0) + 1
      return totals
    }, {})
  )
} finally {
  await browser.close()
}
