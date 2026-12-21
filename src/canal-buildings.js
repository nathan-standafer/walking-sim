import { rgb, rect } from './builder.js'
import { label } from './signage.js'
import { centre } from './ebisu.js'
import { hotel, games, stairKitchen, lanternHouse, bistro, kitchens } from './river-blocks.js'
import { moonCafe, teaHouse, liftTower, brickHall, grill, whiskyBar } from './quayside.js'

const base = 5.75
const iron = 0x332f39,
  zinc = 0x89818a,
  cedar = 0x683929,
  ebony = 0x301f24
const amber = [1.43, 0.94, 0.42]
const pi = Math.PI
const guests = ['jacket', 'coat', 'student', 'worker', 'bomber', 'grandma', 'hood', 'street']

// Depth is the distance from the channel centre, u is relative to the
// centre of the parcel. Keep the original party walls and shop partitions.
function frontage(b, lot, upstairs) {
  const { z, s, width, levels, floor, end } = lot
  const half = width / 2
  const at = (d, y, u) => [s * d, y, z + u]
  const box = (d, y, u, D, H, W, c, mat) => b.box(...at(d, y, u), D, H, W, c, mat)
  const rod = (a, c, r, color = iron, mat = 'steel', segments = 6) =>
    b.pole(at(...a), at(...c), r, color, mat, segments)
  const face = (pts, c, mat) =>
    b.quad(
      pts.map((p) => at(...p)),
      c,
      mat
    )
  const pane = (d, y, u, w, h) =>
    face(
      [
        [d, y + h, u - w / 2],
        [d, y + h, u + w / 2],
        [d, y, u + w / 2],
        [d, y, u - w / 2],
      ],
      0xffffff,
      'canalGlass'
    )
  const art = (d, y, u, w, h, key, crop, tint) =>
    b.panel(...at(d, y, u), w, h, (-s * pi) / 2, key, crop, tint)
  const lamp = (d, y, u, scale) => b.model('Lantern', ...at(d, y, u), scale)
  const strip = (d, y, u, w, c = amber) => box(d, y, u, 0.065, 0.044, w, c, 'flat')

  function shell(front, wall, roof = front) {
    // A solid core starts behind the rooms. No facade image closes the openings.
    box(23.9, (base + end) / 2, 0, 5.8, end - base, width, iron, 'masonry')
    for (const f of [-1, 1]) {
      const side = f * (half - 0.09)
      box((21 + front) / 2, (base + end) / 2, side, 21 - front, end - base, 0.18, wall, 'masonry')
      box(16.9, end + 0.29, side, 3.8, 0.63, 0.12, wall, 'masonry')
    }
    box(18.45, base - 0.074, 0, 9.2, 0.18, width, iron)
    box((26.8 + roof) / 2, end + 0.016, 0, 26.8 - roof, 0.21, width, iron, 'masonry')
    box(roof, end + 0.228, 0, 0.18, 0.48, width, wall, 'masonry')
    box(roof, end + 0.49, 0, 0.3, 0.072, width, zinc, 'steel')
    box(20.6, end + 1, half * 0.24, 3.42, 2.1, half, wall, 'masonry')
    box(20.6, end + 2.12, half * 0.24, 3.65, 0.17, half + 0.17, zinc, 'steel')
    for (let j = 0; j < 8; j++)
      box(18.85, end + 0.71 + j * 0.125, half * 0.24, 0.127, 0.058, half - 0.62, iron, 'steel')
  }
  function room(y, d, front, top, tint, wood = cedar) {
    const edge = half - 0.185
    const back = 20.96
    box((d + 21) / 2, y, 0, 21 - d, 0.178, width, wood)
    box(d, y + 0.014, 0, 0.175, 0.238, width, iron, 'steel')
    // Four sides with their own illumination gradients and contact shadows.
    face(
      [
        [back, top, -edge],
        [back, top, edge],
        [back, y, edge],
        [back, y, -edge],
      ],
      tint,
      'lining'
    )
    for (const f of [-1, 1]) {
      const u = f * edge
      face(
        [
          [front, top, u],
          [back, top, u],
          [back, y, u],
          [front, y, u],
        ],
        rgb(tint, 0.76),
        'lining'
      )
    }
    face(
      [
        [back, top, -edge],
        [back, top, edge],
        [d, top, edge],
        [d, top, -edge],
      ],
      rgb(tint, 0.83),
      'lining'
    )
  }
  function rail(d, y, u, w, metal, glass = false) {
    for (const h of [0.16, 1.07]) box(d, y + h, u, 0.086, 0.067, w, metal, 'steel')
    const posts = Math.ceil(w / (glass ? 1.48 : 0.82))
    for (let j = 0; j <= posts; j++)
      box(d, y + 0.58, u + (j / posts - 0.5) * w, 0.062, 1.02, 0.055, metal, 'steel')
    if (glass) pane(d + 0.02, y + 0.18, u, w, 0.86)
    else for (const h of [0.39, 0.69]) box(d, y + h, u, 0.036, 0.024, w, metal, 'steel')
  }
  function window(d, y, u, w, h, bays, color = iron) {
    pane(d, y, u, w, h)
    for (let j = 0; j <= bays; j++)
      box(d - 0.024, y + h / 2, u + (j / bays - 0.5) * w, 0.17, h, 0.079, color, 'steel')
    for (const v of [y, y + h - 0.41, y + h]) box(d - 0.03, v, u, 0.15, 0.078, w, color, 'steel')
  }
  function leaves(d, y, u, w) {
    box(d, y + 0.16, u, 0.44, 0.32, w, 0x473533, 'masonry')
    box(d, y + 0.32, u, 0.48, 0.042, w + 0.05, 0x958480)
    // Radial clusters of folded leaves, with a few trails over the rim.
    for (let j = 0; j < w * 11; j++) {
      const v = u - w * 0.45 + 0.9 * ((j * 0.618) % 1) * w
      const seed = j * 7.4 + y + v
      const depth = d + 0.176 * Math.cos(seed)
      const tip = y + 0.51 + 0.164 * Math.sin(2 * seed)
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4 + seed,
          dx = Math.cos(a),
          dz = Math.sin(a)
        const reach = 0.065 + 0.019 * k,
          h = tip + 0.21 - k * 0.029
        const end = k > 6 && dx < -0.6 && depth < d - 0.111 ? y + 0.19 : h
        const flank = (f) => [
          depth + 0.52 * reach * dx - 0.046 * f * dz,
          h - 0.131,
          v + 0.52 * reach * dz + 0.046 * f * dx,
        ]
        face(
          [[depth, y + 0.326, v], flank(-1), [depth + reach * dx, end, v + reach * dz], flank(1)],
          [0x3d7635, 0x799944, 0xb8b159, 0x496836, 0x39734b][(j + k) % 5],
          'solid'
        )
      }
    }
  }
  function cook(d, y, u, n, name) {
    upstairs.push({
      x: s * d,
      y: y + 0.09,
      z: z + u,
      name,
      action: 'cook',
      yaw: (-s * pi) / 2,
      room: 'river:' + s + ':' + lot.i + ':' + n,
    })
  }
  function seated(d, y, u, n, yaw, height, action = 'dine') {
    upstairs.push({
      x: s * d,
      y: y + 0.08,
      z: z + u,
      seat: height,
      room: 'river:' + s + ':' + lot.i + ':' + n,
      name: guests[(n * 3 + Math.floor(Math.abs(u) * 3) + (u > 0 ? 1 : 0)) % guests.length],
      action,
      yaw,
    })
  }
  function table(d, y, u, n, seat, red) {
    box(d, y + 0.829, u, 1.03, 0.085, 0.86, 0xc28248)
    box(d, y + 0.463, u, 0.154, 0.75, 0.19, ebony)
    for (const f of [-1, 1]) {
      const p = u + f * 0.79
      box(d, y + 0.334, p, 0.734, 0.49, 0.5, ebony)
      box(d, y + 0.616, p, 0.75, 0.084, 0.54, red)
      box(d, y + 0.81, p + f * 0.28, 0.73, 0.78, 0.091, red)
      rod([d, y + 0.88, u + f * 0.24], [d, y + 0.93, u + f * 0.24], 0.133, 0xfaf2db, 'solid', 10)
      box(d + 0.292 * f, y + 0.971, u + f * 0.24, 0.083, 0.19, 0.091, 0xc8954c, 'steel')
      if (seat) seated(d, y, p, n, f === 1 ? pi : 0, 0.59)
    }
  }
  return {
    box,
    rod,
    face,
    pane,
    art,
    lamp,
    strip,
    room,
    shell,
    window,
    rail,
    leaves,
    table,
    seated,
    cook,
    moveBatch: b.moveBatch,
    half,
    end,
    width,
    levels,
    floor,
  }
}

