// The second group replaces the full-height photographic fronts at three
// points along the walk. Coordinates use frontage()'s depth, height and u.
import { rgb } from './builder.js'
import { label } from './signage.js'

const base = 5.75
const pi = Math.PI
const dark = 0x211e2a,
  steel = 0x827984,
  brass = 0xc38a4e,
  wood = 0x623727
const gold = [1.35, 0.859, 0.336],
  cool = [0.51, 1.12, 1.24]

// A vertical glazing or trim strip following any two points on the plan.
function band(r, a, b, y, h, material, color = 0xffffff) {
  const [d, u] = a,
    [x, v] = b
  r.face(
    [
      [d, y + h, u],
      [x, y + h, v],
      [x, y, v],
      [d, y, u],
    ],
    color,
    material
  )
}

function shade(r, d, y, u, radius, height, color) {
  const at = (k, h = y) => [d + radius * Math.cos((k * pi) / 6), h, u + radius * Math.sin((k * pi) / 6)]
  r.rod([d, y, u], [d, y + height, u], radius, color, 'flat', 12)
  for (let j = 0; j < 12; j += 2) r.face([[d, y, u], at(j), at(j + 1), at(j + 2)], color, 'flat')
}

function duct(r, d, u, y, top, radius) {
  r.rod([d, y, u], [d, top, u], radius, steel, 'steel', 12)
  for (let j = y + 0.29; j < top; j += 1.39) {
    r.rod([d, j, u], [d, j + 0.065, u], radius + 0.023, dark, 'steel', 12)
    r.box(d + 0.29, j, u, 0.59, 0.042, radius * 1.75, dark)
  }
}

