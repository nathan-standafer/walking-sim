import { shelves } from './shop-layout.js'
import { rect } from './builder.js'
const { PI, sin, cos } = Math
const black = 0x202735,
  metal = 0x878887,
  white = 0xfffefd
const base = [
  0xf4be5a, 0x146e4c, 0xb33825, 0xbcb6a7, 0x953c27, 0x347540, 0xe8919d, 0xe7d0a0, 0x8e9c44, 0xff9521,
  0x8fd3eb, 0x523421, 0xf59936, 0xb0a275, 0xee6131, 0xf8e4b9,
]
const rims = [0xfff3d7, 0x2b8421, 0x3488dd, 0xeac594]
const cuts = [0, 329, 630, 947, 1261]
function patch(id, left = 0, top = 0, right = 1, bottom = 1) {
  const row = id >> 2,
    x = (id % 4) * 311.75 + 6,
    y = cuts[row] + 6
  const w = 299,
    h = cuts[row + 1] - cuts[row] - 12
  return rect(
    (x + w * left) / 1247,
    (y + h * top) / 1261,
    (w * (right - left)) / 1247,
    (h * (bottom - top)) / 1261
  )
}
const price = (id) => rect((id % 8) * 256 + 5, 1074 + Math.floor(id / 8) * 128, 246, 120)
export function stock(b, fit, light, sign, pane, art, aisle) {
  let seed = 42
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Taper and crimp each packet at both ends. Each patch wraps from the
  // front onto the sides and back, so the packets have a real cross section.
  function packet(x, y, z, w, h, id, s) {
    const slant = (rand() - 0.5) * 0.02
    const point = (k, j) => {
      const angle = (k * PI) / 4
      const puff = [0.19, 1, 0.91, 0.11][j]
      const pinch = j === 0 || j === 3 ? 1.12 : 1
      return [
        x + s * sin(angle) * w * 0.5 * pinch + (slant * j) / 3,
        y + [0, 0.2, 0.76, 1][j] * h,
        z + s * cos(angle) * puff * 0.042,
      ]
    }
    for (let i = -2; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        let u = ((i + 2) % 4) * 0.25
        const v = [1, 0.8, 0.24, 0]
        b.quad(
          [point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), point(i, j)],
          white,
          'products',
          patch(id, u, v[j + 1], u + 0.25, v[j])
        )
      }
  }
  // A spun profile makes both scales of bottles and tapered instant noodle tubs.
  function round(x, y, z, id, r, h, a) {
    const bottle = id < 12,
      color = base[id]
    const profile = bottle
      ? [
          [0, 0.89],
          [0.08, 1],
          [0.74, 1],
          [0.9, 0.46],
          [1, 0.46],
        ]
      : [
          [0, 0.77],
          [0.9, 1],
          [1, 1.045],
        ]
    a += (rand() - 0.5) * 0.29
    const point = (i, j) => {
      const phi = a + (i * PI) / 5
      return [x + r * profile[j][1] * sin(phi), y + h * profile[j][0], z + r * profile[j][1] * cos(phi)]
    }
    for (let i = -2; i < 8; i++) {
      for (let j = 0; j < profile.length - 1; j++) {
        const pts = [point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), point(i, j)]
        const u = ((i + 2) % 5) / 5
        if (j === (bottle ? 1 : 0)) b.quad(pts, white, 'products', patch(id, u, 0, u + 0.2, 1))
        else b.quad(pts, j === profile.length - 2 ? (bottle ? rims[id % 4] : white) : color, 'store')
      }
    }
    let top = bottle ? r * 0.46 : r * 1.043
    for (let k = 0; k < 5; k++) {
      const cap = (i) => [x + sin((i * PI) / 5 + a) * top, y + h, z + cos((i * PI) / 5 + a) * top]
      b.quad(
        [cap(2 * k), cap(2 * k + 1), cap(2 * k + 2), [x, y + h, z]],
        bottle ? rims[id % 4] : 0xffe5ac,
        'store'
      )
    }
  }
  function carton(x, y, z, w, h, id, s) {
    fit(x, y + h * 0.5, z, w, h, 0.064, base[id])
    b.quad(
      [
        [x - s * w * 0.5, y + h, z + s * 0.033],
        [x + s * w * 0.5, y + h, z + s * 0.033],
        [x + s * w * 0.5, y, z + s * 0.033],
        [x - s * w * 0.5, y, z + s * 0.033],
      ],
      white,
      'products',
      patch(id)
    )
    for (const side of [-1, 1]) {
      const edge = x + side * (w * 0.5 + 0.0008)
      b.quad(
        [
          [edge, y + h, z + 0.032],
          [edge, y + h, z - 0.032],
          [edge, y, z - 0.032],
          [edge, y, z + 0.032],
        ],
        white,
        'products',
        patch(id, 0.1, 0, 0.4, 1)
      )
    }
  }
  function onigiri(x, y, z, id) {
    const top = y + 0.17,
      side = 0.084
    for (const s of [-1, 1]) {
      const front = z + s * 0.036
      const a = [x, top, front],
        b0 = [x - side, y, front],
        c = [x + side, y, front]
      b.quad([a, b0, c, a], 0x22342a, 'nori')
      b.quad(
        [a, [x + s * side, y, front], [x + s * side, y, z - s * 0.036], [x, top, z - s * 0.036]],
        0x334538,
        'nori'
      )
    }
    fit(x, top, z, 0.022, 0.017, 0.075, 0xdb4321)
    fit(x, y + 0.107, z - 0.037, 0.008, 0.111, 0.002, 0xe23c28)
    sign(x, y + 0.054, z - 0.039, 0.089, 0.045, PI, rect((id % 4) * 512 + 5, 2053, 500, 243))
  }
  for (const [rack, [cx, cz, length, depth, face, count]] of shelves.entries()) {
    const double = face === 0,
      H = count * 0.273 + 0.133
    const sections = Math.round(length / 0.95),
      span = length / sections
    fit(cx, 2.087, cz, length, 0.124, depth - 0.062, black)
    fit(cx, 2.026 + H * 0.5, cz - face * 0.235, length, H, 0.064, 0x918476)
    for (let k = 0; k <= sections; k++) {
      const x = cx - length * 0.5 + k * span
      fit(x, 2.026 + H * 0.5, cz - face * 0.216, 0.042, H, 0.112, metal)
      if (!double) light(x, 2.035 + H, cz + face * 0.175, span * 0.56, 0.019, 0.08, [1.4, 1.25, 0.95])
    }
    for (let row = 0; row < count; row++) {
      const y = 2.172 + row * 0.273
      fit(cx, y, cz, length, 0.038, depth, 0xece2cb)
      for (const s of double ? [-1, 1] : [face]) {
        const edge = cz + s * depth * 0.5
        fit(cx, y, edge, length, 0.054, 0.019, black)
        let prev = -1
        for (let k = 0; k < sections; k++) {
          const mid = cx - length * 0.5 + (k + 0.5) * span
          const rice = rack === 3 && k >= sections - 2
          const kind = (rack === 1 || rack === 3 ? [3, 3, 1, 0, 3, 1, 0] : [1, 0, 1, 1, 0, 0, 1])[row]
          let id = kind * 4 + Math.floor(rand() * 4)
          if (id === prev) id = kind * 4 + ((id + 1) % 4)
          prev = id
          const n = rice ? 5 : kind === 0 ? 5 : kind === 1 ? 7 : 6
          for (let i = 0; i < n; i++) {
            if (rand() > 0.944) continue
            const x = mid + ((i + 0.5 - n * 0.5) * span) / n,
              z = edge - s * (0.07 + rand() * 0.038 + (rand() > 0.92 ? 0.118 : 0))
            const h = 0.18 + 0.019 * (id % 3) + 0.01 * rand()
            if (rice) {
              onigiri(x, y + 0.02, z, id)
              if (rand() < 0.79) onigiri(x, y + 0.02, z + 0.124, id)
              continue
            }
            if (kind === 0) packet(x, y + 0.02, z, ((0.773 + 0.07 * rand()) * span) / n, h + 0.011, id, s)
            if (kind === 1) carton(x, y + 0.02, z, (0.94 * span) / n, h, id, s)
            if (kind === 3) round(x, y + 0.02, z, id, (span / n) * 0.444, 0.151, s === 1 ? 0 : PI)
          }
          for (let j = -1; j <= 1; j++) {
            const x = mid + j * span * 0.333
            sign(x, y, edge + s * 0.012, 0.106, 0.05, s === 1 ? 0 : PI, price(rice ? 4 : id), 1.06)
          }
          if (!rice && (k + row * 5 + rack) % 7 === 1) {
            fit(mid, y - 0.039, edge + s * 0.016, 0.21, 0.115, 0.014, 0xe33925)
            sign(mid, y - 0.039, edge + s * 0.026, 0.193, 0.092, s === 1 ? 0 : PI, price(id))
          }
        }
      }
    }
    if (double)
      for (const s of [-1, 1]) {
        const x = cx + s * length * 0.5
        fit(x, 2.044 + H * 0.5, cz, 0.064, H, depth + 0.014, 0xc99965, 'wood')
        fit(x + 0.04 * s, 2.894, cz, 0.031, 1.06, 0.809, black)
        art(x + 0.059 * s, 2.894, cz, 0.772, 1.024, (s * PI) / 2, rack + (s === 1 ? 2 : 0))
        for (const dz of [-0.398, 0.398]) fit(x + 0.046 * s, 2.044 + H * 0.5, cz + dz, 0.028, H, 0.023, metal)
      }
  }
  // Refrigerator cabinet, LED reveals, glazed doors, seals, shelving and handles.
  fit(24.37, 3.262, 30.5, 0.62, 2.45, 10.54, black)
  fit(24.02, 2.165, 30.5, 0.348, 0.27, 10.58, black)
  fit(24.095, 4.574, 30.5, 0.52, 0.435, 10.62, 0xe6eae6)
  light(23.817, 4.351, 30.5, 0.033, 0.052, 10.56)
  for (let k = 0; k < 5; k++) {
    const z = 26.34 + k * 2.08
    sign(23.819, 4.574, z, 1.939, 0.383, -PI / 2, aisle([4, 6, 2, 7, 6][k]), 1.21)
  }
  for (let i = 0; i < 10; i++) {
    const z = 25.82 + i * 1.04
    pane(23.803, 3.32, z, 1.014, 2.038)
    fit(23.775, 3.32, z - 0.5, 0.1, 2.05, 0.052, black)
    light(23.879, 3.32, z - 0.436, 0.033, 2.019, 0.026)
    fit(23.725, 3.263, z + 0.414, 0.058, 0.692, 0.048, metal)
    for (let j of [-1, 1]) fit(23.749, 3.26 + 0.35 * j, z + 0.414, 0.118, 0.048, 0.048, black)
    for (let k = 0; k < 9; k++) fit(23.833, 2.078 + k * 0.023, z, 0.028, 0.006, 0.916, 0x434853)
    for (let row = 0; row < 7; row++) {
      const y = 2.332 + 0.286 * row
      fit(23.977, y, z, 0.25, 0.024, 1.014, 0xa0a4af)
      fit(23.85, y, z, 0.032, 0.035, 1.014, black)
      const id = 8 + (rand() < 0.68 ? [3, 0, 2, 1, 0][Math.floor(i / 2)] : Math.floor(rand() * 4))
      for (let j = -1; j <= 1; j++) sign(23.831, y, z + j * 0.307, 0.085, 0.04, -PI / 2, price(id))
      for (let j = 0; j < 10; j++) {
        if (rand() > 0.932) continue
        const dz = z + (j - 4.5) * 0.092
        round(23.96 + rand() * 0.032, y + 0.014, dz, id, 0.042, 0.194 + (id % 3) * 0.024, -PI / 2)
      }
    }
  }
}