export function canalUpper(b, lot, upstairs) {
  const build = (lot.s > 0 ? restaurants : wheelBank)[lot.i]
  if (!build) return false
  if (!b.mats.canalGlass) {
    const glass = b.app.material('canalGlass')
    glass.forceSinglePass = true
    glass.transparent = true
    glass.depthWrite = false
    b.mats.canalGlass = glass
  }
  build(frontage(b, lot, upstairs), lot)
  return true
}

const restaurants = {
  [-3]: timber,
  [-4]: gardens,
  [-5]: karaoke,
  [-6]: whiskyBar,
  [-8]: stairKitchen,
  [-9]: lanternHouse,
  6: grill,
  8: hotel,
  9: games,
}
const wheelBank = {
  [-2]: arcade,
  [-4]: offices,
  [-5]: service,
  1: bistro,
  2: kitchens,
  4: moonCafe,
  5: teaHouse,
  6: liftTower,
  7: brickHall,
}

function timber(r) {
  const {
    box,
    rod,
    face,
    strip,
    room,
    shell,
    rail,
    window,
    art,
    table,
    lamp,
    width,
    half,
    floor,
    levels,
    end,
  } = r
  shell(15.65, 0xab7d5c, 15.32)
  const span = width - 0.4
  // Clay tile courses on pitched eaves. Projecting round end caps and exposed rafters.
  function eaves(y, d, rise) {
    const lip = 13.48
    const slope = (x, u) => [x, y + (rise * (x - lip)) / (d - lip), u]
    face([slope(lip, -half), slope(lip, half), slope(d, half), slope(d, -half)], 0x383541, 'steel')
    box(lip, y - 0.077, 0, 0.16, 0.157, width, ebony)
    for (let j = 0; j < 32; j++) {
      const u = width * ((j + 0.5) / 32 - 0.5)
      rod(slope(lip - 0.041, u), slope(d, u), 0.069, 0x46424b, 'steel', 6)
      if (j % 2 === 0) box(14.57, y - 0.203, u, 2.08, 0.127, 0.112, cedar)
    }
    strip(14.23, y - 0.237, 0, span - 0.29, [1.29, 0.73, 0.246])
  }
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor
    const top = y + floor - 0.116
    const light = [1, 0.76, 1.12, 0.42, 0.86][n % 5]
    room(y, 13.99, 15.65, top, rgb([1.22, 0.72, 0.31], light))
    box(14.48, y - 0.01, 0, 1.46, 0.3, width, ebony)
    window(15.68, y + 0.42, 0, span, 2.39, 6, ebony)
    box(15.68, y + 0.223, 0, 0.29, 0.45, width, cedar)
    box(15.68, top - 0.22, 0, 0.22, 0.53, width, cedar)
    for (const f of [-1, 1]) {
      box(14.11, y + floor / 2, f * (half - 0.155), 0.28, floor, 0.26, ebony)
      box(15.71, y + 1.64, f * 1.89, 0.26, 3.18, 0.13, ebony)
      // Shoji frames and sliding slatted screens leave views into the room.
      const center = f * (half - 0.94)
      box(15.46, y + 1.54, center, 0.073, 2.29, 1.33, rgb([1.21, 0.775, 0.389], light), 'flat')
      for (let j = -4; j <= 4; j++) box(15.34, y + 1.56, center + j * 0.167, 0.16, 2.35, 0.044, ebony)
      for (let j = 0; j <= 5; j++) box(15.32, y + 0.41 + j * 0.456, center, 0.11, 0.052, 1.43, cedar)
      const u = f * 1.38
      table(16.65, y, u, n, n < 3 && (n !== 1 || f === 1), 0x7d2522)
      art(
        20.91,
        y + 1.64,
        f * 1.72,
        1.19,
        1.49,
        'posters',
        rect(4 + 543 * (n % 2), 4 + 724 * (n % 3), 535, 716),
        rgb([0.95, 0.79, 0.68], light)
      )
      box(18.16, top - 0.145, f * 1.47, 0.41, 0.149, 1.56, rgb(amber, light), 'flat')
    }
    rail(14.067, y, 0, span, cedar)
    for (let j = 0; j < 33; j++) box(14.06, y + 0.614, span * (j / 33 - 0.5), 0.084, 0.9, 0.05, ebony)
    for (let j = 0; j < 5; j++) {
      if (n === 3 || (j === 2 && n % 2 === 1)) continue
      const u = (j - 2) * 1.51
      const drop = 0.68 + 0.12 * ((n + j) % 3)
      rod([14.46, top - 0.06, u], [14.46, top - drop, u], 0.018, ebony)
      lamp(14.46, top - drop, u, n % 2 ? 1.26 : 1.1)
    }
    if (n % 2 === 0)
      for (let j = -2; j <= 2; j++) {
        box(15.21, y + 2.412, j * 0.89, 0.046, 0.562, 0.864, 0x9b2b25)
        box(15.176, y + 2.192, j * 0.89, 0.018, 0.029, 0.85, 0xe0b780)
      }
    if (n < levels - 1) eaves(y + floor - 0.265, 15.68, 0.414)
  }
  // Ridge set back from the canal, with plaster gable ends.
  face(
    [
      [17.69, end + 1.72, -half],
      [17.69, end + 1.72, half],
      [21.72, end + 0.02, half],
      [21.72, end + 0.02, -half],
    ],
    0x383541,
    'steel'
  )
  eaves(end - 0.25, 17.69, 1.97)
  box(17.69, end + 1.78, 0, 0.29, 0.31, width, iron, 'steel')
  for (const f of [-1, 1]) {
    const u = f * (half - 0.02)
    face(
      [
        [13.668, end - 0.201, u],
        [17.69, end + 1.73, u],
        [21.7, end - 0.201, u],
        [13.668, end - 0.201, u],
      ],
      0xd4af82
    )
    rod([13.48, end - 0.25, u], [17.69, end + 1.73, u], 0.13, iron)
  }
}

