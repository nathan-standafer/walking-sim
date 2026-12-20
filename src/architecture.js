import { rect } from './builder.js'

const base = 5.75
const pi = Math.PI
const charcoal = 0x2c2833,
  trim = 0x716574
// Unlit office glass, restaurant windows and deep blue curtain wall panes.
// Sample the original atlas in pieces, so the floors can have their own depths.
const panes = [
  [295, 81, 167, 80],
  [298, 310, 162, 76],
  [292, 715, 157, 83],
  [87, 99, 159, 88],
  [91, 298, 152, 94],
  [83, 728, 157, 105],
  [588, 97, 161, 96],
  [589, 312, 156, 87],
  [590, 505, 155, 91],
  [590, 704, 154, 82],
  [779, 99, 235, 109],
  [780, 322, 233, 98],
  [781, 513, 231, 105],
  [779, 744, 234, 99],
  [1302, 166, 230, 84],
  [1303, 324, 226, 72],
  [1302, 522, 230, 87],
  [1303, 721, 228, 100],
]
const pane = (id) => rect(...panes[id])
const styles = ['terrace', 'service', 'arch', 'glass', 'brick', 'office', 'bay', 'tile']
const plaster = [0xccb393, 0x877370, 0xb48060, 0x756e79, 0xa47465, 0xd4c9b4, 0x948689, 0xa7a3a0]
const mix = (n) => {
  const v = Math.sin(n * 12.9898 + 17.43) * 43758.5453
  return v - Math.floor(v)
}

// The shop partitions stay put. The upper party walls vary independently,
// with common seam positions for both neighbours and clearance for the arcades.
export function parcel(s, i, h, atlas) {
  const edge = (j) =>
    j === 0
      ? i < 0
        ? -4.35
        : 4.35
      : (s > 0 && j === 6) || (s < 0 && [-7, -5].includes(j))
        ? j * 9
        : j * 9 + (mix(j * 33 + s) - 0.5) * 2.65
  const a = edge(i),
    b = edge(i + 1)
  const seed = (i + 31) * 5 + s * 97
  const wheel = s < 0 && [-7, -6, -5].includes(i)
  const index = wheel ? 7 : Math.abs(i * 3 + (s === 1 ? 4 : 1)) % styles.length
  const style = styles[index]
  const floor = 3.16 + mix(seed) * 0.79
  const levels = Math.max(4, Math.round(h / floor))
  const end = base + floor * levels
  const front = wheel
    ? 15.6
    : style === 'terrace' || style === 'service'
      ? 16.58 + mix(seed + 4) * 0.81
      : 14.94 + 1.24 * mix(seed + 7)
  const width = b - a - 0.087
  const z = (a + b) * 0.5
  return { s, i, style, seed, atlas, index, front, z, width, floor, levels, end, wheel }
}

