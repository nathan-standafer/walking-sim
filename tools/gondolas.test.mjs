import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ascendingCar, carCount, period, shellRadius, loop, gondolaPose } from '../src/ebisu.js'
import { wheelCrowd } from '../src/crowd-paths.js'

test('32 evenly spaced gondolas finish a complete circuit without intersecting', () => {
  assert.equal(carCount, 32)
  assert.equal(period, 900)
  const delta = 0.1
  let low = Infinity,
    high = -Infinity
  const first = gondolaPose(0, 0)
  for (let k = 0; k <= period / delta; k++) {
    const t = k * delta
    const a = gondolaPose(0, t)
    const next = gondolaPose(0, t + delta)
    const b = gondolaPose(1, t)
    assert.ok(Math.abs(Math.hypot(next.y - a.y, next.z - a.z) - (loop * delta) / period) < 1e-7)
    assert.ok(Math.hypot(b.y - a.y, b.z - a.z) > 2 * shellRadius)
    assert.ok(Math.cos(next.roll - a.roll) > 0.99999)
    assert.ok(Math.abs(next.yaw - a.yaw) < 0.03)
    if (a.y > 12.5) assert.equal(a.yaw, 0)
    low = Math.min(low, a.y - shellRadius)
    high = Math.max(high, a.y + shellRadius)
  }
  assert.ok(low > 9.204 && Math.abs(high - 77.4) < 1e-5)
  assert.equal(first.yaw, Math.PI)
  const last = gondolaPose(0, period)
  for (const key of Object.keys(first)) assert.ok(Math.abs(last[key] - first[key]) < 1e-9)
})

test('The follow camera selects an occupied ascending cabin with a unique seat for every rider', () => {
  const people = []
  wheelCrowd((a) => people.push(a), carCount)
  assert.equal(people.length, 64)
  assert.equal(new Set(people.map((a) => a.gondola + ':' + a.z)).size, people.length)
  const occupied = new Set()
  for (const a of people) {
    assert.ok(a.gondola >= 0 && a.gondola < carCount)
    assert.ok([0, 1, 2, 3].some((i) => a.z === (i - 1.5) * 0.503))
    occupied.add(a.gondola)
  }
  for (let t = 0; t < period; t += 0.5) {
    const i = ascendingCar(t, occupied)
    assert.ok(occupied.has(i))
    assert.ok(gondolaPose(i, t + 1).y > gondolaPose(i, t).y)
  }
})