// Receding dining terraces. A screen on alternate ends shelters the booths.
function gardens(r) {
  const { box, rod, face, strip, room, shell, rail, window, table, leaves, width, half, floor, levels, end } =
    r
  shell(16.89, 0xb6a28b, 15.46)
  const pale = 0xdfc7ab
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.115
    const front = 13.46 + n * 0.46
    const tint = [1, 0.76, 1.07, 0.91][n % 4]
    room(y, front, 16.89, top, rgb([1.16, 0.803, 0.583], tint))
    box(front - 0.046, y + 0.022, 0, 0.243, 0.29, width, pale, 'masonry')
    box(front + 0.05, y + 0.178, 0, 0.38, 0.066, width, zinc, 'steel')
    strip(front - 0.085, y - 0.129, 0, width - 0.1, [1.06, 0.77, 0.46])
    window(17.563, y + 0.159, 0, width - 0.44, 2.925, 7, 0x595258)
    const f = n % 2 ? 1 : -1
    const screen = f * (half - 0.952)
    for (let j = 0; j < 12; j++)
      box(front + 0.46, y + 1.735, screen + (j - 5.5) * 0.142, 0.572, 3.188, 0.066, 0x9f6949)
    for (const side of [-1, 1]) {
      box((front + 17.6) / 2, y + 0.092, side * (half - 0.123), 17.6 - front, 0.179, 0.16, pale)
      box(front + 0.56, y + 1.734, side * (half - 0.16), 0.31, 3.24, 0.22, pale, 'masonry')
      box(17.31, y + 1.73, side * (half - 0.15), 1.44, 3.31, 0.3, pale, 'masonry')
      box((front + 17.4) / 2, y + 1.191, side * (half - 0.16), 17.4 - front, 0.07, 0.068, zinc, 'steel')
      const u = side * 2.088
      table(front + 1.68, y, u, n, n !== 2 || side === f, 0x594b3d)
      for (const d of [front + 1.68, 19.03]) {
        rod([d, top - 0.11, u], [d, top - 0.88, u], 0.023)
        rod([d, top - 0.745, u], [d, top - 0.968, u], 0.257, rgb([1.46, 1.22, 0.81], tint), 'flat', 14)
        const rim = (k) => [
          d + 0.257 * Math.cos((k * pi) / 7),
          top - 0.968,
          u + 0.257 * Math.sin((k * pi) / 7),
        ]
        for (let k = 0; k < 14; k += 2)
          face([[d, top - 0.968, u], rim(k), rim(k + 1), rim(k + 2)], rgb([1.58, 1.35, 1.01], tint), 'flat')
        rod([d, top - 0.716, u], [d, top - 0.778, u], 0.279, 0x624737, 'steel', 14)
      }
      for (let j = 0; j < 6; j++) box(20.87, y + 1.59, u + (j - 2.5) * 0.393, 0.211, 3, 0.066, cedar)
      box(19.67, y + 0.598, u, 0.75, 1.13, 3.7, 0x80523b)
      for (let j = 0; j < 3; j++) {
        box(20.32, y + 1.21 + j * 0.53, u, 0.415, 0.069, 3.62, cedar)
        strip(20.26, y + 1.157 + j * 0.53, u, 3.49)
        for (let k = 0; k < 13; k++) {
          if ((j * 6 + n + k) % 5 === 0) continue
          const h = y + 1.255 + j * 0.53,
            v = u + (k - 6) * 0.251
          const neck = h + 0.202 + 0.059 * Math.sin(j + n * 2 + k * 6.84)
          const color = [0x3e5134, 0x75502b, 0x18241f, 0x9c693d][(j + n + k) % 4]
          rod([20.25, h, v], [20.25, neck, v], 0.077, color, 'solid', 6)
          rod([20.25, neck, v], [20.25, neck + 0.114, v], 0.036, color)
          box(20.167, h + 0.09, v, 0.015, 0.116, 0.103, k % 3 ? 0xe9d6a1 : 0xa92a16)
        }
      }
    }
    rail(front + 0.07, y + 0.133, 0, width - 0.19, iron, true)
    for (let j = -1; j <= 1; j++) leaves(front + 0.29, y + 0.126, j * 3.56, j === 0 ? 1.79 : 1.91)
    // Low partition near the bar and the central foot of the counter.
    box(19.712, y + 1.043, 0, 0.252, 1.973, 0.22, ebony)
    for (let k = -3; k <= 3; k++) box(19.712, y + 1.98, 0.063 * k, 0.086, 1.873, 0.034, cedar)
    // A change of level between terraces exposes the beam ends to the river.
    for (let j = -4; j <= 4; j++) box(front + 2.39, top - 0.116, j * 1.055, 3.76, 0.182, 0.091, cedar)
  }
  rail(15.51, end + 0.38, 0, width - 0.31, zinc)
  for (let j = -2; j <= 2; j++) leaves(15.92, end + 0.36, j * 1.737, 1.71)
}

