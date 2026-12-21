import { test } from 'node:test'
import assert from 'node:assert/strict'
import { access, move, tour, views, landings, quay, arcadeLimit, cruisePose } from '../src/route.js'

test('Every short staircase connects both levels in both directions', () => {
  for (const s of [-1, 1])
    for (const z of access) {
      const p = { x: s * 8.5, z, h: 1.35 }
      move(p, 3.48 * s, 0)
      assert.ok(Math.abs(p.h - 2.01) < 1e-6)
      assert.ok(Math.abs(p.x) > 11.9, 'blocked upper exit at ' + z)
      move(p, -3.48 * s, 0)
      assert.equal(p.h, 1.35)
    }
})
test('Walk under the bridge or climb and come down on the opposite bank', () => {
  for (const s of [-1, 1])
    for (const d of [-1, 1]) {
      const p = { x: s * 8.73, z: d * 15, h: 1.35 }
      move(p, 0, -30 * d)
      assert.equal(p.h, 1.35)
      assert.ok(Math.abs(p.z + 15 * d) < 0.1)
      move(p, s * 3.1, 0)
      move(p, 0, d * 15)
      assert.equal(p.h, 5.71)
      move(p, -s * 23.65, 0)
      move(p, 0, d * 15)
      assert.ok(Math.abs(p.h - 2.01) < 1e-6)
      assert.equal(Math.sign(p.x), -s)
      move(p, s * 3.1, 0)
      assert.equal(p.h, 1.35)
    }
})
test('Railings and ends stop the player even at a large time step', () => {
  for (const s of [-1, 1]) {
    const p = { x: s * 8.5, z: 30, h: 1.35 }
    move(p, -s * 18, 0)
    assert.ok(p.x * s > 7.8)
    move(p, s * 18, 0)
    assert.ok(p.x * s < 10)
    move(p, 0, 300)
    assert.ok(p.z <= 80)
    move(p, 0, -300)
    assert.ok(p.z >= -111)
  }
})
test('Entire guided walk works at multiple frame rates', () => {
  for (const fps of [10, 30, 60, 120]) {
    const p = { ...views[0] }
    for (let j = 1; j < tour.length; j++) {
      const [x, z] = tour[j]
      let i = 0
      while (Math.hypot(p.x - x, p.z - z) > 0.07) {
        assert.ok(i++ < 30 * fps, 'stalled approaching waypoint ' + j)
        const k = Math.min(1, 1.68 / fps / Math.hypot(p.x - x, p.z - z))
        move(p, (x - p.x) * k, (z - p.z) * k)
      }
    }
    assert.equal(p.h, 1.35)
    assert.ok(p.x > 7.8)
  }
})

test('Both shop lanes pass under the bridge and rejoin the upper path', () => {
  for (const side of [-1, 1])
    for (const dir of [-1, 1]) {
      const p = { x: 12 * side, z: 15 * dir, h: 2.01 }
      move(p, 1.84 * side, 0)
      move(p, 0, -15 * dir)
      assert.ok(Math.abs(p.z) < 1e-6)
      assert.equal(p.h, 2.01)
      move(p, -6 * side, 0)
      assert.ok(Math.abs(p.x) >= 12.84)
      move(p, 6 * side, 0)
      assert.ok(Math.abs(p.x) <= 14.23)
      move(p, 0, -15 * dir)
      move(p, -2.07 * side, 0)
      assert.ok(Math.abs(p.x) < 12.3 && Math.abs(p.z + 15 * dir) < 1e-6)
      assert.equal(p.h, 2.01)
    }
})

test('The shop entrance connects to the river and both aisles, with solid fixtures', () => {
  const p = { ...views[5] }
  move(p, 18, 0)
  assert.ok(p.x > 23.48 && p.x <= 23.56)
  move(p, 22.76 - p.x, 0)
  move(p, 0, -4)
  assert.ok(p.z < 26.6)
  move(p, -8, 0)
  assert.ok(p.x > 18.92, 'cashier counter')
  move(p, 0, 4)
  assert.ok(p.z < 28.21, 'left rack')
  move(p, 0, 26.5 - p.z)
  move(p, 22.75 - p.x, 0)
  move(p, 0, 4)
  move(p, 16.99 - p.x, 0)
  move(p, 0, 3.5)
  move(p, 3.4, 0)
  assert.ok(p.x > 20, 'right aisle')
  move(p, 0, -5)
  assert.ok(p.z > 32.8, 'right rack')
  move(p, -12, 0)
  assert.ok(p.x >= 15.34, 'inside of window')
  move(p, 0, 30.5 - p.z)
  move(p, -3.6, 0)
  assert.equal(p.h, 2.01)
  move(p, 0, -2.3)
  move(p, 5, 0)
  assert.ok(p.x <= 14.6, 'outside of window')
})

