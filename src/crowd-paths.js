import { edge, outside, rampHeight } from './bridge-layout.js'
import { clamp, quay } from './route.js'

// Traversed by arc length, including the ends, so turns are continuous and
// the stride rate can use actual metres travelled instead of elapsed frames.
const pi = Math.PI
export function circuit(a, b, center, r, bridge = false) {
  const line = b - a,
    bend = pi * r,
    length = 2 * (line + bend)
  return {
    length,
    bridge,
    at(dist, out) {
      let d = ((dist % length) + length) % length,
        along,
        across,
        angle
      if (d < line) {
        along = a + d
        across = center + r
        angle = 0
      } else if (d < line + bend) {
        angle = (d - line) / r
        along = b + Math.sin(angle) * r
        across = center + Math.cos(angle) * r
      } else if (d < line * 2 + bend) {
        along = b - (d - line - bend)
        across = center - r
        angle = pi
      } else {
        angle = pi + (d - line * 2 - bend) / r
        along = a + Math.sin(angle) * r
        across = center + Math.cos(angle) * r
      }
      out.x = bridge ? along : across
      out.z = bridge ? across : along
      out.yaw = bridge ? pi / 2 + angle : -angle
    },
  }
}

export const walkNames = [
  'jacket',
  'worker',
  'grandpa',
  'bomber',
  'street',
  'commuter',
  'student',
  'hood',
  'shoulderbag',
]
const locals = [
  'pleats',
  'student',
  'coat',
  'grandpa',
  'grandma',
  'worker',
  'parka',
  'sweater',
  'jacket',
  'shoulderbag',
  'hood',
  'street',
  'bomber',
]
export function streetCrowd(add, random) {
  function lane(y, track, count, speed, start) {
    const gap = track.length / count
    // A few walkers fall in alongside a companion. Give the pair the same
    // speed curve and keep a little fore/aft separation on hairpin turns.
    const order = [...walkNames]
    for (let i = order.length - 1; i > 0; i--) {
      const k = Math.floor(random() * (i + 1))
      ;[order[i], order[k]] = [order[k], order[i]]
    }
    for (let i = 0; i < count; i++) {
      const offset = (track.length + start + gap * (i + 0.82 * (random() - 0.5))) % track.length
      const pair = track.bridge && [1, 6, 9].includes(i)
      const pulse = random() * 2 * pi
      const drift = track.bridge ? 0.39 : 0.073
      const base = { track, offset, speed, y, action: 'walk', pulse, drift }
      const name = order[i % order.length]
      add({ ...base, name, lateral: pair ? -0.384 : 0 })
      if (pair) add({ ...base, name: order[(i + 4) % order.length], lateral: 0.41, offset: offset + 0.24 })
    }
  }
  let n = 0
  function watch(x, y, z, yaw, chat = false) {
    const action = chat
      ? 'talk'
      : ['photo', 'watch', 'watch', 'phone', 'watch', 'watch', 'watch', 'watch'][n % 8]
    const name =
      action === 'photo' || action === 'phone'
        ? ['jacket', 'grandpa'][n % 2]
        : locals[(n * 3 + 4) % locals.length]
    add({ x, y, z, name, action, yaw: yaw + (random() - 0.5) * (chat ? 0.42 : 0.77) })
    n++
  }
  // Both sides of the bridge, with the centre open for crossing.
  lane(5.72, circuit(-12.43, 12.43, -2.04, 0.81, true), 13, 1.18, 3.1)
  lane(5.72, circuit(-12.61, 12.61, 2.12, 0.852, true), 13, 1.32, 1.4)
  for (const side of [-1, 1]) {
    const facing = side > 0 ? 0 : pi
    for (const x of [-9.01, -8.16, -6.64, -5.67, -3.57, -2.58, 3.6, 4.56, 6.82, 7.8, 9.28]) {
      const chat = x === -6.64 || x === -5.67 || x === 6.82 || x === 7.8
      const angle = x === -6.64 || x === 6.82 ? 1.38 : -1.45
      const u = x * side
      const ramp = !chat && Math.abs(x) < 5
      const v = (ramp ? outside(u) : edge(x)) - 0.62 - 0.33 * random()
      watch(x, ramp ? rampHeight(u) + 0.01 : 5.72, side * v, facing + (chat ? side * angle : 0), chat)
    }
    for (const x of [-10.2, 2.1 * side, 10.87]) {
      const z = side * (edge(x) - 1.55)
      watch(x - 0.39, 5.72, z, 1.15, true)
      watch(x + 0.39, 5.72, z + 0.22, -1.84, true)
    }
    // The lower embankments pass beneath the bridge. Upper routes stop
    // before the stairs, planters and wheel supports.
    lane(1.35, circuit(-108, 77, side * 8.82, 0.414), 13, 1.16, side > 0 ? 14 : 11)
    lane(2.01, circuit(15.2, 78, side * 12.669, 0.452), 8, 1.065, side > 0 ? 7 : 12)
    if (side > 0) lane(2.01, circuit(-109, -15.2, 12.67, 0.452), 13, 1.18, 14)
    else {
      lane(2.01, circuit(-109, -65, -12.67, 0.452), 6, 1.12, 2)
      lane(2.01, circuit(-40, -15.2, -12.67, 0.452), 4, 1.05, 3)
    }
    for (const z of [-95, -84, -83.14, -28.49, -27.52, 20, 21.12, 47, 47.96, 53.6, 60, 60.91, 72.05]) {
      watch(
        side * (10.95 + 0.31 * random()),
        2.01,
        z,
        (-side * pi) / 2 + (z === 20 ? 1.09 : z === 21.12 ? -1.1 : 0) * side,
        z === 20 || z === 21.12
      )
    }
    for (const z of side === 1
      ? [-94.68, -93.76, -25, 31, 31.98, 44.4, 45.29]
      : [-60.72, -59.8, -25, 37.68, 38.61, 51.5, 52.39]) {
      const front = quay(side, z)
      watch(side * (front < 7.5 ? front + 0.61 : 9.794), 1.35, z, (-side * pi) / 2)
    }
  }
}