// A rounded curtain wall, built as a continuous section around the end of
// each projecting booth. The radius is shared by the glass and the flashings.
function karaoke(r) {
  const { box, face, room, shell, art, strip, seated, floor, levels, end, half } = r
  shell(16.1, 0x645866, 15.21)
  const left = -half + 1.71,
    right = half - 0.19
  const mid = (left + right) / 2
  const radius = 1.59
  const accents = [
    [0.32, 0.99, 1.34],
    [1.41, 0.42, 0.53],
    [0.59, 0.46, 1.32],
    [0.24, 0.72, 1.18],
    [0.81, 0.45, 1.14],
  ]
  box(15.14, (base + end) / 2, left - 0.762, 2.92, end - base, 1.827, 0x494551, 'masonry')
  for (let j = 0; j < 8; j++)
    box(13.62, (base + end) / 2, left - 1.477 + j * 0.183, 0.25, end - base, 0.081, zinc, 'steel')
  // Tile-faced spine and the backlit tenant cabinet on stand-off brackets.
  for (const h of [7.6, 12, 16.4]) box(13.27, h, left - 0.785, 0.82, 0.12, 1.34, zinc, 'steel')
  box(12.96, 12, left - 0.785, 0.48, 10.38, 1.95, iron, 'steel')
  art(12.706, 12, left - 0.785, 1.82, 10.19, 'type', label(6), [1.11, 1.14, 1.28])
  for (const f of [-1, 1])
    box(12.69, 12, left - 0.785 + 0.906 * f, 0.064, 10.2, 0.026, [0.41, 0.65, 1.34], 'flat')
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor
    const d = 13.65 + (n === 0 ? 0.68 : n > 4 ? 0.98 : 0)
    const top = y + floor - 0.128
    const light = accents[(n * 3) % 5],
      power = [0.84, 0.91, 0.34, 0.97, 0.59, 0.15, 0.74][n % 7]
    const hue = rgb(light, power)
    room(y, d + radius, 16.1, top, rgb(hue, 0.58), iron)
    const corner = right - radius
    const path = [
      [d, left],
      [d, corner],
    ]
    for (let j = 1; j <= 9; j++)
      path.push([d + radius * (1 - Math.cos((j * pi) / 18)), corner + radius * Math.sin((j * pi) / 18)])
    path.push([16.28, right])
    const pt = (i, h) => [path[i][0], h, path[i][1]]
    for (let i = 0; i < path.length - 1; i++) {
      const band = (lo, hi, c, mat) => face([pt(i, hi), pt(i + 1, hi), pt(i + 1, lo), pt(i, lo)], c, mat)
      band(y - 0.076, y + 0.48, 0x514f5d, 'steel')
      band(y + 0.48, y + 0.57, 0x928995, 'steel')
      band(y + 0.57, y + 0.616, rgb(light, power + 0.23), 'flat')
      band(y + 0.616, top - 0.36, 0xffffff, 'canalGlass')
      band(top - 0.36, top - 0.24, zinc, 'steel')
      band(top - 0.24, top + 0.057, iron, 'steel')
      for (const h of [y + 0.094, top]) {
        const a = pt(i, h),
          c = pt(i + 1, h)
        face(
          [a, c, [16.32, h, c[2]], [16.32, h, a[2]]],
          h === top ? rgb(hue, 0.72) : 0x36313c,
          h === top ? 'lining' : 'solid'
        )
      }
      if (i === 0 || i % 3 === 1) box(...pt(i, y + floor / 2), 0.086, floor, 0.096, iron, 'steel')
    }
    for (let j = 1; j < 4; j++)
      box(d, y + floor / 2, left + ((corner - left) * j) / 4, 0.16, floor, 0.07, iron, 'steel')
    // Upholstery, low tables and individual luminous wall panels.
    for (let i = 0; i < 3; i++) {
      const u = mid + (i - 1) * 1.83
      const accent = i === n % 3 ? 0x983e62 : 0x453554
      box(17.3, y + 0.361, u, 1.05, 0.54, 1.79, accent)
      if ([0, 1, 3, 6].includes(n) && i !== n % 3) seated(17.081, y, u, n, -pi / 2 + 0.163 * (i - 1), 0.55)
      box(17.7, y + 1.06, u, 0.32, 0.81, 1.79, accent)
      box(16.01, y + 0.71, u, 0.77, 0.092, 1.31, 0x453841, 'steel')
      box(16.01, y + 0.366, u, 0.131, 0.63, 0.134, iron)
      box(15.91, y + 0.877, u + 0.22, 0.134, 0.234, 0.128, 0xefe8ca, 'steel')
      box(17.59, top - 0.133, u, 2.72, 0.143, 1.59, iron)
      box(17.59, top - 0.216, u, 2.55, 0.054, 1.48, rgb(hue, 0.88), 'flat')
    }
    for (let j = 0; j < 8; j++) {
      const u = mid + (j - 3.5) * 0.76
      box(18.29, y + 1.68, u, 0.154, 2.83, 0.73, 0x2d2437)
      const tall = 0.41 + 1.24 * Math.abs(Math.sin(n * 3 + j * 0.46))
      box(18.18, y + 0.96 + tall / 2, u, 0.068, tall, 0.072, rgb(hue, 1.12), 'flat')
      for (let k = 0; k < 5; k++)
        box(18.19, y + 1.27 + 0.273 * k, u - 0.28, 0.065, 0.04, 0.352, 0x846265, 'steel')
    }
    // Speakers and recessed monitors are set behind the upholstered bench.
    box(18.04, y + 1.91, mid, 0.154, 1.32, 2.36, iron)
    art(
      17.948,
      y + 1.91,
      mid,
      2.19,
      1.13,
      'boards',
      rect(1542, 1286, 1010, 1413),
      rgb([0.86, 0.74, 1.07], power)
    )
    for (const f of [-1, 1]) {
      box(17.949, y + 2.119, mid + f * 1.512, 0.37, 0.82, 0.406, iron)
      strip(17.734, y + 1.852, mid + f * 1.512, 0.073, hue)
    }
    // Closed blinds on the quieter floors.
    if (n === 5 || n === 2)
      for (let j = 0; j < (n === 5 ? 21 : 10); j++)
        box(d + 0.29, top - 0.39 - j * 0.091, mid - 0.6, 0.11, 0.079, right - left - 1.25, 0x777690, 'steel')
    if (n === 0 || n === 5)
      for (let j = 0; j < 3; j++)
        box(d - 0.3, y + 0.17 + j * 0.1, mid - 0.56, 0.71, 0.09, right - left - 1.31, zinc, 'steel')
  }
}