test('Every viewpoint permits movement including the opening lean over the railing', () => {
  for (const v of views) {
    const p = { ...v }
    move(p, 0, 0.01)
    assert.ok(Math.abs(p.z - v.z - 0.01) < 1e-5, v.name)
  }
})
test('The people by the railing and drinks case have collision volumes', () => {
  const byRiver = { x: 11.3, z: 34.2, h: 2.01 }
  move(byRiver, 0, -3)
  assert.ok(byRiver.z > 33.1)
  const inShop = { x: 22.75, z: 31.5, h: 2.025 }
  move(inShop, 0, 3)
  assert.ok(inShop.z < 33.2)
})

test('Both arcade approaches connect to the bridge above the restaurant lanes', () => {
  for (const s of [-1, 1]) {
    const p = { x: 0, z: 0, h: 5.71 }
    move(p, s * 60, 0)
    assert.equal(p.h, 5.71)
    assert.ok(p.x * s > arcadeLimit - 0.081 && p.x * s <= arcadeLimit)
    move(p, 0, 10 * s)
    assert.ok(p.z * s > 2.97 && p.z * s < 3.06)
    move(p, -p.x, 0)
    assert.ok(Math.abs(p.x) < 0.01)
    assert.equal(p.h, 5.71)
  }
})
test('Lookout rails follow the decking on both shoulders and across every landing', () => {
  for (const s of [-1, 1])
    for (const [z, half, depth] of landings[s]) {
      for (const f of [-1, 1]) {
        for (const [along, out] of [
          [0, depth],
          [half, depth],
          [half + 1, depth * 0.5],
          [half + 2, 0],
        ]) {
          const p = { x: s * 8.67, z: z + f * along, h: 1.35 }
          move(p, -s * 13, 0)
          assert.ok(Math.abs(quay(s, p.z) - (7.5 - out)) < 1e-6)
          assert.ok(s * p.x >= 7.81 - out && s * p.x < 7.891 - out)
          move(p, 0, f * 1.5)
          assert.ok(s * p.x >= quay(s, p.z) + 0.31)
          move(p, 8.65 * s - p.x, 0)
          assert.equal(p.h, 1.35)
          assert.ok(Math.abs(p.x * s - 8.65) < 0.001)
        }
      }
    }
})

test('The turning cruiser and its bow clear even the projecting boarding platforms', () => {
  for (let t = 0; t < 283 / 1.95; t += 0.1) {
    const { x, z, yaw } = cruisePose(t)
    assert.ok(Math.abs(yaw) < 0.25)
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (const side of [-1, 1])
      for (let u = -5.21; u < 5.1; u += 0.1) {
        const offset = x + s * u + side * 1.9 * c
        const along = z + c * u - side * 1.9 * s
        assert.ok(side * offset < quay(side, along) - 0.26)
      }
  }
  assert.ok(cruisePose(33).x < -3)
})

test('The two curved walks descend from the plaza to the mid-stair landings', () => {
  for (const side of [-1, 1]) {
    const p = { x: 0, z: 0, h: 5.71 }
    move(p, 0, 14 * side)
    assert.ok(p.z * side > 8.6 && p.z * side < 9, 'inner rail')
    move(p, 0, -p.z)
    const path = [
      [8.75, 0],
      [8.75, 6.3],
      [7.1, 7.04],
      [5.5, 8.36],
      [3.5, 9.43],
      [0, 10.08],
      [-3.5, 9.45],
      [-6.7, 8.11],
      [-9.6, 8.11],
      [-11.8, 8.11],
      [-11.8, 14],
    ]
    for (const [u, v] of [...path, ...path.slice(0, -1).reverse()]) {
      move(p, u * side - p.x, v * side - p.z)
      assert.ok(Math.hypot(p.x - u * side, p.z - v * side) < 0.01, JSON.stringify([u, v, p]))
      if (u === 0) {
        assert.ok(p.h > 5 && p.h < 5.3)
        move(p, 0, side * 3)
        assert.ok(p.z * side > 10.8 && p.z * side < 11.25, 'outer rail')
        move(p, 0, v * side - p.z)
      }
      if (v === 8.11 && u === -11.8) assert.equal(p.h, 4.52)
      if (v === 14) assert.equal(p.h, 2.01)
    }
    assert.equal(p.h, 5.71)
  }
})