export function buildUpper(b, lot, returns) {
  const { s, style, seed, atlas, index, front: x, z, width: w, floor, levels, end, wheel } = lot
  const { box, pole, panel, quad } = b
  const wall = plaster[index]
  const left = z - w / 2,
    right = z + w / 2
  const angle = (-s * pi) / 2
  const tint = (n, k = 1) => {
    const r = mix(seed * 7 + n * 11)
    const f = (r < 0.17 ? 0.43 : r < 0.5 ? 0.81 : 1.09) * k
    return [f, f * (0.89 + 0.13 * r), f * (0.85 + 0.26 * r)]
  }
  function block(depth, y, u, d, h, width, c, type = 'masonry') {
    box(depth * s, y, u, d, h, width, c, type)
  }
  function rail(d, y, u, width, height = 0.94) {
    for (const a of [0, 0.47, 1]) block(d, y + a * height, u, 0.042, 0.044, width, trim, 'steel')
    const count = Math.ceil(width / 1.22)
    for (let j = 0; j <= count; j++)
      block(d, y + height * 0.5, u + width * (j / count - 0.5), 0.046, height, 0.043, charcoal, 'steel')
  }
  function pipe(d, u, top) {
    pole([d * s, base, u], [d * s, top, u], 0.066, 0x847978, 'steel', 8)
    for (let y = base + 0.45; y < top; y += floor) block(d, y, u, 0.18, 0.069, 0.194, 0x443a42, 'steel')
  }
  const setback = levels >= 6 && !wheel && (index % 2 === 0 || index === 5)
  const top = levels - (setback ? 1 : 0)
  const ledge = base + top * floor
  // Back of the recess, returns, parapet and stepped penthouse.
  block(x + 6.34, (base + ledge) / 2, z, 11.99, ledge - base, w, charcoal)
  for (const f of [-1, 1]) {
    panel(
      s * (x + 6.342),
      (base + ledge) / 2,
      z + f * (w / 2 + 0.007),
      11.97,
      ledge - base,
      f > 0 ? 0 : pi,
      'blocks',
      rect(returns[f > 0 ? 1 : 0] * 256 + 3, 3, 250, 1018),
      [0.52, 0.52, 0.66]
    )
  }
  block((x + 14.15) / 2, base - 0.02, z, x - 14.15 + 1.2, 0.22, w + 0.07, 0x413944)
  block(x + 3, ledge + 0.11, z, 6.89, 0.25, w + 0.04, trim, 'steel')
  if (setback) {
    block(x + 6.5, ledge + floor / 2, z, 9.04, floor, w - 0.13, wall)
    panel(
      (x + 1.966) * s,
      ledge + floor * 0.54,
      z,
      w - 0.76,
      1.43,
      angle,
      'windows',
      pane(index % 2 ? 12 : 1),
      tint(12)
    )
    rail(x + 0.05, ledge + 0.23, z, w - 0.22)
    block(x + 5, end + 0.09, z, 6.48, 0.2, w + 0.07, trim, 'steel')
  }
  const equipment = x + (setback ? 3.88 : 2.41)
  block(equipment, end + 0.89, z + 0.42, 3.17, 1.82, w * 0.44, 0x4d4651)
  if (index === 0 || index === 5) {
    const center = s * (equipment + 1.05)
    for (const dy of [1.78, 2.49, 3.07])
      pole([center, end + dy, z], [center, end + dy + 0.138, z], 1.1, 0x554955, 'steel', 12)
    pole([center, end + 1.81, z], [center, end + 3.09, z], 1.07, 0xb6a697, 'solid', 12)
    pole([center, end + 3.14, z], [center, end + 3.18, z], 1.08, 0x665c60, 'solid', 12)
    block(equipment + 1.05, end + 3.15, z, 1.5, 0.085, 1.5, 0x554953)
  }
  if (wheel || style === 'tile' || style === 'brick') {
    // Keep the painted service walls. Offset the drainpipes, cable runs,
    // balconies and sill edges from the wall so they catch the neon.
    const col = style === 'brick' ? 4 : atlas
    panel(
      s * (x + 0.32),
      (base + ledge) / 2,
      z,
      w,
      ledge - base,
      angle,
      'blocks',
      rect(256 * col + 3, 3, 250, 1018),
      [0.91, 0.87, 0.96]
    )
    if (wheel) return
    pipe(x + 0.14, left + 0.23, ledge)
    pipe(x + 0.14, right - 0.23, ledge)
    for (let j = 1; j < 5; j++) {
      const y = base + ((ledge - base) * (j - 0.05)) / 5
      block(x + 0.13, y, z, 0.39, 0.123, w, 0x473d40)
      if (style === 'brick') {
        block(x - 0.22, y + 0.08, z + w * 0.207, 1.1, 0.16, w * 0.45, trim, 'steel')
        rail(x - 0.74, y + 0.136, z + w * 0.207, w * 0.45)
      }
    }
    return
  }
  // A separate ground beam and end piers keep the glazing set into the wall.
  for (const u of [left + 0.1, right - 0.1])
    block(x + 0.135, (base + ledge) * 0.5, u, 0.415, ledge - base, 0.2, wall)
  for (let n = 0; n < top; n++) {
    const lo = base + n * floor
    const sill = lo + (style === 'glass' ? 0.26 : style === 'office' ? 1.04 : 0.65)
    const lintel = lo + floor - (style === 'glass' ? 0.18 : style === 'office' ? 0.65 : 0.36)
    const center = (sill + lintel) * 0.5,
      height = lintel - sill
    const d = style === 'bay' ? x - 0.68 : x
    const span = w - 0.38
    const size = style === 'bay' ? 1.1 : 0.38
    block(d + size * 0.5, (lo + sill) * 0.5, z, size, sill - lo, w - 0.02, wall)
    block(d + size * 0.5, (lintel + lo + floor) * 0.5, z, size, lo + floor - lintel, w - 0.02, wall)
    block(d - 0.044, sill - 0.024, z, 0.149, 0.083, w, trim, 'steel')
    const id =
      style === 'glass'
        ? 10 + (n % 4)
        : style === 'office'
          ? n % 3
          : style === 'terrace'
            ? 3 + (n % 3)
            : 6 + ((n + index) % 4)
    const count =
      style === 'arch'
        ? Math.max(2, Math.round(w / 2.21))
        : style === 'office'
          ? 3
          : style === 'service'
            ? 2
            : 1
    const bay = span / count
    for (let k = 0; k < count; k++) {
      const u = left + 0.19 + (k + 0.5) * bay
      const opening = bay - (style === 'arch' ? 0.37 : style === 'office' ? 0.28 : 0.145)
      const inset = style === 'bay' ? d + 0.08 : x + 0.278
      const paneId =
        style === 'service'
          ? k === 0
            ? 1
            : 14 + (n % 4)
          : style === 'arch'
            ? [3, 6, 1, 4, 9, 7, 2, 8, 7, 9, 4][(n * 3 + k) % 11]
            : id
      panel(
        inset * s,
        center,
        u,
        opening,
        height,
        angle,
        'windows',
        pane(paneId),
        tint(n * 3 + k, style === 'terrace' ? 1.34 : 1)
      )
      for (const f of [-1, 1]) {
        block(
          d + size * 0.5,
          center,
          u + (f * (opening + bay)) / 4,
          size,
          height,
          (bay - opening) * 0.5 + 0.006,
          wall
        )
      }
      if (style === 'arch') {
        const r = opening / 2,
          top = lintel - r
        const pt = (t, depth) => [s * depth, top + r * Math.sin(t), u + r * Math.cos(t)]
        for (let j = 0; j < 10; j++) {
          const a = pt((j * pi) / 10, d),
            c = pt(((j + 1) * pi) / 10, d)
          quad([a, c, [c[0], lintel, c[2]], [a[0], lintel, a[2]]], wall, 'solid')
          quad([a, c, pt(((j + 1) * pi) / 10, inset), pt((j * pi) / 10, inset)], 0x4f3734)
          pole(a, c, 0.042, 0xd49d69, 'solid', 4)
        }
        block(x + 0.15, top, u, 0.25, 0.082, opening, 0x482e29)
      } else {
        let bars = Math.max(1, Math.round(opening / 1.55))
        for (let j = 1; j < bars; j++)
          block(
            inset - 0.093,
            center,
            u + opening * (j / bars - 0.5),
            0.165,
            height,
            0.066,
            charcoal,
            'steel'
          )
        block(inset - 0.064, lintel - 0.43, u, 0.091, 0.063, opening, charcoal)
      }
    }
    if (style === 'terrace') {
      const lip = x - 1.52
      block(x - 0.64, lo + 0.04, z, 1.89, 0.25, w, 0x51403d)
      rail(lip, lo + 0.176, z, w - 0.12, 1.05)
      for (const f of [-1, 1]) {
        const u = z + f * (w * 0.5 - 0.2)
        block(lip, lo + floor / 2, u, 0.17, floor, 0.17, 0x493238)
        block(x - 0.67, lo + 1.2, u, 1.67, 0.048, 0.048, trim, 'steel')
        block(x - 0.99, lo + floor - 0.13, z + f * w * 0.29, 0.135, 0.036, 1.14, [1.22, 0.85, 0.5], 'flat')
        if (n < 4) {
          block(x - 0.69, lo + 0.88, z + f * w * 0.24, 0.61, 0.096, 1.39, 0x6d3f26)
          block(x - 0.69, lo + 0.51, z + f * w * 0.24, 0.073, 0.71, 0.079, trim, 'steel')
          b.model('Lantern', (x - 1) * s, lo + floor - 0.55, z + f * w * 0.24, 0.74)
        }
      }
    }
    if (style === 'glass') {
      for (let j = 0; j < 2; j++) block(x - 0.17, lo + 0.07 * j, z, 0.5, 0.043, w + 0.04, 0x9c9ba3, 'steel')
      block(x - 0.113, lo + 0.16, z, 0.13, 0.039, w - 0.1, [0.45, 0.7, 1.12], 'flat')
    }
    if (style === 'bay') {
      for (const f of [-1, 1])
        block(d - 0.11, center, z + f * (w * 0.5 - 0.18), 0.29, floor, 0.175, 0x585266, 'steel')
      block(d - 0.17, lo + 0.22, z, 0.35, 0.31, w + 0.04, 0x312731)
    }
  }
  if (style === 'service') fireStair(b, lot, top)
  if (style !== 'glass' && style !== 'bay') pipe(x - 0.103, left + 0.118, ledge + 0.24)
  if (style === 'office' || style === 'arch') {
    pipe(x - 0.079, right - 0.116, ledge - 0.164)
    for (let n = 0; n < top; n += 2) {
      const u = z + w * 0.285,
        y = base + 0.51 + floor * n
      block(x - 0.258, y, u, 0.57, 0.704, 1.207, 0xa19791)
      // Recessed circular fan, vent slats and a return to the service riser.
      const fan = u - 0.165
      for (let j = 0; j < 12; j++) {
        const pt = (t) => [s * (x - 0.551), y + 0.298 * Math.sin(t), fan + 0.297 * Math.cos(t)]
        const center = [s * (x - 0.551), y, fan]
        quad([center, pt((j * pi) / 6), pt(((j + 1) * pi) / 6), center], 0x241f2d)
      }
      for (let j = -4; j <= 4; j++)
        block(x - 0.564, y + j * 0.061, fan, 0.028, 0.024, 0.601 - 0.012 * j * j, 0x948a81)
      block(x - 0.559, y, u + 0.351, 0.026, 0.48, 0.209, 0x5d5351)
      pole([s * (x - 0.14), y, u + 0.51], [s * (x - 0.14), y - 0.22, right - 0.116], 0.037, 0xc2afa0)
      for (const q of [-1, 1])
        pole([s * x, y - 0.76, u + q * 0.426], [s * (x - 0.58), y - 0.39, u + q * 0.426], 0.032, trim)
      block(x - 0.3, y - 0.38, u, 0.66, 0.056, 1.29, 0x48434a, 'steel')
    }
  }
}

