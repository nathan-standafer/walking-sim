// Bespoke upper storeys on the long approach to the bridge. All dimensions
// are in metres, in the local depth / height / frontage frame of canalUpper.
import { rgb, rect } from './builder.js'

const pi = Math.PI,
  base = 5.75
const dark = 0x292532,
  brass = 0xd09c54,
  walnut = 0x623221,
  vermilion = 0x9d3022
const warm = [1.47, 0.894, 0.382],
  ice = [0.622, 1.081, 1.29]

// Spun metal pendants, duct collars and paper shades share a turned profile.
function lathe(r, d, y, u, rings, color, mat = 'steel', count = 12) {
  const at = ([radius, h], j) => [
    d + radius * Math.cos((2 * pi * j) / count),
    y + h,
    u + radius * Math.sin((2 * pi * j) / count),
  ]
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1],
      b = rings[i]
    for (let j = 0; j < count; j++) r.face([at(a, j), at(a, j + 1), at(b, j + 1), at(b, j)], color, mat)
  }
}

function pendant(r, d, top, u, drop, light) {
  const y = top - drop
  r.rod([d, top, u], [d, y + 0.14, u], 0.012, dark)
  lathe(
    r,
    d,
    y,
    u,
    [
      [0.047, 0.21],
      [0.086, 0.11],
      [0.224, 0.03],
      [0.233, -0.035],
    ],
    brass
  )
  lathe(
    r,
    d,
    y,
    u,
    [
      [0.181, -0.032],
      [0.115, -0.108],
      [0, -0.146],
    ],
    rgb(warm, light),
    'flat'
  )
}

// The two circular reveals are open all the way through the concrete. The
// outside contour meets the rectangular panel at its four exact corners.
export function moonCafe(r) {
  const { box, half, floor, levels, room, face, strip } = r
  const left = -2.19,
    bay = (half - left) / 2,
    mid = (left - half) / 2
  const cement = 0xd5c6ae
  r.shell(15.86, cement, 14.94)
  box(16.07, (base + r.end) / 2, mid, 1.49, r.end - base, half + left, 0x63594f, 'masonry')
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      cy = y + floor / 2,
      top = y + floor - 0.136
    const lit = [0.95, 1.1, 0.38, 0.88][n % 4]
    room(y, 15.84, 15.86, top, rgb([1.29, 0.812, 0.508], lit))
    for (let k = 0; k < 8; k++)
      box(15.244, y + 1.544 + 0.096 * k, mid, 0.213, 0.062, half + left - 0.246, dark, 'steel')
    for (let j = 0; j < 2; j++) {
      const u = left + bay * (j + 0.5),
        front = 14.92 + 0.17 * ((n + j) % 2)
      const q = (d, a, b) => [d, cy + b, u + a]
      const circle = (i, d, radius) => {
        const angle = (i * pi) / 16,
          x = Math.cos(angle),
          h = Math.sin(angle)
        return radius
          ? q(d, x * radius, h * radius)
          : q(
              d,
              ((bay / 2 - 0.01) * x) / Math.max(Math.abs(x), Math.abs(h)),
              ((floor / 2 - 0.01) * h) / Math.max(Math.abs(x), Math.abs(h))
            )
      }
      const surround = (d, a, e, b, color, mat) => {
        for (let i = 0; i < 32; i++)
          face([circle(i, d, a), circle(i + 1, d, a), circle(i + 1, e, b), circle(i, e, b)], color, mat)
      }
      surround(front, 0, 15.92, 0, 0x564a47, 'solid')
      surround(front, 0, front, 1.422, cement, 'concrete')
      surround(front, 1.422, front + 0.08, 1.331, 0xdcb884, 'concrete')
      surround(front + 0.08, 1.331, 15.815, 1.331, walnut, 'steel')
      surround(15.815, 1.331, 15.83, 1.244, brass, 'steel')
      surround(15.83, 1.244, 15.927, 1.244, dark, 'steel')
      for (let i = 0; i < 32; i += 2)
        face(
          [
            q(15.936, 0, 0),
            circle(i, 15.936, 1.248),
            circle(i + 1, 15.936, 1.248),
            circle(i + 2, 15.936, 1.248),
          ],
          0xffffff,
          'canalGlass'
        )
      for (const f of [-1, 1]) {
        box(15.92, cy, u + f * 0.833, 0.101, 1.88, 0.053, dark)
        box(15.91, cy + f * 0.831, u, 0.114, 0.054, 1.91, dark)
      }
      box(18.86, cy, u - bay * 0.5, 4.14, floor - 0.16, 0.149, 0x503027)
      r.table(16.947, y, u, n, n !== 2 && (j === 1 || n === 1), 0x2f5846)
      pendant(r, 17.017, top, u, 1.023, lit)
      // Stacks on shelves make the bays read as separate little rooms.
      for (let i = 0; i < 4; i++) {
        const h = y + 0.65 + i * 0.534
        box(20.368, h, u, 0.564, 0.058, bay - 0.32, walnut)
        for (let a = 0; a < 11; a++) {
          const height = 0.214 + 0.145 * (0.5 + 0.5 * Math.sin(n + i * 11 + a * 9.1 + j))
          if ((i + a + 2 * j) % 7 < 2) continue
          box(
            20.33,
            h + 0.03 + height / 2,
            u + (a - 5) * 0.223,
            0.253,
            height,
            0.186,
            [0x936544, 0x873223, 0x214543, 0xd1a65f, 0x997d6a][(n + i + a) % 5]
          )
        }
      }
      strip(20.08, top - 0.185, u, bay - 0.53, rgb(warm, lit))
    }
  }
}

