import assert from 'node:assert/strict'
import test from 'node:test'
import { parcel } from '../src/architecture.js'
import { canalUpper } from '../src/canal-buildings.js'
import { liftFloor } from '../src/quayside.js'

test('the glass lift pauses at its landings and loops without passing the roof', () => {
  for (const [t, floor] of [
    [0, 0],
    [3, 0],
    [9, 2],
    [12, 2],
    [22, 6],
    [25, 6],
    [33, 4],
    [36, 4],
    [44, 0],
  ]) {
    assert.equal(liftFloor(t, 7), floor)
    assert.equal(liftFloor(t + 44, 7), floor)
  }
  for (let i = 0; i < 44 * 60; i++) {
    const position = liftFloor(i / 60, 7)
    assert.ok(position >= 0 && position <= 6)
    assert.ok(Math.abs(position - liftFloor((i + 1) / 60, 7)) < 0.014)
  }
})

test('eighteen canal parcels put furnished rooms behind glass while keeping the shop lane clear', () => {
  const lots = [],
    guests = []
  for (const s of [-1, 1])
    for (let i = -16; i <= 14; i++) {
      const lot = parcel(s, i, 19, 0)
      const panes = [],
        interiors = []
      const point = ([x, y, z]) => {
        assert.ok([x, y, z].every(Number.isFinite))
        assert.ok(s * x > 12 && y > 5, 'structure in walking space')
      }
      const b = {
        mats: {},
        app: { material: () => ({}) },
        moveBatch(key, kind, update) {
          const mesh = { position: {} }
          update(mesh, 22)
          assert.equal(mesh.position.y, lot.floor * (lot.levels - 1))
        },
        quad(points, color, key) {
          points.forEach(point)
          if (key === 'canalGlass') panes.push(...points)
          if (key === 'lining') interiors.push(...points)
        },
        box(x, y, z, w, h, d) {
          point([x, y, z])
          assert.ok([w, h, d].every((v) => v > 0 && Number.isFinite(v)))
        },
        pole(a, b) {
          point(a)
          point(b)
        },
        panel(x, y, z, w, h, angle, key) {
          point([x, y, z])
          assert.ok(!['blocks', 'windows'].includes(key), 'baked window or facade image')
        },
        model(name, x, y, z) {
          point([x, y, z])
        },
      }
      if (!canalUpper(b, lot, guests)) continue
      lots.push([s, i])
      assert.ok(b.mats.canalGlass.transparent && !b.mats.canalGlass.depthWrite)
      assert.ok(panes.length > 0 && interiors.length > 0)
      const depth = (pts) => pts.map((p) => s * p[0])
      assert.ok(Math.max(...depth(interiors)) - Math.min(...depth(panes)) > 2.5)
    }
  assert.deepEqual(lots, [
    [-1, -5],
    [-1, -4],
    [-1, -2],
    [-1, 1],
    [-1, 2],
    [-1, 4],
    [-1, 5],
    [-1, 6],
    [-1, 7],
    [1, -9],
    [1, -8],
    [1, -6],
    [1, -5],
    [1, -4],
    [1, -3],
    [1, 6],
    [1, 8],
    [1, 9],
  ])
  for (const a of guests) {
    const [, side, index] = a.room.split(':').map(Number)
    assert.ok(lots.some(([s, i]) => s === side && i === index))
    const lot = parcel(side, index, 19, 0)
    assert.ok(a.y > 5.71 && a.y < lot.end && a.x * side > 14 && Math.abs(a.z - lot.z) < lot.width / 2)
    if (side === 1 && index === 6) assert.ok(['cook', 'dine'].includes(a.action))
    else assert.equal(a.action, index === 2 ? 'cook' : index === 9 ? 'play' : 'dine')
    if (a.action !== 'cook') assert.ok(a.seat > 0)
    for (const b of guests) {
      if (a === b || a.room !== b.room) continue
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.6, 'overlapping upstairs guests')
    }
  }
})