function fireStair(b, { s, front: x, z, width, floor }, levels) {
  const { box, pole } = b
  const steel = 0x605660,
    run = Math.min(4.58, width - 2.85)
  for (const f of [-1, 1])
    box(
      s * (x - 1.32),
      base + (levels * floor) / 2,
      z + f * (run * 0.5 + 1.15),
      0.113,
      levels * floor,
      0.122,
      steel,
      'steel'
    )
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      dir = n % 2 ? -1 : 1
    const u = z - dir * (run / 2 + 0.614)
    box(s * (x - 0.683), y + 0.12, u, 1.45, 0.17, 1.3, steel)
    box(s * (x - 1.36), y + 1.12, u, 0.05, 0.05, 1.3, steel, 'steel')
    box(s * (x - 0.66), y + 1.12, u - dir * 0.59, 1.45, 0.052, 0.052, steel, 'steel')
    box(s * (x - 0.51), y + floor - 0.22, u, 0.149, 0.099, 0.69, [1.26, 0.87, 0.61], 'flat')
    if (n === levels - 1) continue
    const at = (d, h, t) => [s * (x - d), y + h + t * floor, z + dir * (t - 0.5) * run]
    for (const d of [0.21, 1.31]) {
      pole(at(d, 0.14, 0), at(d, 0.14, 1), 0.106, steel, 'solid', 5)
      pole(at(d, 1.14, 0), at(d, 1.14, 1), 0.042, trim)
      for (let j = 0; j <= 6; j++) pole(at(d, 0.16, j / 6), at(d, 1.14, j / 6), 0.024, steel, 'solid', 4)
    }
    for (let j = 0; j < 19; j++)
      box(...at(0.76, 0.203, (j + 0.5) / 19), 1.15, 0.078, run / 19 + 0.018, 0x786e69)
  }
}