// Distance is analytic, so a capture at a specified time is repeatable.
// Neighbours speed up and slow down independently without overtaking.
export function walk(a, t, eye) {
  const time = t * a.speed
  const distance = time + a.offset + 0.193 * Math.sin(a.pulse + time * 0.718)
  a.track.at(distance, a)
  a.strides = distance / (a.stride * a.scale)
  const direction = a.yaw
  const sx = Math.sin(direction),
    cx = Math.cos(direction)
  const wave = a.pulse + time * 0.522
  let drift = a.lateral + a.drift * Math.sin(wave)
  a.yaw += 0.522 * a.drift * Math.cos(wave)
  if (Math.abs(a.y + 1.68 - eye.y) < 0.46) {
    const dx = eye.x - a.x,
      dz = eye.z - a.z
    const side = dx * cx - dz * sx - drift
    const along = dx * sx + dz * cx
    // Retain the chosen passing side until the pedestrian is clear.
    if (Math.abs(along) > 2.5 || Math.abs(side) > 1.3 || !a.pass) a.pass = side > 0 ? -1 : 1
    const u = clamp((2.46 - Math.abs(along)) / 1.9, 0, 1)
    const shift = clamp(0.74 + side * a.pass, 0, 0.805)
    drift += a.pass * shift * u * u * (3 - 2 * u)
  } else a.pass = 0
  a.x += drift * cx
  a.z -= drift * sx
}
function bound(a) {
  if (!a.track.bridge) {
    const max = a.y < 2 ? (Math.abs(a.z) < 5.45 ? 9.3 : 9.45) : 13.51
    a.x = Math.sign(a.x) * clamp(Math.abs(a.x), a.y < 2 ? 7.93 : 12.01, max)
  }
}

// Keep shoulders separated when lanes converge at the ends of a route.
// Only walkers yield. Conversational groups stay at their chosen landmarks.
export function updateStreet(street, t, eye) {
  for (const a of street) if (a.track) walk(a, t, eye)
  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < street.length; i++) {
      const a = street[i]
      for (let j = i + 1; j < street.length; j++) {
        const b = street[j]
        if (a.y !== b.y || (!a.track && !b.track)) continue
        const x = a.x - b.x,
          z = a.z - b.z
        const d2 = x * x + z * z
        if (d2 > 0.4356) continue
        const d = Math.max(0.001, Math.sqrt(d2))
        const gap = (0.66 - d) / (d * (a.track && b.track ? 2 : 1))
        if (a.track) {
          a.x += x * gap
          a.z += z * gap
        }
        if (b.track) {
          b.x -= x * gap
          b.z -= z * gap
        }
      }
      if (a.track) bound(a)
    }
  }
}