// Chamfered window frames step outward independently of the three rooms
// behind them. Each reveal has returns all the way back to the glass.
export function hotel(r) {
  const { box, face, window, room, strip, art, half, floor, levels, end } = r
  const spine = 1.47
  const bay = (r.width - spine - 0.14) / 3
  const enamel = 0xe5ddd1
  r.shell(16.32, 0x6f6965, 15.26)
  const p = -half + spine / 2
  box(15.66, (base + end) / 2, p, 2.47, end - base, spine, 0x484252, 'clinker')
  for (let j = -3; j <= 3; j++)
    box(14.38, (base + end) / 2, p + j * 0.191, 0.184, end - base, 0.056, steel, 'steel')
  for (const y of [22.3, 25.4, 28.5]) box(14.052, y, p, 0.88, 0.094, 1.027, steel, 'steel')
  box(13.83, 25.4, p, 0.412, 7.093, 1.333, dark, 'steel')
  art(13.603, 25.4, p, 1.208, 6.943, 'type', label(22), [1.01, 1.19, 1.35])
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor
    room(y, 16.03, 16.32, y + floor - 0.109, 0x362c41, dark)
    const roof = n === levels - 1
    for (let j = 0; j < 3; j++) {
      const u = -half + spine + (j + 0.5) * bay
      const center = y + 0.49 * floor
      const d = (roof ? 15.02 : 13.78) + [0.04, 0.89, 0.46, 0.118, 0.82][(n * 3 + j * 2) % 5]
      const W = bay * 0.5 - 0.065,
        H = floor * 0.5 - 0.185
      const frame = (depth, w, h, cut) =>
        [
          [-w + cut, h],
          [w - cut, h],
          [w, h - cut],
          [w, -h + cut],
          [w - cut, -h],
          [-w + cut, -h],
          [-w, -h + cut],
          [-w, h - cut],
        ].map(([a, b]) => [depth, center + b, u + a])
      function join(a, b, c, mat) {
        for (let k = 0; k < 8; k++) face([a[k], a[(k + 1) % 8], b[(k + 1) % 8], b[k]], c, mat)
      }
      const back = frame(16.41, W, H, 0.213)
      const lip = frame(d + 0.102, W, H, 0.213)
      const front = frame(d, W - 0.081, H - 0.07, 0.174)
      const border = frame(d, 0.924, 1.115, 0.226)
      const inset = frame(d + 0.093, 0.848, 1.038, 0.19)
      const reveal = frame(d + 0.534, 0.848, 1.038, 0.19)
      join(back, lip, 0x615a63, 'steel')
      join(lip, front, 0xabaeb2, 'steel')
      join(front, border, n % 3 === 2 ? 0xccc2ae : enamel, 'masonry')
      join(border, inset, 0x413946, 'steel')
      join(inset, reveal, 0x362f38, 'solid')
      box(16.416, y + 0.23, u, 0.416, 0.52, bay, dark)
      box(16.416, y + floor - 0.295, u, 0.426, 0.59, bay, dark)
      for (const f of [-1, 1]) {
        box(18.48, y + floor / 2, u + f * bay * 0.495, 4.99, floor, 0.103, 0x424047)
        box(16.446, center, u + f * (W - 0.082), 0.444, 3.03, 0.313, dark)
      }
      // Seal the back of the pod and its party walls behind the beveled rim.
      box(16.31, y + 0.143, u, 0.388, 0.316, bay, dark)
      for (const f of [-1, 1]) box(d + 1.479, center, u + f * 0.974, 2.243, 2.58, 0.127, dark)
      window(d + 0.536, center - 1.049, u, 1.721, 2.099, 1, steel)
      box(d + 0.435, center, u + 0.326, 0.141, 2.091, 0.057, dark)
      for (let k = 0; k < 4; k++)
        box(d - 0.011, center - 1.255 - 0.038 * k, u + 0.31, 0.029, 0.023, 0.843, 0x262731)
      box(d - 0.019, center - 1.32, u - 0.62, 0.054, 0.114, 0.358, 0x372c28, 'steel')
      const state = (n * 7 + j * 3) % 11
      const light =
        state < 3
          ? [0.082, 0.082, 0.145]
          : state === 5 || state === 9
            ? [0.46, 0.644, 0.804]
            : rgb([1.19, 0.739, 0.367], 0.72 + 0.3 * Math.cos(n * 7 + j))
      const wall = 19.94
      band(r, [wall, u - W], [wall, u + W], y + 0.05, floor - 0.23, 'lining', light)
      face(
        [
          [wall, y + floor - 0.23, u - W],
          [wall, y + floor - 0.23, u + W],
          [d + 0.45, y + floor - 0.23, u + W],
          [d + 0.45, y + floor - 0.23, u - W],
        ],
        rgb(light, 0.83),
        'lining'
      )
      // Curtains fold behind the frame. The bed, pillow, side lamp and
      // headboard all sit at different depths from the street.
      const folds = [14, 6, 17, 3, 7, 4, 12, 2, 5, 8, 4][state]
      for (let k = 0; k < folds; k++) {
        const side = (n + j) % 2 ? 1 : -1
        box(
          d + 0.777 + (k % 2) * 0.058,
          center,
          u + side * (0.869 - 0.104 * k),
          0.122,
          2.184,
          0.113,
          rgb(light, 0.57 + 0.126 * (k % 2)),
          'flat'
        )
      }
      box(18.41, y + 0.541, u - 0.327, 2.52, 0.715, 1.237, 0x523d39)
      box(18.31, y + 0.98, u - 0.327, 2.381, 0.271, 1.269, rgb(light, 0.76), 'flat')
      box(19.13, y + 1.173, u - 0.327, 0.427, 0.16, 0.874, 0xe2d1bb)
      box(19.711, y + 0.954, u, 0.202, 1.276, 2.16, wood)
      box(18.973, y + 0.68, u + 0.71, 0.436, 1.175, 0.511, wood)
      box(18.973, y + 1.54, u + 0.71, 0.061, 0.58, 0.066, brass, 'steel')
      box(18.973, y + 1.823, u + 0.71, 0.338, 0.381, 0.379, rgb(light, 1.63), 'flat')
    }
    strip(14.234, y + 0.27, p, 1.01, n % 2 ? cool : gold)
  }
}