// A projecting copper canopy bends up at both ends. The folds carry on
// around the corners, with a separate gutter and underside for street views.
function canopy(r, y, deep, peak) {
  const copper = 0x376962
  const { half, face, rod } = r
  const profile = (i, k) => {
    const t = i / 28,
      f = k / 4
    const tip = Math.pow(Math.abs(t * 2 - 1), 5)
    return [
      deep + f * (16.9 - deep) - 0.139 * tip,
      y + peak * (0.42 * f + 0.58 * f * f) + 0.283 * tip,
      (t * 2 - 1) * (half - 0.076 - 0.31 * f),
    ]
  }
  for (let i = 0; i <= 28; i++) {
    for (let j = 0; j < 4; j++) {
      const a = profile(i, j),
        b = profile(i, j + 1)
      if (i < 28) face([a, profile(i + 1, j), profile(i + 1, j + 1), b], copper, 'steel')
      rod(a, b, i % 2 ? 0.016 : 0.036, i % 2 ? 0x416e68 : 0x517a6c)
    }
    if (i === 28) continue
    const a = profile(i, 0),
      b = profile(i + 1, 0)
    rod(a, b, 0.083, 0x354c45)
    rod([a[0], a[1] - 0.089, a[2]], [b[0], b[1] - 0.089, b[2]], 0.026, brass)
  }
}

export function teaHouse(r) {
  const { half, width, box, room, window, levels, floor, strip, rod } = r
  r.shell(16.64, walnut)
  const span = width - 0.42
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.12
    const light = [1, 0.793, 1.14, 0.46, 0.93][n % 5]
    room(y, 14.48, 16.64, top, rgb([1.22, 0.628, 0.263], light))
    window(16.674, y + 0.15, 0, span, floor - 0.427, 8, walnut)
    box(16.401, top - 0.197, 0, 0.631, 0.394, width, walnut)
    const high = n === levels - 1
    canopy(r, top - 0.277, high ? 13.36 : 13.883, high ? 1.862 : 0.552)
    if (high) {
      box(17.228, top + 1.513, 0, 0.786, 0.297, width - 0.51, 0x374d45, 'steel')
      box(16.923, top + 0.721, 0, 0.177, 1.47, width - 0.57, walnut)
    }
    for (let j = -2; j <= 2; j++) {
      const u = (j * span) / 4
      box(14.83, y + floor / 2, u, 0.245, floor, 0.22, vermilion)
      for (const h of [y + 0.286, top - 0.701]) box(14.83, h, u, 0.287, 0.084, 0.253, brass, 'steel')
      box(14.84, top - 0.51, u, 1.572, 0.17, 0.337, walnut)
      rod([14.81, top - 0.89, u], [14.14, top - 0.523, u], 0.063, vermilion, 'solid', 8)
    }
    for (const f of [-1, 1]) {
      const u = f * 1.474
      r.table(17.376, y, u, n, n !== 3 && (f < 0 || n % 2 === 0), 0x734523)
      for (let k = 0; k < 2; k++) {
        const p = ((k + 0.5) * f * span) / 4
        const slats = k === 0 ? 4 + (n % 3) : 9 + ((n + (f > 0 ? 2 : 0)) % 4) * 4
        for (let i = 0; i < slats; i++)
          box(15.472, top - 0.347 - i * 0.066, p, 0.061, 0.049, span / 4 - 0.115, 0xb38b53)
        for (const side of [-1, 1])
          box(15.41, top - 0.322 - slats * 0.033, p + side * 0.725, 0.045, slats * 0.066, 0.031, walnut)
        if (k === 1) {
          box(15.48, top - 0.365 - slats * 0.066, p, 0.136, 0.127, span / 4 - 0.126, walnut)
          r.leaves(14.982, y + 0.163, p, 1.488)
        }
      }
      const p = f * 3.097
      rod([14.496, top - 0.11, p], [14.496, top - 0.893, p], 0.024, dark)
      r.lamp(14.496, top - 0.995, p, 1.434)
      r.art(
        20.88,
        y + 1.61,
        u,
        1.18,
        1.718,
        'posters',
        rect(4 + 543 * (n % 2), 4 + 724 * ((n + (f > 0 ? 1 : 0)) % 3), 535, 716),
        [0.85, 0.76, 0.61]
      )
      strip(18.078, top - 0.151, u, 1.414, rgb(warm, light))
    }
    box(14.67, y + 0.063, 0, 0.59, 0.265, width, walnut)
    for (const h of [0.327, 0.853]) box(14.55, y + h, 0, 0.095, 0.106, width, vermilion)
    for (let j = -14; j <= 14; j++) box(14.55, y + 0.57, (j * span) / 29, 0.066, 0.543, 0.048, walnut)
    strip(14.718, top - 0.354, 0, span, rgb(warm, light * 0.74))
  }
}

