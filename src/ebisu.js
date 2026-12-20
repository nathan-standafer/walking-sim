// Metres in the canal scene. The origin of the path is the middle of the
// loading area. Both the carriers and their rails use this same centreline.
export const carCount = 32
export const period = 15 * 60
export const shellRadius = 1.54
const radius = 10.2
const base = 10.85 + radius
const crown = 77.4 - shellRadius - radius
const straight = crown - base
const arc = Math.PI * radius
export const loop = 2 * (straight + arc)
export const centre = -52.4
const offset = 1.93
const depth = -11.93

export function path(distance) {
  const d = (((distance + arc / 2) % loop) + loop) % loop
  let y, angle
  if (d < arc) {
    angle = Math.PI - d / radius
    y = base
  } else if (d < arc + straight) {
    angle = 0
    y = base + (d - arc)
  } else if (d < 2 * arc + straight) {
    angle = -(d - arc - straight) / radius
    y = crown
  } else {
    angle = -Math.PI
    y = base + (loop - d)
  }
  return [depth, y - radius * Math.sin(angle), centre + radius * Math.cos(angle), angle]
}

export function gondolaPose(index, t) {
  const d = loop * (index / carCount + t / period)
  const [x, y, z, roll] = path(d)
  // The round carrier follows the rail. Only the passenger compartment
  // turns to face the platform. Its floor always stays horizontal.
  const station = Math.abs(d - Math.round(d / loop) * loop)
  const u = Math.min(1, Math.max(0, (5.65 - station) / 3.1))
  return { x, y, z, roll, yaw: Math.PI * u * u * (3 - 2 * u) }
}