// Each bay is a shallow sawtooth. Looking back from the blue bridge
// exposes the side returns and the gaps between arcade cabinets.
export function games(r) {
  const { box, rod, room, half, floor, levels, width, strip } = r
  r.shell(16.45, 0x5d464c, 15.22)
  const step = (width - 0.3) / 3
  const red = [1.36, 0.245, 0.145],
    ice = [0.169, 0.848, 1.26]
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.14
    const tint = [ice, red, [0.684, 0.384, 1.13], [1, 0.706, 0.307], [0.311, 0.384, 0.526]][n % 5]
    room(y, 16.25, 16.45, top, rgb(tint, 0.46), dark)
    for (let i = 0; i < 3; i++) {
      const u = -half + 0.15 + i * step
      const d = 14.169 + (i === 2 ? 1.08 : 0) + 0.198 * (n % 2)
      const a = [16.471, u],
        b = [d, u + step],
        c = [16.471, u + step]
      const edge = (h, thick, mat, color) => {
        band(r, a, b, h, thick, mat, color)
        band(r, b, c, h, thick, mat, color)
      }
      edge(y - 0.095, 0.575, 'steel', 0x512738)
      edge(y + 0.48, 0.076, 'flat', n % 2 ? red : ice)
      edge(y + 0.556, top - y - 1.04, 'canalGlass')
      edge(top - 0.484, 0.501, 'steel', 0x322d41)
      edge(top + 0.017, 0.03, 'flat', rgb(tint, 1.23))
      for (let j = 0; j <= 3; j++) {
        const dz = u + (step * j) / 3,
          depth = 16.471 + ((d - 16.471) * j) / 3
        box(depth, y + floor / 2, dz, 0.09, floor, 0.076, steel, 'steel')
        if (j === 3) continue
        const v = dz + step / 6
        // Miniature rhythm game stations, tilted monitors and stools.
        const color = (j + n) % 2 ? ice : red
        const x = 17.69 + 0.226 * Math.sin(2 * n + i)
        box(x, y + 0.61, v, 0.807, 1.12, 0.899, 0x261827)
        box(x + 0.16, y + 1.596, v, 0.474, 1.166, 0.881, 0x211e31, 'steel')
        for (const f of [-1, 1]) {
          box(x - 0.008, y + 1.219, v + f * 0.416, 0.645, 1.81, 0.083, 0xc9bbb0)
          box(x - 0.345, y + 1.462, v + f * 0.416, 0.039, 1.561, 0.041, rgb(color, 0.78), 'flat')
        }
        box(x - 0.372, y + 1.107, v, 0.659, 0.124, 0.869, 0xbeb4ae)
        rod([x - 0.485, y + 1.16, v - 0.203], [x - 0.485, y + 1.288, v - 0.203], 0.029, dark)
        box(x - 0.485, y + 1.306, v - 0.203, 0.081, 0.076, 0.08, red, 'flat')
        const slot = i * 3 + j
        const occupied = [[1, 3, 4, 7], [2, 3, 6], [0, 5], [2, 6, 7], []][n % 5].includes(slot)
        if (occupied) r.seated(x - 1.055, y, v, n, pi / 2, 0.566, 'play')
        const power = occupied ? 1.18 : (n * 4 + i + j) % 5 === 1 || n === 4 ? 0.07 : 0.68
        const graphic = [cool, red, gold, [0.834, 0.325, 1.358]][(i * 3 + j + 2 * n) % 4]
        band(
          r,
          [x - 0.086, v - 0.359],
          [x - 0.086, v + 0.359],
          y + 1.268,
          0.651,
          'arcadeScreen',
          rgb(graphic, power)
        )
        box(x - 0.129, y + 2.056, v, 0.232, 0.149, 0.796, rgb(color, power), 'flat')
        box(x - 1.028, y + 0.314, v, 0.137, 0.481, 0.136, steel, 'steel')
        box(x - 1.028, y + 0.603, v, 0.51, 0.11, 0.503, 0xbb3434)
      }
      // Rolling slats on the quieter top floor and partially drawn shades.
      if (n === levels - 1 || (i === 1 && n % 2 === 1)) {
        for (let j = 0; j < (n === levels - 1 ? 16 : 6); j++)
          band(
            r,
            [a[0] + 0.085, a[1]],
            [b[0] + 0.085, b[1]],
            top - 0.602 - j * 0.116,
            0.087,
            'steel',
            0x66616b
          )
      }
      for (const h of [top, y + 0.092]) {
        const pt = ([x, z]) => [x, h, z]
        r.face(
          [pt(a), pt(b), pt(c), pt(a)],
          h === top ? rgb(tint, 0.42) : 0x3d333d,
          h === top ? 'lining' : 'solid'
        )
      }
      for (const x of [16.84, 18.57, 20.46]) {
        box(x, top - 0.104, u + step * 0.5, 0.283, 0.182, step - 0.12, dark)
        strip(x, top - 0.207, u + step * 0.5, step - 0.3, rgb(tint, 1.37))
      }
    }
    for (const f of [-1, 1])
      box(16.432, y + floor * 0.5, f * (half - 0.143), 0.413, floor, 0.222, 0xb32528, 'masonry')
  }
}

