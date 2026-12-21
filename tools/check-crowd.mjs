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
    const lift = scene.getObjectByName('liftCab')
    const lights = scene.getObjectByName('liftLighting')
    const batches = scene.children.filter((m) => m.geometry?.attributes.actor)
    const interiors = scene.getObjectByName('Gondola interiors')
    const carriage = scene.getObjectByName('Gondola carriers')
    const windows = scene.getObjectByName('Gondola glazing')
    if ([carriage, interiors, windows].some((m) => m.count !== 32)) throw new Error('Missing gondola meshes')
    const relief = scene.getObjectByName('Ebisu • painted relief')?.geometry
    if (!relief?.index.count) throw new Error('Missing relief')
    relief.computeBoundingBox()
    const { min, max } = relief.boundingBox
    if (max.x - min.x < 2 || min.y < 19.6 || max.y > 37 || min.z < -59.55 || max.z > -45.25)
      throw new Error('Relief out of position')
    const wheelRiders = new Set()
    const gl = document.querySelector('canvas').getContext('webgl2')
    const jointData = batches[0].material.uniforms.palettes.value.image.data
    const samples = new Map()
    const moving = new Set()
    let passengers = 0
    const rooms = new Set()
    for (const a of actors) if (a.room !== undefined) rooms.add(a.room)
    for (const view of [
      18, 19, 20, 9, 10, 11, 12, 14, 15, 16, 17, 6, 0, 2, 3, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32,
      33, 34, 35, 36, 37, 38,
    ]) {
      setView(view)
      for (const t of view === 25
        ? [0, 14, 24, 32, 141, 338, 523, 731, 900]
        : view === 27
          ? [30, 33, 39, 45]
          : [0, 0.41, 1.2]) {
        draw(t)
        if (lift.position.y !== lights.position.y || (t === 24 && lift.position.y < 23))
          throw new Error('Glass lift or its lights missed the expected position')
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
            if (a.gondola !== undefined) {
              wheelRiders.add(a.id)
              const base = a.gondola * 16
              const seat = interiors.instanceMatrix.array
              for (let axis = 0; axis < 3; axis++) {
                const q = base + axis
                const cabin = seat[q + 12]
                if (
                  carriage.instanceMatrix.array[q + 12] !== cabin ||
                  windows.instanceMatrix.array[q + 12] !== cabin ||
                  seat[base + 5] !== 1
                )
                  throw new Error('Misaligned cabin ' + a.gondola)
                const target = seat[q] * a.x + seat[q + 4] * a.y + seat[q + 8] * a.z + cabin
                if (Math.abs(m.instanceMatrix.array[16 * i + 12 + axis] - target) > 0.0001)
                  throw new Error('Detached gondola rider ' + id)
              }
            }
            if (a.aboard) {
              aboard++
              const frame = boat.matrix.elements
              for (let k = 0; k < 3; k++) {
                const target = frame[k] * a.x + frame[k + 4] * a.y + frame[k + 8] * a.z + frame[k + 12]
                if (Math.abs(m.instanceMatrix.array[i * 16 + 12 + k] - target) > 0.0001)
                  throw new Error('Detached rider')
              }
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
      wheelRiders: wheelRiders.size,
      street: actors.filter(
        (a) => a.gondola === undefined && !a.arcade && !a.aboard && !a.mart && a.room === undefined
      ).length,
      actions: Object.fromEntries(
        Object.entries(Object.groupBy(actors, (a) => a.action)).map(([key, v]) => [key, v.length])
      ),
      animated: [...moving].sort(),
    }
  })
  console.log(stats)
  assert.equal(stats.models, 18)
  assert.equal(stats.batches, stats.models * 3)
  assert.equal(stats.rooms, 108)
  assert.equal(stats.passengers, 24)
  assert.equal(stats.wheelRiders, 64)
  assert.equal(stats.street, 213)
  assert.equal(stats.arcade, 60)
  assert.equal(stats.actions.dine, 339)
  assert.equal(stats.actions.cook, 109)
  assert.equal(stats.actions.play, 12)
  assert.deepEqual(stats.animated, Object.keys(stats.actions).sort())
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
