// Check the actual batches, joint transforms and boat attachment in WebGL.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const url = new URL(process.env.BASE_URL || 'http://localhost:5173/')
  url.searchParams.set('capture', '1')
  await page.goto(url.href)
  await page.waitForFunction(() => window.test)
  const stats = await page.evaluate(() => {
    const {
      crowd: { actors },
      boat,
      draw,
      setView,
    } = window.test
    const scene = boat.parent
    const batches = scene.children.filter((m) => m.geometry?.attributes.actor)
    const gl = document.querySelector('canvas').getContext('webgl2')
    const jointData = batches[0].material.uniforms.palettes.value.image.data
    const samples = new Map()
    const moving = new Set()
    let passengers = 0
    const rooms = new Set()
    for (const a of actors) if (a.room !== undefined) rooms.add(a.room)
    for (const view of [18, 19, 20, 9, 10, 11, 12, 14, 15, 16, 17, 6, 0, 2, 3, 21, 22, 23]) {
      setView(view)
      for (const t of [0, 0.41, 1.2]) {
        draw(t)
        const visible = new Set()
        let aboard = 0
        for (const m of batches) {
          for (let i = 0; i < m.count; i++) {
            const id = m.geometry.attributes.actor.getX(i)
            const a = actors[id]
            if (visible.has(id) || !m.name.startsWith(a.name + ' '))
              throw new Error('Invalid crowd instance ' + id)
            visible.add(id)
            const start = id * 256
            const bones = jointData.slice(start, start + 240)
            if (!bones.every(Number.isFinite)) throw new Error('Non-finite bone matrix')
            if (samples.has(id) && bones.some((v, j) => Math.abs(samples.get(id)[j] - v) > 0.0001))
              moving.add(a.action)
            samples.set(id, bones)
            if (a.aboard) {
              aboard++
              const z = m.instanceMatrix.array[i * 16 + 14]
              if (Math.abs(z - boat.position.z - a.z) > 0.0001) throw new Error('Detached rider')
            }
          }
        }
        if (view === 20) {
          if (aboard !== 24) throw new Error('Unexpected passenger count ' + aboard)
          passengers = aboard
        }
        if (gl.getError()) throw new Error('WebGL error at ' + view)
      }
    }
    return {
      actors: actors.length,
      models: new Set(actors.map((a) => a.name)).size,
      batches: batches.length,
      rooms: rooms.size,
      passengers,
      arcade: actors.filter((a) => a.arcade).length,
      street: actors.filter((a) => !a.arcade && !a.aboard && !a.mart && a.room === undefined).length,
      actions: Object.fromEntries(
        Object.entries(Object.groupBy(actors, (a) => a.action)).map(([key, v]) => [key, v.length])
      ),
      animated: [...moving].sort(),
    }
  })
  console.log(stats)
  assert.equal(stats.models, 18)
  assert.equal(stats.batches, stats.models * 3)
  assert.equal(stats.rooms, 61)
  assert.equal(stats.passengers, 24)
  assert.equal(stats.street, 171)
  assert.equal(stats.arcade, 60)
  assert.equal(stats.actions.dine, 205)
  assert.equal(stats.actions.cook, 99)
  assert.deepEqual(stats.animated, Object.keys(stats.actions).sort())
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