// A braced gantry lets the sky show under rooftop advertising. The base
// comes forward from the plant room, even on the stepped-back top floors.
export function roofSign(b, { s, i, seed, z, width, front, end }, label, id) {
  const { box, pole, panel } = b
  const w = Math.min(width - 0.35, 8.76),
    h = Math.min(4.05, w * 0.495)
  const gap = 1.86 + 1.49 * mix(seed + 2)
  const base = end + gap
  const x = front + 0.32
  const W = w * 0.444
  const steel = 0x6b6876
  const at = (d, y, u) => [s * (x + d), y, z + u]
  const bar = (a, b, r = 0.054) => pole(at(...a), at(...b), r, steel, 'steel', 5)
  for (const u of [-W, 0, W]) {
    box(...at(1.69, end + 0.08, u), 3.61, 0.18, 0.201, steel, 'steel')
    bar([0.15, end, u], [0.15, base + h, u], 0.102)
    bar([3.4, end, u], [0.22, base + h - 0.48, u], 0.087)
  }
  for (const u of [-W, 0]) {
    bar([0.13, end + 0.23, u], [0.13, base, u + W])
    bar([0.13, end + 0.23, u + W], [0.13, base, u])
  }
  for (const dy of [0, h]) box(...at(0.03, base + dy, 0), 0.42, 0.104, w + 0.15, steel, 'steel')
  box(...at(0.12, base + h * 0.5, 0), 0.34, h, w, charcoal)
  // Alternate tenants with larger neighbourhood signs on adjacent roofs.
  const tenant = Math.abs(seed + id) % 16
  const shop = i % 2 !== 0
  panel(
    ...at(-0.064, base + h * 0.5, 0),
    w - 0.14,
    h - 0.146,
    (-s * pi) / 2,
    shop ? 'street' : 'type',
    shop ? rect(512 * (tenant % 4) + 3, 384 + 128 * (tenant >> 2) + 3, 506, 122) : label(id),
    [1.07, 1.05, 1.03]
  )
  if (w > 6) {
    const ladder = W - 0.41
    for (const u of [ladder, ladder + 0.41]) bar([-0.15, end, u], [-0.15, base, u], 0.038)
    for (let y = end + 0.25; y < base; y += 0.28) bar([-0.15, y, ladder], [-0.15, y, ladder + 0.41], 0.026)
  }
  serviceWalk(b, s, x - 0.06, z, base, w)
}

// Inspection gantries, brackets and uplights below the sign faces.
export function serviceWalk(b, s, x, z, y, w) {
  const { box, pole } = b
  const metal = 0x736774
  const count = Math.ceil(w / 2.1)
  const at = (d, h, u) => [s * (x - d), y + h, z + u]
  box(...at(0.308, -0.14, 0), 0.67, 0.075, w + 0.18, metal, 'steel')
  for (const h of [0.18, 0.512]) box(...at(0.613, h, 0), 0.035, 0.029, w + 0.13, metal, 'steel')
  for (let j = 0; j <= count; j++) {
    const u = w * (j / count - 0.5)
    box(...at(0.612, 0.16, u), 0.041, 0.75, 0.041, metal, 'steel')
    pole(at(-0.03, -0.48, u), at(0.55, -0.14, u), 0.041, metal, 'steel', 4)
    if (j === count) continue
    const p = u + (w / count) * 0.5
    box(...at(0.503, -0.013, p), 0.191, 0.173, 0.381, 0x483346)
    box(...at(0.484, 0.078, p), 0.138, 0.019, 0.302, [1.18, 1.02, 0.81], 'flat')
  }
}