// Steel stair tower beside a stack of independently lit, recessed offices.
function offices(r) {
  const { box, room, shell, window, strip, rod, leaves, face, floor, levels, half, end } = r
  const split = -half + 3.31,
    span = half - split - 0.14,
    center = split + span * 0.5
  const wall = 0xaaa6a4
  shell(15.85, wall, 14.74)
  for (const u of [-half + 0.1, split]) {
    box(15.377, (end + base) / 2, u, 3.6, end - base, 0.187, iron, 'masonry')
    box(13.469, (end + base) / 2, u, 0.24, end - base, 0.135, 0x91909f, 'steel')
  }
  box(17.21, (end + base) / 2, split - 1.61, 0.136, end - base, 3.15, 0x858284, 'masonry')
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.11
    const d = 14.38 + [0.14, 1.25, 0.03, 0.03, 1.25][n % 5]
    const tint = [
      [0.53, 0.75, 0.91],
      [0.313, 0.354, 0.41],
      [0.74, 0.85, 0.96],
      [0.977, 0.808, 0.636],
      [0.16, 0.2, 0.31],
    ][n % 5]
    room(y, 15.97, 15.85, top, tint)
    const mid = split - 1.64
    // Fold two flights back at the half landing. Stairs remain visible
    // through a separate clear pane at the front of the shaft.
    window(13.656, y, mid, 3.102, floor, 3, 0x565667)
    box(14.854, y + 0.051, mid - 0.958, 2.493, 0.132, 0.91, iron)
    box(14.854, y + floor * 0.5, mid + 1.02, 2.493, 0.154, 0.84, zinc, 'steel')
    for (let k = 0; k < 2; k++) {
      const depth = 14.42 + k * 1.11
      const step = (t, h, off) => [
        depth + off,
        y + (t + k) * floor * 0.5 + h,
        mid + (k ? -1 : 1) * (t - 0.5) * 2.14,
      ]
      for (let j = 0; j < 10; j++) box(...step(j / 10, 0.129, 0), 1.066, 0.08, 0.236, 0xa19a96)
      for (const off of [-0.506, 0.506]) {
        rod(step(0, 0.04, off), step(1, 0.04, off), 0.091, zinc)
        rod(step(0, 1.01, off), step(1, 1.01, off), 0.034, zinc)
        for (let j = 0; j < 4; j++) rod(step(j / 3, 0, off), step(j / 3, 1.01, off), 0.022, iron)
      }
    }
    strip(15.44, y + 2.987, mid + 0.59, 1.349, [0.73, 1.14, 1.42])
    strip(14.67, y + floor * 0.5 - 0.092, mid + 1.02, 0.83, [1.27, 0.74, 0.33])
    box(14.42, y + 1.95, mid - 1.227, 0.206, 0.207, 0.426, [0.064, 0.714, 0.379], 'flat')
    box(14.302, y + 1.95, mid - 1.227, 0.039, 0.046, 0.259, 0xebffe2, 'flat')
    for (const h of [-1, 1])
      rod(
        [14.292, y + 1.95, mid - 1.364],
        [14.292, y + 1.95 + h * 0.058, mid - 1.296],
        0.016,
        0xffffff,
        'flat'
      )
    // The concrete core receives spill from the cool stair fixtures.
    face(
      [
        [17.129, top, mid - 1.51],
        [17.129, top, mid + 1.51],
        [17.129, y, mid + 1.51],
        [17.129, y, mid - 1.51],
      ],
      rgb([0.43, 0.618, 0.72], n % 2 ? 0.7 : 1),
      'lining'
    )
    // Deep sill, side walls and projecting stainless sunshades.
    box((d + 21) * 0.5, y + 0.22, center, 21 - d, 0.51, span, wall, 'masonry')
    box(d + 0.136, top - 0.224, center, 0.64, 0.571, span, iron, 'masonry')
    strip(d + 0.362, top - 0.527, center, span - 0.57, rgb(tint, 0.91))
    box((d + 16.45) * 0.5, y + floor * 0.5, half - 0.134, 16.45 - d, floor, 0.226, wall, 'masonry')
    window(d + 0.12, y + 0.467, center, span - 0.104, floor - 1.08, 4, iron)
    for (let k = 0; k < 3; k++)
      box(d - 0.14, y + 0.03 + 0.16 * k, center, 0.53, 0.077, span + 0.02, zinc, 'steel')
    for (let k = 0; k < 4; k++) {
      const u = center + ((k - 1.5) * span) / 4
      const drop = [4, 7, 21, 9, 13, 5, 19][(k + 2 * n) % 7]
      for (let j = 0; j < drop; j++)
        box(d + 0.24, top - 0.591 - j * 0.075, u, 0.084, 0.044, span / 4 - 0.13, 0xa7a0a4, 'steel')
      box(18.13, top - 0.079, u, 3.71, 0.116, 0.27, rgb(tint, 1.53), 'flat')
      if ((k + n) % 3 === 1) continue
      box(20.52, y + 1.33, u, 0.64, 2.52, span / 4 - 0.065, 0x68646a)
      for (let j = 0; j < 4; j++) box(20.134, y + 0.743 + j * 0.459, u, 0.18, 0.054, span / 4 - 0.091, iron)
      for (let j = 0; j < 5; j++)
        box(20.1, y + 1.471, u - 0.4 + 0.18 * j, 0.236, 0.412, 0.152, j % 2 ? 0x92847f : 0x35495d)
    }
    for (const f of [-1, 1]) {
      const u = center + f * 1.33,
        D = d + 1.27
      box(D, y + 0.9, u, 0.828, 0.089, 1.84, 0xb5a28e)
      box(D, y + 0.513, u + f * 0.567, 0.73, 0.701, 0.552, iron)
      box(D, y + 1.177, u, 0.12, 0.45, 0.134, iron, 'steel')
      box(D, y + 1.41, u, 0.09, 0.54, 0.979, 0x151422)
      box(D - 0.048, y + 1.41, u, 0.016, 0.492, 0.931, rgb(tint, f === 1 ? 0.893 : 0.41), 'flat')
      box(D + 0.758, y + 1.029, u, 0.217, 0.986, 0.601, iron)
      box(D + 0.698, y + 0.614, u, 0.548, 0.184, 0.646, iron)
      box(D + 0.698, y + 0.33, u, 0.136, 0.489, 0.136, zinc, 'steel')
      if (n !== 4) {
        box(D - 0.061, y + 1.504, u - 0.063, 0.023, 0.111, 0.736, rgb(tint, 1.31), 'flat')
        box(D - 0.061, y + 1.314, u + 0.227, 0.023, 0.173, 0.233, rgb(tint, 0.35), 'flat')
      }
    }
    if (n % 2) leaves(d - 0.268, y + 0.367, center + 0.15, span - 1.328)
  }
  box(14.99, end + 0.28, split - 1.644, 3.241, 0.531, 3.55, zinc, 'steel')
}

