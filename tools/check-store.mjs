// Run deterministic input against the actual game and the same generated
// meshes used for rendering. Supports both an offline file and the dev server.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1240, height: 775 } })
  const url = new URL(process.env.BASE_URL || 'http://localhost:5173/')
  url.searchParams.set('capture', '1')
  url.searchParams.set('view', '6')
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(url.href)
  await page.waitForFunction(() => window.test)
  const frame = (frames) =>
    page.evaluate((frames) => {
      const { sim, boat, draw } = window.test
      window.clock ??= 0
      for (let i = 0; i < frames; i++) sim.update(1 / 60, (window.clock += 1 / 60), boat)
      draw(window.clock)
      const scene = boat.parent
      const location = sim.p
      const sprites = scene.getObjectByName('VisitorSprites')
      return {
        location,
        sprites: sprites?.geometry.attributes.origin.count ?? 0,
        meshes: sprites
          ? []
          : ['Camilo', 'Juliette', 'Vivian'].map((name) => {
              const model = scene.getObjectByName(name)
              let triangles = 0
              model.traverseVisible((part) => {
                if (part.isMesh) triangles += part.geometry.index.count / 3
              })
              return triangles
            }),
        sliders: [-1, 1].map((s) => s * scene.getObjectByName('slider' + s).position.z),
        glass: [-1, 1].map((s) => s * scene.getObjectByName('glazing' + s).position.z),
      }
    }, frames)
  const start = await frame(0)
  assert.equal(start.location.name, 'Tonbori Mart')
  if (existsSync(new URL('../public/models/visitors.glb', import.meta.url))) {
    assert.equal(start.meshes.length, 3)
    assert.ok(start.meshes.every((n) => n > 10000))
  } else {
    assert.equal(start.sprites, 3)
  }
  assert.ok(start.sliders.every((n) => n === 0))
  await page.keyboard.down('w')
  const approach = await frame(70)
  assert.ok(approach.sliders.every((n) => n > 0 && n < 1))
  const threshold = await frame(65)
  assert.ok(threshold.sliders.every((n) => n > 1))
  assert.deepEqual(threshold.sliders, threshold.glass)
  const inside = await frame(120)
  assert.equal(inside.location.h, 2.025)
  assert.ok(inside.location.x > 18 && inside.sliders.every((n) => n === 0))
  await page.keyboard.up('w')
  await page.keyboard.down('s')
  const exit = await frame(120)
  assert.ok(exit.sliders.every((n) => n > 1))
  const outside = await frame(135)
  await page.keyboard.up('s')
  assert.ok(Math.abs(outside.location.x - start.location.x) < 0.001 && outside.sliders.every((n) => n === 0))
  assert.deepEqual(errors, [])
  console.log('Walked both directions through the automatic doors.', {
    sprites: start.sprites,
    triangles: start.meshes,
  })
} finally {
  await browser.close()
}