// Stop at two different intermediate landings on the way up and down.
// Use scene time directly so seeking in the flyby never drifts out of sync.
export function liftFloor(seconds, levels) {
  const t = seconds % 44
  const travel = (a, b, start, duration) => {
    const k = Math.max(0, Math.min(1, (t - start) / duration))
    return a + (b - a) * k * k * (3 - 2 * k)
  }
  if (t < 9) return travel(0, 2, 3, 6)
  if (t < 22) return travel(2, levels - 1, 12, 10)
  if (t < 33) return travel(levels - 1, levels - 3, 25, 8)
  return travel(levels - 3, 0, 36, 8)
}

function elevator(r, u) {
  const { box, rod, end, levels, floor, face } = r
  const height = end - base
  const metal = 0x678292
  const ride = (mesh, t) => {
    mesh.position.y = floor * liftFloor(t, levels)
  }
  r.moveBatch('liftCab', 'steel', ride)
  r.moveBatch('liftLighting', 'flat', ride)
  // Frameless glass shaft with guide rails and a cable channel at either side.
  const outline = [
    [16.52, -1.476],
    [13.792, -1.476],
    [13.03, -0.787],
    [13.03, 0.787],
    [13.792, 1.476],
    [16.52, 1.476],
  ]
  for (let a = 0; a < outline.length; a++) {
    const [d, p] = outline[a]
    box(d, base + height / 2, u + p, 0.114, height, 0.124, dark, 'steel')
    if (!a) continue
    const at = (i, h) => [outline[i][0], h, u + outline[i][1]]
    for (let n = 0; n < levels; n++) {
      const y = base + n * floor
      face([at(a, y + floor), at(a - 1, y + floor), at(a - 1, y), at(a, y)], 0xffffff, 'canalGlass')
      for (const h of [y, y + 0.19, y + floor / 2])
        rod(at(a, h), at(a - 1, h), h === y ? 0.058 : 0.023, metal)
    }
    rod(at(a, end), at(a - 1, end), 0.093, metal)
  }
  for (const f of [-1, 1]) {
    const v = u + f * 1.275
    box(14.86, base + height / 2, v, 0.131, height, 0.128, metal, 'steel')
    box(14.771, base + height / 2, v, 0.054, height, 0.183, 0xabc2ce, 'steel')
    for (let k = 0; k < 3; k++) rod([15.22 + k * 0.124, base, v], [15.22 + k * 0.124, end, v], 0.023, dark)
    box(13.787, base + height / 2, u + f * 1.493, 0.036, height, 0.041, [0.24, 0.668, 1.24], 'flat')
  }
  for (const y of [end + 0.16, base - 0.142]) box(14.919, y, u, 3.979, 0.358, 3.12, metal, 'steel')
  // Enclosed cab. Its two front corners are clipped to follow the shaft.
  for (const h of [0.055, 2.548]) {
    box(14.987, base + h, u, 2.211, 0.234, 2.264, 0x82828e, 'liftCab')
    box(13.803, base + h, u, 0.766, 0.228, 1.605, metal, 'liftCab')
    box(13.402, base + h, u, 0.042, 0.117, 1.627, warm, 'liftLighting')
    for (const f of [-1, 1]) box(14.967, base + h, u + f * 1.137, 2.232, 0.106, 0.043, warm, 'liftLighting')
  }
  for (const f of [-1, 1]) {
    box(13.48, base + 1.313, u + 0.78 * f, 0.085, 2.466, 0.069, brass, 'liftCab')
    box(15.994, base + 1.313, u + 0.49 * f, 0.091, 2.411, 0.956, 0xcbbdae, 'liftCab')
    box(15.913, base + 1.313, u + f * 0.992, 0.076, 2.411, 0.088, warm, 'liftLighting')
    box(15.292, base + 1.313, u + f * 1.049, 1.55, 2.424, 0.086, 0x7a6658, 'liftCab')
  }
  box(13.574, base + 1.104, u, 0.057, 0.068, 1.609, brass, 'liftCab')
  box(14.863, base + 2.397, u, 1.784, 0.083, 1.579, [1.32, 1.07, 0.68], 'liftLighting')
}