// A narrow tenanted block behind the blue canal sign. The balconies
// alternate between shuttered rooms and sliding glass doors.
function arcade(r) {
  const { box, rod, shell, room, strip, window, rail, leaves, art, floor, levels, half, width, end } = r
  const porcelain = 0xd8c8b9
  shell(15.38, porcelain, 15.35)
  const step = width / 3
  for (let j = 0; j < 4; j++) {
    const u = ((j - 1.5) * (width - 0.31)) / 3
    box(15.06, (end + base) / 2, u, 0.98, end - base, 0.294, porcelain, 'masonry')
    box(14.545, (end + base) / 2, u, 0.096, end - base, 0.092, 0xab8c70, 'steel')
  }
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor,
      top = y + floor - 0.11
    room(y, 14.69, 15.38, top, [0.475, 0.357, 0.261], iron)
    box(15.28, top - 0.31, 0, 1.49, 0.626, width, 0x765747, 'masonry')
    box(14.484, top - 0.141, 0, 0.194, 0.124, width, zinc, 'steel')
    for (let j = 0; j < 3; j++) {
      const u = (j - 1) * step * 0.965
      const shade = (n * 5 + j * 3) % 8
      const on = shade !== 0 && shade !== 4
      const d = 15.71 + (j === 1 ? 0.34 : 0)
      const screen = shade === 3 || shade === 6
      const w = step - 0.342
      const light = on ? (shade === 5 ? [0.62, 0.776, 0.875] : [1.11, 0.804, 0.418]) : [0.086, 0.08, 0.105]
      box(18.379, y + 1.52, u + 0.117, 0.18, 3.11, step, rgb(light, 0.664), 'flat')
      for (const f of [-1, 1]) box(17.05, y + 1.54, u + f * step * 0.482, 2.886, 3.06, 0.083, cedar)
      box(16.35, y + 0.369, u, 1.26, 0.584, w - 0.25, 0x512b2b)
      box(16.89, y + 0.831, u, 0.167, 0.838, w - 0.25, 0x71493c)
      box(17.66, y + 1.02, u - 0.612, 0.32, 1.28, 0.307, 0x56362d)
      box(17.66, y + 1.78, u - 0.612, 0.4, 0.475, 0.472, rgb(light, 1.39), 'flat')
      // Folded curtains sit behind the sliding panes. Partial closures allow
      // the lamps to read from the stairs even with signs in the foreground.
      const folds = screen ? 21 : on ? 4 + shade : 14
      for (let k = 0; k < folds; k++) {
        const v = u + (n % 2 ? 1 : -1) * (0.5 * w - 0.06 - 0.104 * k)
        box(
          d + 0.217 + 0.056 * (k % 2),
          y + 1.463,
          v,
          0.15,
          2.08,
          0.116,
          rgb(light, 0.55 + 0.19 * (k % 2)),
          'flat'
        )
      }
      window(d, y + 0.379, u, w, 2.24, 2, 0x463338)
      box(d - 0.37, y + 0.25, u, 0.892, 0.449, w + 0.03, 0xa38b7f, 'masonry')
      if (j === 2 || (j === 0 && n % 2 === 1)) {
        const lip = j === 2 ? 13.747 : 14.18
        box((lip + d) / 2, y + 0.037, u, d - lip + 0.147, 0.24, step, porcelain, 'masonry')
        rail(lip, y + 0.149, u, w + 0.12, iron)
        for (const f of [-1, 1])
          box((lip + d) / 2, y + 1.216, u + f * (w / 2 + 0.06), d - lip, 0.067, 0.067, iron, 'steel')
        if ((j + n) % 3 !== 1) leaves(lip + 0.241, y + 0.14, u, 1.99)
        if (n % 3 === 1)
          for (let k = 0; k < 9; k++) box(lip, y + 0.683, u + (k - 4) * 0.235, 0.068, 1.067, 0.086, 0x894532)
      } else {
        box(14.83, y + 0.51, u, 1.19, 0.85, w + 0.127, porcelain, 'masonry')
        box(14.207, y + 0.964, u, 0.193, 0.111, w + 0.162, zinc, 'steel')
      }
      if (on) {
        strip(15.16, y + 2.681, u, 1.205, rgb(light, 0.97))
        box(d + 0.651, y + 2.57, u, 1.245, 0.079, w - 0.09, rgb(light, 0.87), 'flat')
      }
    }
  }
  // Bracketed projecting blade set into the otherwise blank bridge return.
  const u = half - 0.305
  for (const y of [11.3, 14.41, 17.58]) box(14.47, y, u, 1.49, 0.113, 0.22, zinc, 'steel')
  box(13.61, 14.41, u, 0.311, 6.87, 1.29, iron, 'steel')
  art(13.443, 14.41, u, 1.145, 6.71, 'type', label(21), [1.05, 0.99, 0.862])
  for (const v of [half - 0.29, half - 0.46]) rod([14.449, base, v], [14.449, end + 0.34, v], 0.055, zinc)
}