// One revolution per storey, with the opening on the building side.
// The landing connects the last tread and the next one to the same door.
function spiral(r, u) {
  const { box, rod, face, floor, levels, end } = r
  const d = 14.38,
    radius = 1.47,
    enamel = 0x426263
  rod([d, base, u], [d, end + 1.22, u], 0.148, enamel, 'steel', 12)
  for (let n = 0; n <= levels; n++) {
    const y = base + n * floor + 0.096
    box(15.593, y - 0.083, u, 2.291, 0.174, 1.238, 0x4c4d4d, 'steel')
    for (const f of [-1, 1]) {
      const side = u + f * 0.622
      box(16.074, y + 1.056, side, 1.127, 0.069, 0.066, steel, 'steel')
      box(16.579, y + 0.532, side, 0.071, 1.06, 0.07, enamel)
      if (n > 0) rod([15.053, y - 0.151, side], [16.381, y - 0.876, side], 0.062, enamel)
    }
    if (n === levels) break
    const count = Math.ceil(floor / 0.182)
    const at = (j, h = 0, rad = radius) => {
      const t = j / count,
        a = 0.438 + (2 * pi - 0.876) * t
      return [d + rad * Math.cos(a), y + h + t * floor, u + rad * Math.sin(a)]
    }
    for (let j = 0; j < count; j++) {
      const rise = floor / count
      const wedge = (t, h) => [at(j, h, t), at(j + 1, h - rise, t)]
      const [a, b] = wedge(0.121, 0.025),
        [c, e] = wedge(radius, 0.025)
      const [g, h] = wedge(radius, -0.117)
      face([a, b, e, c], 0x7a7b73, 'steel')
      face([g, h, e, c], enamel, 'steel')
      face([a, c, g, at(j, -0.09, 0.121)], 0x323a40, 'solid')
      face([b, e, h, at(j + 1, -rise - 0.09, 0.121)], 0x35383e, 'solid')
      face([at(j, -0.09, 0.121), g, h, at(j + 1, -rise - 0.09, 0.121)], 0x2d3437, 'solid')
      rod(at(j, 0.036), at(j, 1.047), 0.026, enamel, 'solid', 5)
      if (j === count - 1) rod(at(j + 1, 0), at(j + 1, 1.044), 0.032, enamel)
      for (const height of [0.457, 1.041])
        rod(at(j, height), at(j + 1, height), height > 1 ? 0.044 : 0.021, height > 1 ? 0xbab6a5 : enamel)
      if (j % 5 === 1) rod(at(j, 0, 0.156), at(j, -0.085, 1.34), 0.063, enamel)
    }
  }
}

function condenser(r, d, y, u) {
  const { rod, box, face } = r
  box(d, y, u, 0.548, 0.777, 1.179, 0xc0bab2)
  box(d, y - 0.437, u, 0.741, 0.083, 1.293, steel, 'steel')
  const p = (k) => [d - 0.294, y + 0.307 * Math.sin((pi * k) / 7), u - 0.145 + 0.307 * Math.cos((pi * k) / 7)]
  for (let i = 0; i < 14; i++) {
    face([p(i), p(i + 1), [d - 0.295, y, u - 0.145], p(i)], dark, 'solid')
    rod(p(i), p(i + 1), 0.022, steel, 'steel', 4)
  }
  for (let i = -5; i <= 5; i++)
    box(d - 0.316, y + i * 0.053, u - 0.145, 0.024, 0.019, 0.616 - 0.01 * i * i, 0xa8a092)
  for (let i = 0; i < 5; i++) box(d - 0.282, y, u + 0.268 + i * 0.043, 0.03, 0.408, 0.021, 0x564f53)
  for (const f of [-1, 1])
    rod([d - 0.29, y - 0.48, u + f * 0.375], [d + 0.63, y - 0.893, u + f * 0.375], 0.045, dark)
}