export function tower({ box, pole, panel }, street) {
  const gold = 0xffda32,
    ochre = 0xc79b1a,
    light = 0xffeb60
  const side = radius - offset
  // Four-chord braced columns, set inboard of the moving cabin shells.
  for (const s of [-1, 1]) {
    const mid = centre + s * (side - 0.59)
    for (const x of [-12.66, -11.2]) {
      for (const f of [-1, 1]) {
        const z = mid + 0.49 * f
        // At the station the track passes between the front and rear legs.
        const lower = x < -12 ? -13.99 : -10.1
        const foot = x < -12 ? -13.99 : -11.2
        const points = [
          [foot, 2.01, z],
          [foot, 5.6, z],
          [lower, 7.9, z],
          [lower, base, z],
          [x, base + 2.1, z],
          [x, crown, z],
        ]
        for (let i = 1; i < points.length; i++) pole(points[i - 1], points[i], 0.141, gold, 'truss', 10)
        for (let i = 0; i < 30; i++) {
          const y = 2.01 + ((crown - 2.01) * i) / 30
          const next = 2.01 + ((crown - 2.01) * (i + 1)) / 30
          if (y < base + 2.1) {
            if (y >= 8.3 && next < base)
              pole([lower, y, z], [lower, next, mid - 0.49 * f], 0.047, gold, 'truss')
            if (next < 5.65) pole([foot, y, z], [foot, next, mid - 0.49 * f], 0.053, gold, 'truss')
            continue
          }
          pole([x, y, z], [x, next, mid - 0.49 * f], 0.054, gold, 'truss', 5)
          if (x < -12) {
            pole([x, y, z], [-11.2, next, z], 0.066, ochre, 'truss')
            pole([x, y, z], [-11.2, y, z], 0.07, gold, 'truss')
          }
          if (i % 2 === 0) {
            pole([x, y, z], [x, y + 0.136, z], 0.165, light, 'truss', 8)
            if (f === 1) pole([x, y, z], [x, y, z - 0.98], 0.067, gold, 'truss')
          }
        }
      }
    }
    for (const z of [mid - 0.49, mid + 0.49]) {
      pole([-11.2, 5.35, z], [-13.99, 5.35, z], 0.11, gold, 'truss')
      pole([-11.2, 4.25, z], [-13.99, 5.35, z], 0.056, ochre, 'truss')
      box(-11.2, 2.218, z, 0.43, 0.419, 0.44, 0x454047, 'steel')
    }
    for (let h = 5; h < crown; h += 6) {
      const front = h >= 8 && h < base + 2.1 ? -10.1 : -11.2
      box(front + 0.187, h, mid, 0.2, 0.13, 0.44, 0x443942)
      box(front + 0.302, h + 0.03, mid, 0.045, 0.112, 0.28, 0xffebb5, 'flat')
      street.glow(front + 0.347, h, mid, 1.87, 0xffba43)
    }
  }
  // Guide rails and steel webs. No chords run through the windows.
  const n = 192
  function rail(i, x, inset = 0) {
    const [, y, z, a] = path((loop * i) / n)
    return [x, y + (offset + inset) * Math.sin(a), z - (offset + inset) * Math.cos(a)]
  }
  for (let i = 0; i < n; i++) {
    for (const x of [-12.9, -10.96]) {
      for (const [k, r, c] of [
        [0, 0.096, light],
        [0.54, 0.095, gold],
      ]) {
        pole(rail(i, x, k), rail(i + 1, x, k), r, c, 'truss', 8)
      }
      pole(rail(i, x, (i % 2) * 0.54), rail(i + 1, x, (1 - (i % 2)) * 0.54), 0.047, gold, 'truss', 4)
    }
    pole(rail(i, -12.9, 0.54), rail(i, -10.96, 0.54), 0.079, gold, 'truss')
    pole(rail(i, -12.9, 0.54), rail(i + 1, -10.96, 0.54), 0.054, ochre, 'truss', 4)
    if (i % 2 === 0) pole(rail(i, -12.9), rail(i, -10.96), 0.076, gold, 'truss')
  }
  // Bowed cross braces leave the central opening clear to the sky.
  for (const y of [base + 17, base + 24, base + 34, crown]) {
    for (let i = 0; i < 12; i++) {
      const tie = (j, h) => {
        const t = (j - 6) / 6
        return [-11.73, y + h - 1.21 * (1 - t * t), centre + 7.54 * t]
      }
      for (const h of [0, 1.32]) pole(tie(i, h), tie(i + 1, h), 0.085, gold, 'truss')
      pole(tie(i, (i % 2) * 1.32), tie(i + 1, ((i + 1) % 2) * 1.32), 0.045, light, 'truss')
    }
  }
  // The central truss has a spoked circular motif below the top return.
  const hub = [-11.65, base + 29, centre]
  const ring = (i, r) => [
    hub[0],
    hub[1] + r * Math.sin((i * Math.PI) / 18),
    centre + r * Math.cos((i * Math.PI) / 18),
  ]
  for (let j = 0; j < 36; j++) {
    for (const r of [3.13, 0.39]) pole(ring(j, r), ring(j + 1, r), 0.085, gold, 'truss')
    if (j % 3 === 0) pole(ring(j, 0.4), ring(j, 3.13), 0.059, gold, 'truss')
  }
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      pole(
        [-11.65, hub[1] + s * 4.95, centre + f * 7.51],
        ring(f === 1 ? 0 : 18, 3.13),
        0.074,
        light,
        'truss'
      )
      pole([-11.65, hub[1] + s * 4.95, centre + f * 7.51], ring(s * 9, 3.13), 0.069, ochre, 'truss')
    }
  }
  // Ties under the medallion and the angled braces flanking the cap.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const y = 39.3 + 1.56 * j
      pole(
        [-11.58, y, centre + 7.61 * s],
        [-11.58, 45.03, centre + s * (j - 1.5) * 2.98],
        0.072,
        gold,
        'truss'
      )
    }
    pole([-11.6, 36.92, centre + 7.61 * s], [-11.6, 41.84, centre], 0.1, light, 'truss')
    pole([-11.6, 42.21, centre + 7.61 * s], [-11.6, 37.49, centre], 0.077, gold, 'truss')
  }
  // Floodlit fascia on the crossbar above the return.
  box(-11.07, 17.53, centre, 0.29, 2.003, 11.88, 0x583e2a, 'steel')
  panel(
    -10.915,
    17.53,
    centre,
    11.76,
    1.91,
    Math.PI / 2,
    'street',
    [6, 1542, 2042, 1542, 2042, 1786, 6, 1786],
    [1.03, 1.02, 0.97]
  )
  for (const h of [16.54, 18.51]) {
    box(-11.02, h, centre, 0.17, 0.087, 14.74, gold, 'truss')
    for (const z of [-7.25, 7.25]) box(-10.58, h, centre + z, 1.14, 0.092, 0.103, gold, 'truss')
  }
  for (let j = -3; j <= 3; j++) {
    const z = centre + j * 1.784
    pole([-11.15, 18.48, z], [-10.31, 18.94, z], 0.044, ochre)
    box(-10.31, 18.92, z, 0.29, 0.147, 0.413, 0x514b42, 'steel')
    box(-10.31, 18.835, z, 0.216, 0.033, 0.335, 0xffebcc, 'flat')
    street.glow(-10.31, 18.81, z, 1.16, 0xffd478)
  }
  // Short horizontal braces and alternating diagonals behind the station sign.
  for (let h = 14; h <= 19.5; h += 1.83) {
    pole([-13.92, h, centre - 7.73], [-13.92, h, centre + 7.73], 0.093, gold, 'truss')
    if (h > 18) continue
    for (let i = 0; i < 10; i++) {
      const z = centre + 1.53 * (i - 5)
      pole(
        [-13.92, h + (i % 2) * 1.83, z],
        [-13.92, h + ((i + 1) % 2) * 1.83, z + 1.53],
        0.049,
        ochre,
        'truss'
      )
    }
  }
  // Lit boarding threshold below the lowest swept point.
  box(-12.62, 9.055, centre, 3.93, 0.22, 14.28, 0x433944, 'steel')
  box(-10.56, 9.158, centre, 0.14, 0.092, 14.32, 0xffdc96, 'flat')
  box(-10.65, 8.99, centre, 0.16, 0.204, 14.32, 0x8b8383, 'steel')
  for (const y of [5.59, 8.91]) {
    box(-10.51, y, centre, 0.237, 0.071, 14.31, 0x484452, 'steel')
    box(-10.48, y - 0.064, centre, 0.073, 0.055, 14.17, 0xffe9cc, 'flat')
  }
  // The station overhang is recessed above the shop doors.
  for (let j = -3; j <= 3; j++) {
    box(-12.64, 5.512, centre + 2.07 * j, 3.96, 0.123, 0.11, 0x524550, 'steel')
    box(-11.65, 5.409, centre + 2.07 * j, 0.38, 0.081, 0.11, 0xffe1aa, 'flat')
    street.glow(-11.65, 5.35, centre + 2.07 * j, 1.49, 0xffbc7a)
  }
  for (const s of [-1, 1]) {
    box(-13.71, 10.54, centre + s * 5.7, 0.23, 2.76, 0.19, 0xffedc0, 'flat')
    street.glow(-13.56, 10.59, centre + s * 5.7, 3.48, 0xffc488)
  }
}

// Choose an occupied car near the start of the ascent, even when H is
// opened late in a walk. Its index then stays fixed for the whole circuit.
export function ascendingCar(t, occupied) {
  let best,
    nearest = Infinity
  for (const i of occupied) {
    const { y, z } = gondolaPose(i, t)
    const gap = Math.hypot(y - (base - 1.54), z - centre - radius)
    if (gap < nearest) {
      best = i
      nearest = gap
    }
  }
  return best
}