export function liftTower(r) {
  const { box, half, width, levels, floor, room, strip, window } = r
  const blue = 0x294562,
    centre = -half + 1.92
  r.shell(16.549, blue, 15.96)
  elevator(r, centre)
  const left = centre + 1.529,
    span = half - left - 0.135,
    u = left + span / 2
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.119
    const light = [0.85, 0.53, 1.126, 0.16, 0.47, 0.176, 0.92][n % 7]
    room(y, 16.595, 16.55, top, rgb([0.521, 0.832, 1.15], light), blue)
    box(16.756, y + floor / 2, centre, 0.277, floor, 3.55, blue, 'masonry')
    for (const f of [-1, 1]) {
      box(16.557, y + 1.351, centre + 0.405 * f, 0.153, 2.526, 0.781, 0x717180, 'steel')
      box(16.447, y + 1.328, centre + 0.882 * f, 0.176, 2.538, 0.058, 0x9faaa5, 'steel')
    }
    box(16.433, y + 2.682, centre, 0.156, 0.198, 0.44, dark)
    box(16.344, y + 2.682, centre, 0.037, 0.054, 0.224, ice, 'flat')
    box(16.86, y + floor / 2, left, 0.67, floor, 0.187, blue, 'steel')
    window(15.42, y + 0.14, u, span, floor - 0.382, 3, 0x567588)
    for (const f of [-1, 1]) {
      const edge = u + (f * span) / 2
      r.face(
        [
          [15.42, top, edge],
          [16.65, top, edge],
          [16.65, y, edge],
          [15.42, y, edge],
        ],
        0xffffff,
        'canalGlass'
      )
      box(16.212, y + floor / 2, edge + f * 0.068, 1.663, floor, 0.136, blue, 'steel')
    }
    box(15.928, y + 0.057, u, 1.61, 0.309, span + 0.12, blue, 'steel')
    box(15.928, top - 0.062, u, 1.61, 0.189, span + 0.12, blue, 'steel')
    strip(15.107, y + 0.133, u, span, rgb(ice, n % 3 === 0 ? 0.917 : 0.377))
    if (n % 3 === 0) {
      r.leaves(16.231, y + 0.205, u, span - 0.47)
    } else {
      for (let j = 0; j < (n === 5 ? 24 : 8); j++)
        box(15.653, top - 0.215 - 0.121 * j, u + span * 0.332, 0.146, 0.066, span / 3, 0x8a9e99, 'steel')
    }
    // Offices behind the curtain wall. Shaded desks and fluorescent fittings.
    for (const f of [-1, 1]) {
      const p = u + f * 0.894
      box(18.016, y + 0.837, p, 0.756, 0.106, 1.67, 0xb1a9a0)
      box(18.046, y + 0.446, p + f * 0.561, 0.623, 0.826, 0.432, 0x615852)
      box(17.994, y + 1.098, p, 0.188, 0.456, 0.113, dark)
      box(17.94, y + 1.36, p, 0.109, 0.554, 0.864, dark)
      box(18.83, y + 0.582, p, 0.51, 0.121, 0.524, blue)
      box(19.072, y + 0.96, p, 0.139, 0.687, 0.518, blue)
      r.rod([18.824, y + 0.083, p], [18.824, y + 0.56, p], 0.071, dark)
      box(20.54, y + 1.026, p, 0.648, 1.934, 1.655, 0x6d737a)
      for (let i = 0; i < 4; i++) box(20.181, y + 0.352 + i * 0.459, p, 0.162, 0.435, 1.528, 0xacb2ae)
      box(18.407, top - 0.087, p, 3.3, 0.119, 0.199, rgb(ice, light), 'flat')
    }
    box(16.232, y - 0.069, u, 1.341, 0.136, span, blue)
  }
  box(15.837, r.end, u, 1.62, 0.329, span + 0.159, blue, 'steel')
}

// Paired brick arches span two storeys. Model the soffits and individual
// wedge-shaped stones so the light catches the edges when seen from below.
function fanlight(r, u, y, radius) {
  const { rod, face, box } = r
  const pt = (d, i, size) => [d, y + size * Math.sin((i * pi) / 24), u + size * Math.cos((i * pi) / 24)]
  const edge = (i) => [14.652, y + radius + 0.362, u + radius * Math.cos((i * pi) / 24)]
  for (let i = 0; i < 24; i++) {
    face([pt(14.652, i, radius), pt(14.652, i + 1, radius), edge(i + 1), edge(i)], 0x8d473c, 'clinker')
    face(
      [pt(14.631, i, radius), pt(14.631, i + 1, radius), pt(15.93, i + 1, radius), pt(15.93, i, radius)],
      0x6f4a3c,
      'clinker'
    )
    const key = i === 11 || i === 12
    const d = key ? 14.289 : 14.386
    const low = radius - 0.025,
      high = radius + (key ? 0.306 : 0.193)
    const a = pt(d, i, low),
      b = pt(d, i + 0.958, low),
      c = pt(d, i + 0.958, high),
      e = pt(d, i, high)
    face([a, b, c, e], key ? 0xe2bd89 : i % 4 === 2 ? 0xb18c64 : 0xc7a983, 'concrete')
    face([a, b, pt(14.683, i + 1, low), pt(14.683, i, low)], 0x765340, 'solid')
    face([c, e, pt(14.693, i, high), pt(14.693, i + 1, high)], 0xb38c6d, 'solid')
    rod(pt(15.58, i, radius * 0.328), pt(15.58, i + 1, radius * 0.328), 0.039, brass)
    if (i % 3 === 0) rod(pt(15.58, i, radius * 0.328), pt(15.58, i, radius), 0.029, brass)
  }
  box(15.55, y, u, 0.156, 0.132, radius * 2, brass, 'steel')
}