// Red brick kitchen wing, directly opposite the wheel.
export function stairKitchen(r) {
  const { half, box, room, window, rod, strip, width, levels, floor } = r
  const clay = 0xc17858
  r.shell(16.38, clay, 16.37)
  const core = half - 2.044
  spiral(r, core)
  const start = -half + 0.655,
    span = 4.481,
    mid = start + span / 2
  for (const u of [-half + 0.236, -half + 0.441, core + 1.48]) {
    duct(r, 15.846, u, base, r.end + 0.84, 0.083)
  }
  for (let n = 0; n < levels; n++) {
    const y = base + floor * n,
      top = y + floor - 0.124
    const tint = [
      [1.05, 0.637, 0.37],
      [0.484, 0.62, 0.71],
      [0.288, 0.228, 0.235],
      [0.977, 0.713, 0.461],
    ][n % 4]
    room(y, 16.22, 16.35, top, tint)
    for (const [lo, hi] of [
      [-half, start],
      [start + span, core - 0.722],
      [core + 0.722, half],
    ])
      box(16.5, y + floor / 2, (lo + hi) / 2, 0.441, floor, hi - lo, clay, 'clinker')
    box(16.5, y + 0.54, mid, 0.441, 1.08, span, clay, 'clinker')
    box(16.5, top - 0.362, mid, 0.441, 0.995, span, clay, 'clinker')
    box(16.5, y + floor - 0.617, core, 0.441, 1.239, 1.451, clay, 'clinker')
    box(16.43, y + 0.574, core, 0.241, 1.003, 1.44, 0x475760, 'steel')
    window(16.66, y + 1.041, core, 1.41, floor - 2.24, 2)
    window(16.71, y + 1.057, mid, span, floor - 1.988, 6)
    box(16.216, y + 1.027, mid, 0.683, 0.128, span + 0.18, steel, 'steel')
    box(16.1, y + floor - 0.743, mid, 0.979, 0.097, span + 0.31, 0x384347, 'steel')
    for (let k = 0; k < 3; k++)
      box(18.903, top - 0.174, mid + (k - 1) * 1.493, 3.47, 0.136, 0.235, rgb(tint, 1.42), 'flat')
    for (let j = 0; j < 8; j++) {
      const u = mid + (j - 3.5) * 0.52
      box(19.313, y + 0.81, u, 1.31, 1.43, 0.49, 0xaaa69b, 'steel')
      box(19.28, y + 1.567, u, 1.41, 0.084, 0.521, steel, 'steel')
      if (j % 3 === 0) box(19.387, y + 1.83, u, 0.329, 0.491, 0.434, 0xddcfa9)
    }
    for (let j = 0; j < (n === 2 ? 17 : 3 + n); j++)
      box(16.96, top - 0.87 - j * 0.098, mid, 0.084, 0.064, span, steel, 'steel')
    const p = core - 1.753
    if (n !== 2) condenser(r, 15.926, y + 1.198, p)
    for (let j = 0; j < 8; j++) box(16.213, y + 2.414 + j * 0.112, p, 0.175, 0.06, 0.856, 0x7d777b, 'steel')
    box(16.102, y + floor - 0.711, core, 0.632, 0.094, 1.754, 0x43403b, 'steel')
    shade(r, 15.96, y + floor - 0.894, core, 0.163, 0.115, gold)
    strip(16.09, y + floor - 0.805, core, 1.058, gold)
    for (const offset of [0.58, 0.696])
      rod(
        [16.023, y + floor - offset, -half + 0.23],
        [16.023, y + floor - offset, core - 1.04],
        0.029,
        dark,
        'solid'
      )
  }
  // A short rooftop enclosure behind the upper landing.
  box(17.839, r.end + 1.278, core, 2.51, 2.632, 2.339, clay, 'clinker')
  box(17.69, r.end + 2.64, core, 3.021, 0.147, 2.59, 0x675f58, 'steel')
  box(16.537, r.end + 1.122, core, 0.168, 2.119, 1.135, 0x424747, 'steel')
  r.rail(16.336, r.end + 0.481, -1.046, width - 2.161, steel)
}