// Seat centres mirror the two banks of benches in tools/model.py.
export function cruiseCrowd(add) {
  const passengers = ['grandpa', 'street', 'bomber', 'student', 'shoulderbag', 'hood', 'jacket', 'worker']
  for (let row = 0; row < 7; row++) {
    for (let i = 0; i < 4; i++) {
      if ([2, 9, 16, 27].includes(row * 4 + i)) continue
      const side = i < 2 ? -1 : 1
      const name = passengers[(row * 3 + i * 5) % passengers.length]
      const photo = ['grandpa', 'jacket'].includes(name) && row % 2 === 0
      add({
        name,
        aboard: true,
        action: photo ? 'photo' : 'ride',
        seat: 1.32,
        x: [-1.224, -0.59, 0.59, 1.224][i],
        y: 0,
        z: -3.1 + row * 0.93,
        yaw: pi - side * (photo ? 0.41 : 0.117),
        look: side,
      })
    }
  }
}

// The streets at the ends of the bridge have their own foot traffic.
export function arcadeCrowd(add, random) {
  for (const s of [-1, 1]) {
    const track = circuit(s === 1 ? 15.8 : -47.55, s === 1 ? 47.55 : -15.8, 0, 1.15, true)
    for (let i = 0; i < 21; i++) {
      add({
        arcade: true,
        track,
        speed: 1.21,
        offset: ((i + 0.49 * random()) * track.length) / 21,
        name: walkNames[(i * 5 + 3 + s) % walkNames.length],
        y: 5.72,
        action: 'walk',
        pulse: random() * 2 * pi,
        drift: 0.47,
        lateral: 0,
      })
    }
    for (let n = 0; n < 9; n++) {
      const dir = n % 2 ? 1 : -1
      add({
        arcade: true,
        x: s * (17.98 + n * 3.81),
        y: 5.72,
        z: dir * 2.974,
        yaw: (dir < 0 ? pi : 0) + 0.49 * Math.sin(n * 1.6),
        name: locals[(n * 3 + 3 + s) % locals.length],
        action: 'browse',
      })
    }
  }
}

// Seat centres in the local frame of the rotating four-place bench.
export function wheelCrowd(add, count) {
  // Use only rigs with separate leg weights for the seated pose.
  const figures = [
    'bomber',
    'sweater',
    'hood',
    'street',
    'worker',
    'jacket',
    'grandpa',
    'student',
    'shoulderbag',
  ]
  const parties = [[1, 2], [0, 1, 2], [], [0, 1, 2, 3], [2], [1, 2], [0, 1, 3], [1]]
  for (let gondola = 0; gondola < count; gondola++) {
    for (const place of parties[gondola % parties.length]) {
      const name = figures[(gondola * 2 + place * 5) % figures.length]
      add({
        name,
        gondola,
        action: place === 1 && gondola % 3 === 0 ? 'photo' : 'ride',
        x: -0.261,
        y: -0.787,
        z: (place - 1.5) * 0.503,
        seat: 0.384,
        yaw: pi / 2,
      })
    }
  }
}

// Leave the through lane behind the station queue and the travelling
// pedestrian lanes on the lower path clear. Keep groups off the posts.
export function stationCrowd(add) {
  let n = 0
  function group(x, z, count) {
    for (let j = 0; j < count; j++) {
      const photo = n % 7 === 0,
        pair = count === 2 && !photo
      add({
        x: x + 0.148 * Math.sin(n * 3.77),
        y: x < -10 ? 2.01 : 1.35,
        z: z + 0.779 * j + 0.052 * Math.cos(n * 2.7),
        name: photo ? (n % 2 ? 'jacket' : 'grandpa') : locals[(n * 5 + 2) % locals.length],
        action: photo ? 'photo' : pair ? 'talk' : n % 4 === 0 ? 'phone' : 'watch',
        yaw:
          (photo ? -pi / 2 : pair ? j * pi + 0.25 : n % 3 === 0 ? pi / 2 : -pi / 2) +
          0.46 * Math.sin(n * 2.36),
      })
      n++
    }
  }
  for (const row of [
    [-11.24, -58.44, 3],
    [-11.13, -55.86, 2],
    [-11.27, -53.16, 4],
    [-11.12, -49.41, 2],
    [-11.36, -47.69, 3],
    [-12.21, -57.87, 2],
    [-12.05, -55.2, 3],
    [-12.29, -51.73, 2],
    [-12.19, -48.98, 3],
    [-7.08, -58.36, 2],
    [-6.95, -55.88, 3],
    [-7.16, -53.19, 2],
    [-7.01, -50.61, 3],
    [-6.96, -47.6, 2],
    [-9.81, -57.53, 2],
    [-9.74, -52.77, 2],
    [-9.71, -49.82, 2],
  ])
    group(...row)
}