export function brickHall(r) {
  const { width, half, floor, levels, end, box, rod, window, strip, room } = r
  const red = 0x99483a,
    green = 0x2f655e,
    stone = 0xb89f8e
  const bay = (width - 0.604) / 2,
    radius = bay / 2 - 0.287
  r.shell(16.29, red, 14.89)
  // The existing Shinsekai sign stands just forward of the balcony rails.
  for (const n of [1, 3]) {
    const h = base + n * floor
    for (const f of [-1, 1]) box(13.762, h, width * 0.299 + f * 0.643, 0.82, 0.133, 0.127, dark, 'steel')
  }
  for (const i of [-1, 0, 1]) {
    const u = bay * i
    box(15.323, (base + end) / 2, u, 1.46, end - base, 0.575, red, 'clinker')
    for (const f of [-1, 1])
      box(14.504, (base + end) / 2, u + 0.141 * f, 0.24, end - base, 0.113, 0xab5443, 'clinker')
    for (let n = 1; n < levels; n += 2) {
      const y = base + (n + 1) * floor - radius - 0.453
      for (const [h, depth, w] of [
        [0, 0.61, 0.789],
        [-0.159, 0.432, 0.689],
        [-0.332, 0.508, 0.622],
      ])
        box(14.58, y + h, u, depth, 0.138, w, stone, 'concrete')
    }
    box(14.644, end + 0.442, u, 0.817, i === 0 ? 1.952 : 1.33, 0.768, red, 'clinker')
    box(14.644, end + (i === 0 ? 1.451 : 1.121), u, 0.98, 0.135, 0.866, stone, 'concrete')
  }
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.122
    const light = [0.93, 0.73, 0.43, 0.895, 1.04, 0.23, 0.69][n % 7]
    room(y, 15.962, 16.29, top, rgb([1.09, 0.62, 0.352], light))
    box(15.325, y + 0.159, 0, 1.452, 0.404, width, red, 'clinker')
    for (const f of [-1, 1]) {
      const u = (f * bay) / 2
      window(15.974, y + 0.33, u, 2 * radius + 0.042, floor - 0.459, n % 2 ? 2 : 3, green)
      r.table(17.268, y, u, n, (n < 2 || n === 3 || n === 4) && (f < 0 || n === 3), 0x204943)
      for (let j = -1; j <= 1; j++) {
        const v = u + 0.592 * j
        const drop = 0.838 - 0.246 * Math.abs(j)
        rod([17.391, top, v], [17.391, top - drop, v], 0.019, brass)
        lathe(
          r,
          17.391,
          top - drop,
          v,
          [
            [0, 0.017],
            [0.128, -0.027],
            [0.18, -0.128],
            [0.137, -0.273],
            [0, -0.329],
          ],
          rgb([1.385, 1.143, 0.682], light),
          'flat'
        )
      }
      // Fluted booth backs, framed prints and waist-high wood panelling.
      box(20.736, y + 0.619, u, 0.36, 1.157, bay, walnut)
      for (let k = -7; k <= 7; k++) box(20.498, y + 0.629, u + k * 0.243, 0.105, 1.063, 0.057, 0xbc7c4a)
      box(20.782, y + 2.069, u, 0.152, 1.51, 1.148, brass, 'steel')
      r.art(
        20.68,
        y + 2.069,
        u,
        1.05,
        1.403,
        'posters',
        rect(4 + 543 * (n % 2), 4 + 724 * ((n + (f > 0 ? 1 : 0)) % 3), 535, 716),
        rgb([1, 0.76, 0.46], light)
      )
      if (n % 2) {
        fanlight(r, u, top - radius - 0.331, radius)
        // The balcony projects beyond the piers, with folded steel brackets.
        box(14.981, y + 0.057, u, 2.382, 0.314, bay - 0.297, green, 'steel')
        box(13.782, y + 0.018, u, 0.124, 0.088, bay - 0.227, brass, 'steel')
        r.rail(13.873, y + 0.144, u, bay - 0.492, green)
        for (let k = -7; k <= 7; k++)
          box(13.853, y + 0.731, u + k * 0.214, 0.086, 0.879, 0.047, green, 'steel')
        for (const side of [-1, 1]) {
          const v = u + (side * (bay - 0.492)) / 2
          for (const h of [0.371, 0.818, 1.22]) rod([13.867, y + h, v], [15.964, y + h, v], 0.033, green)
          rod([13.949, y - 0.088, v], [14.994, y - 0.898, v], 0.08, green)
          box(14.94, y - 0.411, v, 0.205, 0.972, 0.158, green, 'steel')
        }
        if (n === 3 || (n === 1 && f > 0)) r.leaves(14.21, y + 0.214, u, bay - 0.938)
      } else {
        box(15.117, top - 0.224, u, 1.124, 0.583, 2 * radius, red, 'clinker')
        box(14.491, y + 0.386, u, 0.503, 0.14, 2 * radius, stone, 'concrete')
        strip(14.891, top - 0.532, u, 2 * radius - 0.37, rgb(warm, light * 0.749))
        if (n === levels - 1) {
          for (let j = -5; j <= 5; j++)
            box(14.824, y + 1.721, u + j * 0.266, 0.29, 2.661, 0.067, green, 'steel')
        }
      }
    }
  }
  for (const [d, h, w, c] of [
    [14.891, 0.159, 1.343, green],
    [14.843, 0.442, 1.07, red],
    [14.827, 0.697, 1.346, stone],
  ])
    box(d, end + h, 0, w, 0.237, width, c, 'masonry')
}