// The existing red sign leaves room for two low storeys and a roof salon.
// Model the bracketwork in the gap between the display and the tiled wall.
export function lanternHouse(r) {
  const { box, room, half, width, rod, window, strip, table, lamp, rail, end } = r
  const sienna = 0x943624
  r.shell(15.71, 0xdec69b, 15.27)
  box(16.14, 14.898, 0, 0.729, 6.42, width, 0x553230, 'clinker')
  for (let j = -3; j <= 3; j++) {
    const u = j * 1.314
    box(15.352, 14.881, u, 0.133, 6.32, 0.155, dark, 'steel')
    for (const y of [12.06, 14.83, 17.76]) rod([14.61, y, u], [15.809, y + 0.424, u], 0.058, steel)
  }
  for (const n of [0, 1, 2]) {
    const y = [base, 8.78, 18.14][n],
      top = [8.665, 11.654, end - 0.116][n]
    const h = top - y
    room(y, 14.96, 15.59, top, [1.182, 0.737, 0.351])
    window(15.797, y + 0.5, 0, width - 0.44, h - 0.815, 8, wood)
    box(15.731, y + 0.243, 0, 0.251, 0.482, width, wood)
    box(15.731, top - 0.142, 0, 0.361, 0.303, width, wood)
    for (let k = -3; k <= 3; k++) {
      const u = k * 1.219
      box(15.347, y + h / 2, u, 0.202, h, 0.148, wood)
      box(15.224, y + h / 2, u, 0.03, h - 0.19, 0.036, brass, 'steel')
      box(18.522, top - 0.089, u, 5.011, 0.161, 0.081, wood)
      if (k % 2 === 0) box(17.792, top - 0.151, u, 0.753, 0.082, 0.421, gold, 'flat')
    }
    for (const f of [-1, 1]) {
      for (let k = 0; k < 9; k++)
        box(15.109, y + h / 2, f * (half - 0.111 - k * 0.101), 0.178, h, 0.051, 0x4a2624)
      table(16.954, y, f * 1.97, n, n < 2 || f < 0, 0x8e2d1c)
      for (let j = 0; j < 4; j++) box(20.721, y + 0.653 + 0.443 * j, f * 2.19, 0.134, 0.066, 3.914, wood)
      for (let j = 0; j < 9; j++) box(20.704, y + 1.39, f * (0.284 + 0.471 * j), 0.158, 2.61, 0.051, wood)
    }
    box(14.975, top - 0.039, 0, 0.974, 0.162, width, 0x34282d, 'steel')
    strip(14.64, top - 0.143, 0, width - 0.104, gold)
    rail(14.844, y + 0.085, 0, width - 0.265, wood)
    if (n === 0 || n === 2) {
      rod([14.714, top - 0.238, -half + 0.125], [14.714, top - 0.238, half - 0.125], 0.046, wood)
      for (let j = 0; j < 13; j++) {
        const u = (j - 6) * 0.677
        const drop = n === 2 ? 0.62 : 0.527
        rod([14.714, top - 0.201, u], [14.714, top - drop, u], 0.014, dark)
        lamp(14.714, top - drop, u, n === 2 ? 1.34 : 1.08)
      }
    } else
      for (let j = -4; j <= 4; j++) {
        box(15.071, top - 0.43, j * 0.909, 0.069, 0.672, 0.871, sienna)
        box(15.029, top - 0.686, j * 0.909, 0.026, 0.042, 0.853, 0xffcf87)
      }
  }
  for (let j = 0; j < 37; j++) {
    const u = ((j - 18) * width) / 37
    rod([14.417, end - 0.112, u], [16.697, end + 0.53, u], 0.097, 0x433841, 'steel', 7)
  }
}

