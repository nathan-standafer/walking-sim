import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { floorAt } from '../src/route.js'
import {
  streetCrowd,
  stationCrowd,
  arcadeCrowd,
  updateStreet,
  cruiseCrowd,
  circuit,
} from '../src/crowd-paths.js'
import { pose } from '../src/crowd-motion.js'
import { readFileSync } from 'node:fs'

test('The paths stay on the bridge and both embankments for a full circuit', () => {
  const street = []
  let seed = 548
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  streetCrowd((a) => street.push({ ...a, stride: 1.28, scale: 1 }), random)
  stationCrowd((a) => {
    if (a.y === 1.35) street.push(a)
  })
  const camera = { x: 0, y: 7.39, z: 0 }
  for (let t = 0; t < 343; t += 0.41) {
    updateStreet(street, t, camera)
    for (const a of street) {
      const h = floorAt(a.x, a.z, a.y)
      assert.ok(h !== null && Math.abs(h - a.y) < 0.03, JSON.stringify([a.x, a.y, a.z, h]))
      assert.ok(Number.isFinite(a.yaw))
    }
  }
})
test('Arcade walkers stay on the upper streets through a full circuit', () => {
  const visitors = []
  arcadeCrowd(
    (a) => visitors.push({ ...a, stride: 1.28, scale: 1 }),
    () => 0.5
  )
  assert.equal(visitors.length, 60)
  for (let t = 0; t < 72; t += 0.25) {
    updateStreet(visitors, t, { x: 24, y: 7.44, z: 1.1 })
    for (const a of visitors) {
      assert.ok(Number.isFinite(a.yaw))
      assert.ok(Math.abs(floorAt(a.x, a.z, a.y) - a.y) < 0.02, JSON.stringify([a.x, a.y, a.z]))
    }
  }
})
test('Walkers round the ends without changing speed or snapping at the loop seam', () => {
  for (const bridge of [true, false]) {
    const track = circuit(-3, 6, 1, 0.86, bridge)
    const point = {},
      next = {}
    for (let d = -1; d < track.length + 0.01; d += 0.003) {
      track.at(d, point)
      track.at(d + 0.001, next)
      assert.ok(Math.abs(0.001 - Math.hypot(point.x - next.x, point.z - next.z)) < 1e-7)
      assert.ok(Math.cos(next.yaw - point.yaw) > 0.99999)
    }
  }
})
test('Each passenger occupies a different bench seat inside the cruiser', () => {
  const boat = []
  cruiseCrowd((a) => boat.push(a))
  assert.equal(boat.length, 24)
  assert.equal(new Set(boat.map((a) => [a.x, a.z].join(','))).size, 24)
  for (const a of boat) {
    assert.ok(a.aboard && a.seat === 1.32 && Math.abs(a.x) < 1.51 && Math.abs(a.z) < 3.2)
  }
})
const raw = readFileSync(new URL('../public/models/crowd.glb', import.meta.url))
const { nodes, skins } = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)))
test('All 18 rigs have three mesh levels and continuous foot motion through toe-off', () => {
  assert.equal(skins.length, 18)
  for (const [index, skin] of skins.entries()) {
    assert.deepEqual(
      nodes.filter((n) => n.skin === index).map((n) => n.extras.lod),
      [0, 1, 2]
    )
    const joints = skin.joints.map((i) => {
      const v = new Vector3()
      while (i !== -1 && nodes[i].translation) {
        v.add(new Vector3().fromArray(nodes[i].translation))
        i = nodes.findIndex((n) => n.children?.includes(i))
      }
      return v
    })
    assert.equal(joints.length, 15)
    const actor = { action: 'walk', stride: 1.25, phase: 0, tempo: 1, joints }
    for (const foot of [5, 11]) {
      let last
      for (let i = 0; i <= 200; i++) {
        actor.strides = i / 200
        const ankle = joints[foot].clone().applyMatrix4(pose(actor, i / 200)[foot])
        if (last) assert.ok(ankle.distanceTo(last) < 0.024, 'Discontinuous ankle at ' + i)
        last = ankle
      }
    }
  }
})

test('The Ebisu queue fits between the tower feet and leaves the shop windows accessible', () => {
  const people = []
  stationCrowd((a) => people.push(a))
  assert.equal(people.length, 42)
  for (const [i, a] of people.entries()) {
    if (a.y === 2.01) {
      // The upper queue occupies the reserved strip inside the truss.
      assert.ok(a.x < -10.72 && a.x > -12.69 && Math.abs(a.z + 52.4) < 6.46)
      assert.equal(floorAt(-13.2, a.z, a.y), 2.01)
    } else assert.equal(floorAt(a.x, a.z, a.y), 1.35)
    for (const b of people.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.66)
  }
})