// Segmented fabric on a quarter-round frame, with a loose scalloped valance.
function awning(r, top, u, w, reach) {
  const at = (k, v) => [
    15.953 - reach * Math.sin((pi * k) / 18),
    top - 0.991 + 0.916 * Math.cos((pi * k) / 18),
    v,
  ]
  const count = 15
  for (let i = 0; i < count; i++) {
    const a = u + w * (i / count - 0.5),
      b = a + w / count
    const c = i % 2 ? 0xffdea1 : 0xd73327
    for (let j = 0; j < 9; j++) {
      r.face(
        [at(j, a), at(j, b), at(j + 1, b), at(j + 1, a)],
        rgb(c, 1.17 + 0.18 * Math.sin(j * 0.5)),
        'solid'
      )
      if (i % 5 === 0 || i === count - 1) {
        const p = i === count - 1 ? b : a
        r.rod(at(j, p), at(j + 1, p), 0.019, brass)
      }
    }
    const tip = (k) => {
      const [d, y, v] = at(9, a + ((b - a) * k) / 6)
      return [d - 0.017, y - 0.095 - 0.115 * Math.sin((pi * k) / 6), v]
    }
    for (let k = 0; k < 6; k++) {
      r.face(
        [at(9, a + ((b - a) * k) / 6), at(9, a + ((b - a) * (k + 1)) / 6), tip(k + 1), tip(k)],
        rgb(c, 1.19),
        'solid'
      )
      r.rod(tip(k), tip(k + 1), 0.013, 0xfbcc89, 'solid', 4)
    }
  }
  for (const f of [-1, 1]) {
    const p = u + w * 0.493 * f
    r.rod(at(9, p), [16.08, top - 1.45, p], 0.034, dark)
    r.rod(at(9, p), at(0, p), 0.04, dark)
  }
  r.strip(15.116, top - 0.941, u, w - 0.1, [1.34, 0.763, 0.343])
}