// The round dining bay hugs the exposed edge of the sailboat display.
// Continuous folded bands close the sides, roof, and undersides of the bay.
export function bistro(r) {
  const { room, box, face, rod, window, floor, half, levels, rail, end, strip, table } = r
  const c = -half + 1.65,
    radius = 1.536
  const copper = 0xad7351,
    patina = 0x448079
  const start = c + radius
  const span = half - start - 0.144
  const middle = start + span * 0.5
  const point = (j, radius) => [
    15.86 - radius * Math.sin((pi * j) / 12),
    c - radius * Math.cos((pi * j) / 12),
  ]
  const ring = (h, rise, rad, material, color) => {
    for (let j = 0; j < 12; j++) band(r, point(j, rad), point(j + 1, rad), h, rise, material, color)
  }
  function fan(h, rad, color, material) {
    const p = (k) => [point(k, rad)[0], h, point(k, rad)[1]]
    for (let j = 0; j < 12; j += 2) face([[15.86, h, c], p(j), p(j + 1), p(j + 2)], color, material)
  }
  r.shell(15.861, patina, 15.75)
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.126
    const light = [1, 0.51, 0.84, 0.96, 0.27, 0.91, 0.714][n % 7]
    const tint = rgb([1.248, 0.749, 0.384], light)
    room(y, 15.859, 15.86, top, tint)
    fan(y + 0.089, radius + 0.072, 0x59302a, 'solid')
    fan(top, radius + 0.103, tint, 'flat')
    ring(y - 0.115, 0.62, radius, 'steel', patina)
    ring(y + 0.503, floor - 1.081, radius - 0.034, 'canalGlass')
    ring(top - 0.454, 0.474, radius, 'steel', patina)
    for (const v of [y + 0.01, y + 0.326, y + 0.494, top - 0.913, top - 0.471, top - 0.306])
      ring(v, 0.049, radius + 0.043, 'steel', copper)
    ring(top - 0.174, 0.037, radius + 0.059, 'flat', rgb(gold, 0.88))
    for (let j = 0; j <= 12; j += 2) {
      const [d, u] = point(j, radius + 0.046)
      rod([d, y - 0.086, u], [d, top + 0.037, u], 0.052, copper)
      if (n % 3 === 1 && j < 12) {
        const a = point(j, radius - 0.12),
          b = point(j + 2, radius - 0.12)
        for (let k = 0; k < 9; k++) band(r, a, b, top - 0.6 - k * 0.078, 0.047, 'solid', 0xa7866b)
      }
    }
    // A chandelier and vertical brass ribs behind the curved glass.
    table(15.707, y, c, n, [0, 2, 3, 5].includes(n), 0x8a2d31)
    for (let k = -1; k <= 1; k++) {
      const h = top - 0.776 + 0.22 * Math.abs(k),
        u = c + k * 0.578
      rod([15.366, top, u], [15.366, h, u], 0.019, brass)
      shade(r, 15.366, h, u, 0.149, 0.294, rgb([1.53, 1.253, 0.824], light))
    }
    for (let k = -3; k <= 3; k++) box(19.241, y + 1.595, c + k * 0.416, 0.096, 3.19, 0.084, copper, 'steel')
    box(19.291, y + 0.588, c, 1.294, 1.124, 2.878, wood)
    box(17.82, y + floor / 2, start, 4.052, floor, 0.154, wood)
    if (y >= 22.1) {
      // Two floors rise clear of the sign, facing the bridge.
      window(16.971, y + 0.323, middle, span, floor - 0.64, 6, brass)
      box(15.67, y + 0.055, middle, 0.854, 0.337, span, patina, 'steel')
      strip(15.226, y + 0.016, middle, span, gold)
      rail(15.362, y + 0.207, middle, span - 0.117, copper, true)
      for (const f of [-1, 1]) {
        table(17.914, y, middle + f * 1.53, n, f < 0, 0x66332b)
        shade(r, 17.239, top - 0.266, middle + f * 1.53, 0.296, 0.269, tint)
      }
    } else {
      box(16.26, y + floor / 2, middle, 0.697, floor, span, patina, 'clinker')
      for (const v of [y + 0.222, top - 0.225]) box(15.517, v, middle, 1.162, 0.145, span, dark, 'steel')
    }
  }
  // Stepped copper crown with a tapered roof and a finial.
  ring(end - 0.11, 0.428, radius + 0.145, 'steel', copper)
  for (let j = 0; j < 12; j++) {
    const at = (i, rad, y) => [point(i, rad)[0], y, point(i, rad)[1]]
    face(
      [
        at(j, radius + 0.176, end + 0.318),
        at(j + 1, radius + 0.176, end + 0.318),
        at(j + 1, 0.108, end + 1.458),
        at(j, 0.108, end + 1.458),
      ],
      patina,
      'steel'
    )
    rod(at(j, radius + 0.176, end + 0.322), at(j, 0.095, end + 1.466), 0.035, brass)
  }
  rod([15.86, end + 0.04, c], [15.86, end + 2.67, c], 0.069, copper)
  shade(r, 15.86, end + 2.62, c, 0.143, 0.181, gold)
}

