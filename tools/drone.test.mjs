import assert from 'node:assert/strict'
import test from 'node:test'
import { outside } from '../src/bridge-layout.js'
import { flightDuration, flightPose } from '../src/drone.js'

test('both passes stay inside the channel and above the boat and bridge crowds', () => {
  let far = 0,
    near = 0
  const crossings = []
  let previous = flightPose(0)
  for (let frame = 1; frame <= flightDuration * 120; frame++) {
    const p = flightPose(frame / 120)
    assert.ok(Object.values(p).every(Number.isFinite))
    assert.ok(Math.abs(p.x) < 5 && p.z > -108 && p.z < 80)
    assert.ok(p.y > 3.8)
    if (Math.abs(p.z) <= outside(p.z < 0 ? -p.x : p.x)) assert.ok(p.y > 8.5)
    if (previous.z > 0 !== p.z > 0) crossings.push(p.y)
    far = Math.min(far, p.z)
    near = Math.max(near, p.z)
    previous = p
  }
  assert.ok(far < -95 && near > 70)
  assert.equal(crossings.length, 2)
  assert.ok(crossings[0] > 18 && crossings[1] < 12)
})

test('the gimbal and flight path turn smoothly through a full lap and across the loop', () => {
  const start = flightPose(0),
    end = flightPose(flightDuration)
  for (const key of Object.keys(start)) {
    const turn = key === 'yaw' ? 2 * Math.PI : 0
    assert.ok(Math.abs(start[key] - end[key] - turn) < 1e-9)
  }
  const rate = 120
  let a = flightPose(-1 / rate),
    b = start
  for (let i = 1; i <= flightDuration * rate + 1; i++) {
    const c = flightPose(i / rate)
    const acceleration = ['x', 'y', 'z'].map((k) => (a[k] - 2 * b[k] + c[k]) * rate ** 2)
    assert.ok(Math.hypot(...acceleration) < 3)
    assert.ok(Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z) * rate < 7)
    assert.ok(Math.abs(c.yaw - b.yaw) * rate < Math.PI / 6)
    assert.ok(Math.abs(c.pitch - b.pitch) * rate < Math.PI / 8)
    assert.ok(Math.abs(c.roll) < (4 * Math.PI) / 180)
    a = b
    b = c
  }
})