export function grill(r) {
  const { half, levels, width, box, strip, floor, room, window, rod, end } = r
  const span = width - 2.23,
    u = 0.591
  const tile = 0x687266,
    paint = 0x294d43,
    zinc = 0xbab9bc
  r.shell(16.185, tile, 15.973)
  // Two full-height exhaust stacks with separate couplings, fixing plates
  // and elbow vents on the roof.
  for (let j = 0; j < 2; j++) {
    const p = -half + 0.416 + 0.635 * j,
      d = 15.114 + 0.2 * j,
      h = end + 1.1 + j * 0.65
    const radius = 0.224 + 0.05 * j
    rod([d, base, p], [d, h, p], radius, zinc, 'steel', 12)
    for (let k = base + 0.673; k < h; k += 1.656) {
      rod([d, k, p], [d, k + 0.088, p], radius + 0.045, dark, 'steel', 12)
      box(d + 0.439, k, p, 1.114, 0.08, 0.286, dark)
    }
    lathe(
      r,
      d,
      h,
      p,
      [
        [radius, 0],
        [radius * 1.3, 0.062],
        [radius * 1.3, 0.148],
        [radius, 0.154],
      ],
      zinc
    )
    lathe(
      r,
      d,
      h,
      p,
      [
        [radius * 1.45, 0.28],
        [0, 0.523],
      ],
      zinc
    )
    for (const f of [-1, 1]) rod([d, h, p + f * radius], [d, h + 0.39, p + f * radius], 0.026, dark)
  }
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.12
    const light = [1.14, 0.93, 0.691, 0.865][n % 4]
    room(y, 14.813, 16.186, top, rgb([1.228, 0.734, 0.452], light))
    for (const f of [-1, 1]) {
      const edge = u + f * span * 0.5
      box(16.13, y + floor / 2, (f * half + edge) / 2, 0.779, floor, half - f * edge, tile, 'masonry')
    }
    window(16.169, y + 0.138, u, span, floor - 0.28, 4, paint)
    box(15.541, y + 0.037, u, 1.811, 0.275, span + 0.483, paint, 'steel')
    r.rail(14.782, y + 0.098, u, span + 0.03, paint, true)
    for (let k = -1; k <= 1; k++) {
      const v = u + 1.872 * k
      if (n !== 1 && k !== 0) r.leaves(15.083, y + 0.182, v, 1.528)
      if (n % 2 === 1) {
        rod([15.247, top, v], [15.247, top - 0.487, v], 0.019, dark)
        r.lamp(15.247, top - 0.542, v, 1.272)
      }
    }
    if (n % 2 === 0) awning(r, top, u, span + 0.217, n === 0 ? 1.99 : 1.556)
    else {
      box(15.487, top - 0.154, u, 1.39, 0.272, span + 0.05, paint, 'steel')
      strip(15.044, top - 0.311, u, span - 0.22, rgb(warm, light))
    }
    for (const f of [-1, 1]) {
      const p = u + 1.481 * f
      r.table(17.176, y, p, n, n !== 2 || f === 1, 0xa73322)
      // Flat griddle and copper extraction hood above the same table.
      box(17.176, y + 0.886, p, 0.708, 0.024, 0.285, dark, 'steel')
      for (let k = -2; k <= 2; k++)
        box(17.176 + k * 0.105, y + 0.906, p, 0.03, 0.019, 0.256, 0x867064, 'steel')
      const h = y + 2.037
      rod([17.176, h, p], [17.176, top, p], 0.124, 0xbb7248, 'steel', 10)
      lathe(
        r,
        17.176,
        h,
        p,
        [
          [0.124, 0.444],
          [0.174, 0.371],
          [0.183, 0.225],
          [0.395, 0],
          [0.399, -0.071],
        ],
        0xd77d48
      )
      lathe(
        r,
        17.176,
        h,
        p,
        [
          [0.377, -0.063],
          [0, -0.074],
        ],
        rgb(warm, light),
        'flat'
      )
      box(19.338, y + 0.553, p, 0.873, 0.986, 2.855, tile, 'steel')
      box(19.318, y + 1.063, p, 0.997, 0.077, 2.934, zinc, 'steel')
      if (n < 2) r.cook(20.125, y, p, n, f === 1 ? 'chef' : 'ladle')
      for (let i = 0; i < 4; i++) {
        const v = p + f * (0.814 + 0.131 * i)
        box(19.272, y + 1.247, v, 0.084, 0.276, 0.103, [0xc62815, 0x644127, 0xe8cf87, 0x351a19][i])
      }
      strip(19.583, top - 0.399, p, 2.575, rgb(warm, light))
    }
  }
  // A roof terrace set behind a steel sunshade.
  for (const f of [-1, 1]) {
    box(16.737, end + 1.216, u + (f * span) / 2, 0.128, 2.414, 0.153, paint, 'steel')
    r.leaves(16.421, end + 0.15, u + f * span * 0.248, span * 0.469)
  }
  for (let j = 0; j < 16; j++)
    box(17.836, end + 2.466, u + (j / 15 - 0.5) * span, 3.854, 0.135, 0.125, paint, 'steel')
  for (const d of [16.744, 19.481]) box(d, end + 2.342, u, 0.157, 0.205, span + 0.489, paint, 'steel')
  r.rail(16.064, end + 0.161, u, span + 0.2, paint)
}

// Wooden screen with an asanoha pattern. Each triangle in the lattice
// has three spokes running from its vertices to its centre of mass.
function screen(r, p, y, w, h) {
  const pitch = w / 3,
    step = (pitch * Math.sqrt(3)) / 2
  const rows = Math.floor(h / step),
    rise = h / rows
  const at = (i, j) => [14.527, y + j * rise, p - w / 2 + pitch * (i + (j % 2) * 0.5)]
  for (let j = 0; j < rows; j++) {
    const lo = j % 2 ? j + 1 : j,
      hi = lo === j ? j + 1 : j
    for (let k = 0; k < 5; k++) {
      const i = Math.floor(k / 2)
      const a = at(i, hi),
        b = at(i + 1, lo),
        c = k % 2 ? at(i + 1, hi) : at(i, lo)
      const center = [14.527, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]
      for (const point of [a, b, c]) r.rod(point, center, 0.017, 0xb1783c, 'solid', 4)
      r.rod(a, b, 0.035, walnut, 'solid', 4)
      if (k % 2 === 0) {
        r.rod(a, c, 0.035, walnut, 'solid', 4)
        if (j % 2 === 0) r.rod(b, c, 0.035, walnut, 'solid', 4)
      } else if (j % 2) r.rod(a, c, 0.035, walnut, 'solid', 4)
    }
  }
}