// Only the portion between the last party wall and the tower's corrugated
// wing faces the river. The rest remains a closed wall behind the station.
function service(r, lot) {
  const { box, rod, face, shell, window, rail, strip, floor, levels, half, end } = r
  const edge = centre + 12.23 - lot.z
  const w = half - edge,
    u = (half + edge) * 0.5
  const wall = 0xafa094
  shell(15.36, wall, 15.35)
  box(18.22, (end + base) / 2, edge, 5.96, end - base, 0.183, wall, 'masonry')
  box(17.97, (end + base) / 2, edge - (half + edge) * 0.5, 3.75, end - base, half + edge, 0x635762, 'masonry')
  // A rectangular riser with two offset elbows. Cuff bands sit proud
  // of the four faces at each change in direction.
  const path = [
    [14.73, base + 0.4, edge + 0.79],
    [14.73, 12.4, edge + 0.79],
    [14.73, 13.21, edge + 1.41],
    [14.73, 19.1, edge + 1.41],
    [14.73, 19.91, edge + 0.79],
    [14.73, end + 0.93, edge + 0.79],
    [15.43, end + 1.53, edge + 0.79],
    [17.9, end + 1.53, edge + 0.79],
  ]
  const corners = [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ]
  for (let j = 0; j < path.length; j++) {
    const [d, y, p] = path[j]
    const joint = (k, i) => {
      const [a, h, v] = path[k],
        [f, g] = corners[i % 4]
      return [a + (k < 6 ? f * 0.29 : 0), h - (k >= 6 ? f * 0.29 : 0), v + g * 0.336]
    }
    box(d, y, p, 0.671, 0.124, 0.76, zinc, 'steel')
    if (!j) continue
    for (let i = 0; i < 4; i++)
      face([joint(j - 1, i), joint(j, i), joint(j, i + 1), joint(j - 1, i + 1)], 0xa3988c, 'steel')
  }
  const pipe = half - 0.29
  for (let j = 0; j < 3; j++)
    rod(
      [15.044, base, pipe - j * 0.138],
      [15.044, end + 0.488, pipe - j * 0.138],
      j === 0 ? 0.086 : 0.049,
      j === 1 ? zinc : iron
    )
  function fan(y, p) {
    box(14.797, y, p, 0.683, 0.819, 1.18, 0xc1b6a9, 'masonry')
    const center = [14.44, y, p + 0.124]
    const point = (i) => [
      14.436,
      y + 0.341 * Math.sin((pi * i) / 9),
      p + 0.124 + 0.341 * Math.cos((pi * i) / 9),
    ]
    for (let k = 0; k < 18; k++) {
      face([center, point(k), point(k + 1), center], 0x18172a, 'solid')
      rod(point(k), point(k + 1), 0.024, zinc)
    }
    for (let k = -5; k <= 5; k++)
      box(14.402, y + 0.054 * k, p + 0.124, 0.033, 0.021, 0.665 - k * k * 0.011, 0xbfb6b0, 'steel')
    box(14.432, y, p - 0.386, 0.033, 0.532, 0.176, 0x594e4c)
    box(14.771, y - 0.449, p, 0.816, 0.075, 1.31, zinc, 'steel')
    for (const f of [-1, 1])
      rod([15.18, y - 0.907, p + f * 0.459], [14.49, y - 0.46, p + f * 0.459], 0.037, zinc)
    rod([14.86, y + 0.27, p + 0.54], [15.07, y + 0.46, pipe], 0.052, wall)
  }
  for (let n = 0; n < levels; n++) {
    const y = base + n * floor
    const d = n === 2 || n === 3 ? edge + 1.41 : edge + 0.79
    for (const h of [y + 1.2, y + 3]) {
      box(14.73, h, d, 0.645, 0.053, 0.711, 0x554d52, 'steel')
      box(15.39, h, d, 0.91, 0.093, 0.107, iron)
    }
    // The louvres and pipes mount on a pier beside an open window reveal.
    const door = half - 1.434
    const left = door - 0.83,
      right = door + 0.83
    for (const [a, c] of [
      [edge, left],
      [right, half - 0.08],
    ]) {
      box(15.539, y + floor * 0.5, (a + c) * 0.5, 0.367, floor, c - a, wall, 'masonry')
    }
    for (const [a, c] of [
      [0, 0.625],
      [2.51, floor],
    ]) {
      box(15.539, y + (a + c) * 0.5, door, 0.367, c - a, 1.66, wall, 'masonry')
    }
    const lit = n % 3 === 1 || n === 0
    const light = lit ? (n === 0 ? [0.42, 0.62, 0.79] : [0.91, 0.67, 0.37]) : [0.14, 0.18, 0.237]
    for (const f of [-1, 1]) box(16.94, y + 1.51, door + f * 0.881, 3.24, 3.02, 0.1, 0x4d4954)
    face(
      [
        [18.54, y + 3, left],
        [18.54, y + 3, right],
        [18.54, y, right],
        [18.54, y, left],
      ],
      light,
      'lining'
    )
    box(16.935, y + 2.704, door, 3.17, 0.15, 1.69, 0x605b63)
    box(16.935, y + 0.5, door, 3.17, 0.206, 1.69, iron)
    if (lit) strip(16.4, y + 2.58, door, 1.209, rgb(light, 1.55))
    for (let j = 0; j < 3; j++) box(18.3, y + 0.833 + j * 0.534, door, 0.39, 0.055, 1.67, iron)
    for (let j = 0; j < 4; j++)
      box(17.989, y + 1.575, door - 0.578 + j * 0.362, 0.183, 0.325, 0.302, j === 0 ? iron : 0x7e736d)
    box(15.213, y + 0.041, u, 0.678, 0.187, w - 0.061, 0x7e7171, 'steel')
    box(15.207, y + 0.194, pipe - 0.114, 0.316, 0.154, 0.556, zinc, 'steel')
    window(15.479, y + 0.623, door, 1.649, 1.89, 2)
    box(15.268, y + 0.61, door, 0.509, 0.064, 1.815, zinc, 'steel')
    for (let j = 0; j < (n % 4) * 3; j++)
      box(15.616, y + 2.386 - j * 0.084, door, 0.086, 0.047, 1.622, 0x988f8f, 'steel')
    if (n % 2 === 0) {
      box(14.55, y + 0.069, door, 1.61, 0.162, 2.273, iron, 'steel')
      rail(13.74, y + 0.157, door, 2.238, zinc)
      for (const f of [-1, 1]) {
        const p = door + f * 1.113
        rod([15.36, y - 0.72, p], [13.8, y + 0.005, p], 0.068, iron)
        box(14.52, y + 1.234, p, 1.598, 0.073, 0.065, zinc, 'steel')
      }
      strip(15.092, y + 2.809, door, 0.913, [0.94, 1.07, 1.19])
    } else fan(y + 1.004, door + 0.03)
    const louver = edge + 2.202
    box(15.316, y + 2.45, louver, 0.187, 1.42, 0.87, iron)
    for (let k = 0; k < 8; k++)
      box(15.193, y + 1.834 + k * 0.17, louver, 0.245, 0.068, 0.881, 0x8c8084, 'steel')
    rod([15.19, y + 3.34, edge + 0.04], [15.19, y + 3.17, pipe], 0.034, 0x2c2023, 'solid')
  }
}