// Separate shafts feed two street kitchens through the plated wall. The
// landing, window, cook, exhaust hood and rear shelving occupy different depths.
export function kitchens(r) {
  const { box, strip, room, half, floor, levels, end, rod, rail, window, leaves } = r
  const glaze = 0x849591,
    white = 0xc7bcad
  const left = -half + 1.773
  const right = half - 1.317
  const span = right - left,
    center = (left + right) / 2
  r.shell(16.184, glaze, 15.69)
  const p = half - 0.683
  duct(r, 14.941, p, base + 0.245, end + 1.224, 0.348)
  duct(r, 15.13, p - 0.581, base, end + 0.378, 0.108)
  duct(r, 15.218, left - 0.202, base, end + 0.529, 0.091)
  for (let k = 0; k < 2; k++)
    rod([14.941, end + 0.97 + k * 0.31, p], [14.941, end + 1.051 + k * 0.31, p], 0.487, steel)
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.13
    const active = [0, 1, 3].includes(n)
    const light = active ? [1.17, 0.873, 0.575] : n % 3 === 2 ? [0.382, 0.555, 0.693] : [0.218, 0.171, 0.208]
    room(y, 15.576, 16.184, top, light)
    for (const [lo, hi] of [
      [-half, left],
      [right, half],
    ]) {
      box(16.052, y + floor * 0.5, (lo + hi) / 2, 0.655, floor, hi - lo, glaze, 'clinker')
    }
    box(16.058, y + 0.424, center, 0.692, 0.855, span, white, 'clinker')
    box(16.058, top - 0.22, center, 0.692, 0.709, span, glaze, 'clinker')
    window(16.146, y + 0.842, center, span, floor - 1.54, 5, dark)
    box(15.827, y + 0.818, center, 0.877, 0.115, span + 0.117, steel, 'steel')
    box(15.588, top - 0.54, center, 0.992, 0.138, span + 0.29, dark, 'steel')
    if (active) {
      box(16.931, y + 0.512, center, 0.814, 0.871, span - 0.123, 0x827574, 'steel')
      box(16.905, y + 0.989, center, 0.932, 0.079, span - 0.06, 0xb2afb3, 'steel')
      box(17.292, top - 0.445, center, 1.04, 0.558, span - 0.47, steel, 'steel')
      strip(16.956, top - 0.733, center, span - 0.53, [1.34, 1.236, 0.914])
      for (const f of [-1, 1]) {
        const u = center + f * 0.916
        r.cook(17.776, y, u, n, f > 0 ? 'chef' : 'ladle')
        rod([16.911, y + 1.036, u], [16.911, y + 1.331, u], 0.238, 0xc7b49f, 'steel', 12)
        rod([16.911, y + 1.331, u], [16.911, y + 1.38, u], 0.25, dark)
        for (let k = 0; k < 3; k++) {
          const v = u + f * (0.408 + 0.132 * k)
          box(16.861, y + 1.161, v, 0.102, 0.268, 0.116, k === 1 ? 0xefdc9c : 0xb1402c)
          box(16.861, y + 1.326, v, 0.05, 0.069, 0.061, dark)
        }
      }
      for (let k = 0; k < 4; k++) box(20.317, y + 1.033 + k * 0.38, center, 0.883, 0.077, span, wood)
    } else {
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 3 + ((i * 3 + n) % 12); j++)
          box(
            16.344,
            top - 0.714 - j * 0.104,
            left + (span * (i + 0.5)) / 5,
            0.11,
            0.06,
            span / 5 - 0.111,
            0x968b79,
            'steel'
          )
      }
      box(17.76, y + 1.16, center, 1.431, 2.14, 1.868, 0x51444a, 'steel')
      box(18.992, top - 0.128, center, 2.58, 0.125, 0.522, light, 'flat')
    }
    if (n % 3 === 0 || active) {
      box(15.083, y + 0.052, center, 1.413, 0.143, span + 0.428, dark, 'steel')
      rail(14.432, y + 0.112, center, span + 0.281, steel)
      for (const f of [-1, 1]) {
        const u = center + f * (span / 2 + 0.126)
        box(15.133, y + 1.168, u, 1.41, 0.06, 0.055, steel, 'steel')
        if (n > 0) rod([15.767, y - 0.632, u], [14.429, y - 0.018, u], 0.06, dark)
      }
      if (n === 3 || n === 6) leaves(14.843, y + 0.134, center + 0.039, 2.21)
    } else condenser(r, 15.371, y + 1.105, center - 0.653)
    // Angled branches, straps and face plates on a common vertical duct.
    rod([14.941, top - 0.517, p], [15.465, top - 0.841, p - 0.233], 0.196, 0x9e9994, 'steel', 10)
    rod([15.465, top - 0.841, p - 0.233], [15.988, top - 0.841, p - 0.233], 0.194, steel, 'steel', 10)
    box(15.706, top - 0.84, p - 0.209, 0.156, 0.544, 0.637, dark)
    for (let k = 0; k < 5; k++) box(15.654, y + 1.44 + 0.137 * k, p, 0.254, 0.072, 0.88, steel, 'steel')
  }
  // Steel-banded water tank behind the rooftop lettering.
  const tank = left + 0.153
  rod([17.881, end + 0.279, tank], [17.881, end + 2.61, tank], 1.21, 0x83796b, 'steel', 18)
  for (let i = 0; i < 4; i++)
    rod(
      [17.881, end + 0.239 + 0.77 * i, tank],
      [17.881, end + 0.354 + 0.77 * i, tank],
      1.26,
      dark,
      'steel',
      18
    )
  box(17.881, end + 2.647, tank, 2.509, 0.103, 2.528, steel, 'steel')
}