// Two high-ceilinged lounges and a smaller room under the roof.
export function whiskyBar(r) {
  const { half, width, floor, levels, box, rod, strip, room, window } = r
  const gold = 0xb7844b,
    panel = 1.913,
    aperture = width - 2 * panel - 0.454
  r.shell(16.122, 0x534037, 14.516)
  for (let n = 0; n < levels; n += 2) {
    const y = base + n * floor,
      high = n + 1 < levels,
      h = (high ? 2 : 1) * floor,
      top = y + h - 0.152
    const intensity = n === 0 ? 1.068 : n === 2 ? 0.816 : 0.549
    room(y, 14.447, 16.122, top, rgb([1.124, 0.497, 0.228], intensity), walnut)
    window(16.015, y + 0.196, 0, width - 0.352, h - 0.401, 6, 0x482c26)
    for (const f of [-1, 1]) {
      const p = f * (half - 0.12 - panel / 2)
      box(14.769, y + h / 2, p, 0.08, h - 0.456, panel, rgb([1.18, 0.605, 0.196], intensity * 0.866), 'flat')
      screen(r, p, y + 0.258, panel, h - 0.516)
      for (const side of [-1, 1]) {
        const v = p + (side * panel) / 2
        box(14.718, y + h / 2, v, 0.627, h, 0.179, walnut)
        box(14.394, y + h / 2, v, 0.068, h, 0.038, gold, 'steel')
        box(15.388, y + h / 2, v, 1.244, h, 0.14, 0x482725)
      }
      r.table(17.236, y, 1.424 * f, n, n !== 4 || f === 1, 0x561c2b)
      box(16.38, y + 1.04, (f * aperture) / 2, 0.126, 1.906, 0.162, gold, 'steel')
      if (high) {
        // A slim side mezzanine stops short of the central pendant cluster.
        box(18.399, y + floor, p, 5.032, 0.232, panel + 0.594, walnut)
        r.rail(16.236, y + floor, p, panel, gold)
        for (const a of [0.412, 1.144])
          rod([16.143, y + floor + a, p - f * 1.252], [20.963, y + floor + a, p - f * 1.252], 0.039, gold)
      }
    }
    // Back-lit rows of bottles sit on real shelves across the rear wall.
    const rows = high ? 8 : 3
    for (let j = 0; j < rows; j++) {
      const z = y + 1.184 + (j * (h - 1.591)) / rows
      box(20.269, z, 0, 0.674, 0.092, aperture + 0.442, walnut)
      strip(20.742, z + 0.115, 0, aperture + 0.226, rgb([1.28, 0.781, 0.336], intensity))
      for (let k = 0; k < 18; k++) {
        const v = aperture * ((k + 0.5) / 18 - 0.5)
        const seed = (j * 31 + k * 17 + n) % 19
        if (seed === 1 || seed === 6) continue
        const height = 0.207 + 0.093 * (seed % 4)
        const shade = [0x64230f, 0x24462c, 0x924b19, 0x331b20, 0x706533][seed % 5]
        const bottom = z + 0.044
        box(20.263, bottom + height * 0.5, v, 0.135, height, 0.143, shade, 'steel')
        box(20.26, bottom + height + 0.044, v, 0.058, 0.137, 0.064, shade, 'steel')
        box(20.19, bottom + height * 0.52, v, 0.016, 0.123, 0.096, seed % 2 ? 0xebcd87 : 0xe6dfcf)
      }
    }
    box(19.029, y + 0.609, 0, 0.802, 1.086, aperture + 0.69, walnut)
    box(19.029, y + 1.173, 0, 0.971, 0.089, aperture + 0.76, gold, 'steel')
    strip(18.6, y + 1.063, 0, aperture + 0.66, rgb(warm, intensity))
    for (let i = 0; i < 9; i++) {
      const v = (i - 4) * 0.501
      const drop = high
        ? 1.482 + (4 - Math.abs(i - 4)) * 0.596 + 0.283 * Math.sin(i * 4 + n)
        : 0.77 + 0.168 * (i % 3)
      const d = 17.024 + 0.392 * Math.cos(i * 2.91)
      const tip = top - drop
      rod([d, top, v], [d, tip, v], 0.018, brass)
      const len = high ? 0.939 : 0.48
      lathe(
        r,
        d,
        tip,
        v,
        [
          [0.124, 0],
          [0.124, -len],
        ],
        rgb([1.458, 1.115, 0.547], intensity),
        'flat',
        8
      )
      for (const a of [0, -len])
        lathe(
          r,
          d,
          tip + a,
          v,
          [
            [0, 0.058],
            [0.14, 0.023],
            [0.14, -0.047],
            [0, -0.047],
          ],
          gold,
          'steel',
          8
        )
    }
    for (const a of [y + 0.126, top - 0.114]) {
      box(14.61, a, 0, 1.04, 0.276, width, 0x452b25)
      box(14.073, a, 0, 0.06, 0.083, width, gold, 'steel')
    }
    for (let j = 0; j < 6; j++) box(14.998, top - 0.328 - 0.109 * j, 0, 0.308, 0.069, aperture, walnut)
    r.rail(14.582, y + 0.144, 0, aperture, brass, true)
  }
}
