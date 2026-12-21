import { octopus } from './octopus.js'
import { canalUpper } from './canal-buildings.js'
import { parcel, buildUpper, roofSign, serviceWalk } from './architecture.js'
import { rect, random, pick } from './builder.js'
const PI = Math.PI
export function buildCity(b, label, upstairs) {
  const { box, pole, panel } = b
  const units = []
  function shop(side, z, width, original) {
    // Leave Tonbori Mart to the walkable store builder. Keep the existing
    // skyline, lamp and crowd random streams stable across ground-floor edits.
    if (side !== 1 || z !== 30.5) units.push({ side, z, width, original })
    if ([0, 2, 4, 7].includes(original)) random()
  }
  function billboard(s, z, w, y, h, key, uv, c = 1, x = 14.52) {
    const X = x * s
    box(X + s * 0.36, y, z, 0.69, h + 0.4, w + 0.35, 0x1b1a2a)
    panel(X, y, z, w, h, (-s * PI) / 2, key, uv, [c, c, c])
    for (const a of [-1, 1]) {
      box(X - 0.026 * s, y + a * (h / 2 + 0.07), z, 0.12, 0.095, w + 0.27, 0x62627c, 'steel')
      box(X - 0.026 * s, y, z + a * (w / 2 + 0.07), 0.12, h + 0.2, 0.11, 0x666890, 'steel')
    }
    if (w > 4) serviceWalk(b, s, x, z, y - h * 0.5, w)
  }
  function blade(s, z, y, h, i, depth = 15) {
    let w = h * pick([0.145, 0.174, 0.212, 0.32]),
      x = s * (depth - w / 2 - 0.74)
    if (s < 0 && ((z > -89.55 && z < -40.2) || Math.abs(z + 24.1) < 2)) return
    box(x, y, z, w + 0.18, h + 0.21, 0.42, 0x291e32)
    for (let f of [-1, 1]) {
      panel(x, y, z + f * 0.215, w, h, f === 1 ? 0 : PI, 'type', label(i), [1.08, 1.05, 1.06])
      box(x + (s * w) / 2, y + f * h * 0.42, z, 2, 0.095, 0.19, 0x393142, 'steel')
    }
  }
  for (const s of [-1, 1]) {
    for (let i = -16; i <= 14; i++) {
      let start = i * 9,
        z = start + 4.5
      if (s === 1 && i >= 0 && i < 6) continue
      // Preserve the shop, sign and garden sequence across architectural edits.
      random()
      const h = 14 + random() * 17
      let id = pick([0, 1, 2, 3, 4, 5])
      if (s === 1 && i === -2 && id === 5) id = 3
      const lot = parcel(s, i, h, id)
      const { front: x, end } = lot
      const custom = s < 0 && i >= -10 && i <= -8
      const returns = [pick([1, 3, 4]), pick([1, 3, 4])]
      if (!custom && !canalUpper(b, lot, upstairs)) buildUpper(b, lot, returns)
      if (!custom && i % 3 === 0) {
        pole([s * (x + 2), end, lot.z], [s * (x + 2), end + 4, lot.z], 0.041, 0x888996)
        box(s * (x + 2), end + 4, lot.z, 0.12, 0.13, 0.12, 0xff172e, 'flat')
      }
      for (let j = 0; j < 6; j++) random()
      shop(s, z, 8.94, pick([0, 1, 2, 3, 4, 5, 6, 7]))
      if (random() < 0.41)
        blade(
          s,
          // Keep the projecting sign beside the lift's guide rails.
          s < 0 && i === 6 ? lot.z - lot.width / 2 + 0.155 : lot.z - lot.width * 0.37,
          9 + random() * 10,
          3.1 + random() * 6.3,
          pick([0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 19, 20, 21, 22, 23]),
          Math.min(x, 14.79)
        )
      if (random() < 0.28 || i === -2) {
        const idx = pick([3, 4, 5, 7, 9, 11, 14, 19])
        if (!custom && !lot.wheel && !(s < 0 && (i === -3 || i === -2)))
          billboard(
            s,
            lot.z + lot.width * 0.299,
            1.75,
            12.8,
            11,
            'type',
            label(idx),
            1.08,
            s < 0 && i === 7 ? 12.91 : Math.min(x - 1.04, 14.08)
          )
      }
      if (random() < 0.35) {
        const pickId = pick([26, 27, 30, 31])
        if (!custom && !lot.wheel) roofSign(b, lot, label, pickId)
      }
      box(s * (x + 18), 14, lot.z, 15, 27 + random() * 18, lot.width, 0x171526)
    }
  }
  // Leave the Asahi corner open for the upper dining rooms.
  for (const [start, end, h] of [
    [0, 6, 23],
    [6, 18, 15],
    [18, 25, 31],
    [25, 36, 27],
    [36, 46, 32],
    [46, 54, 30],
  ]) {
    let w = end - start,
      z = start + w * 0.5
    const bottom = 5.56
    const cut = start === 0 ? 4.35 : 0
    if (start !== 6) {
      box(22, (bottom + h) / 2, z + cut * 0.5, 13.76, h - bottom, w - cut - 0.06, 0x26273a)
      panel(22, 1 + h / 2, end, 13.7, h - 2, 0, 'blocks', rect(1027, 20, 250, 1000), [0.69, 0.74, 0.95])
    }
    shop(1, z, w, pick([2, 3, 4, 5]))
    for (let j = 0; j < 3; j++) {
      box(
        18 + random() * 7,
        h + 0.71,
        z + cut * 0.5 + random() * (cut ? 0 : 3),
        1.6,
        1.62,
        cut ? 1.31 : 1.9,
        0x2b243a
      )
    }
  }
  billboard(1, 5.16, 1.45, 14.24, 16.46, 'type', label(4), 1.08)
  blade(1, 6, 10.9, 6.87, 1)
  const print = (x, y, w, h) => rect(x + 4, y + 4, w - 8, h - 8)
  billboard(1, 21.5, 6.63, 15.31, 19.26, 'milk', null, 1.15)
  billboard(1, 21.5, 6.46, 29.19, 8.1, 'boards', print(1536, 0, 1024, 1280), 1.08)
  billboard(1, 30.5, 10.86, 16.13, 20.43, 'sprint', null, 0.984)
  billboard(1, 30.5, 10.54, 29.14, 5.18, 'boards', print(0, 2224, 1536, 752), 0.98)
  octopus(b)
  billboard(1, 41, 9.7, 12.04, 6.52, 'boards', print(0, 0, 1536, 1024), 1.01)
  billboard(1, 41, 9.7, 18.94, 6.9, 'wind', null, 1.11)
  billboard(1, 41, 9.7, 26.38, 7.58, 'boards', print(0, 1024, 1536, 1200), 1.04)
  billboard(1, 50, 7.7, 16.63, 21.7, 'boards', print(2560, 0, 1024, 2880), 1.04)
  for (const z of [25.02, 35.96]) box(14.44, 16.13, z, 0.12, 20.86, 0.12, 0xb9efff, 'flat')
  // Suspension battens are slightly proud of the screen, like the trip photo.
  for (const y of [10.6, 22.39]) {
    box(14.24, y, 35.05, 0.088, 0.071, 1.44, 0x8a7772, 'steel')
    for (const z of [34.56, 35.52]) box(14.53, y, z, 0.63, 0.082, 0.072, 0x6d6875, 'steel')
  }
  panel(
    14.23,
    16.5,
    35.05,
    1.14,
    11.78,
    -PI / 2,
    'boards',
    [1530, 2981, 1530, 3387, 6, 3387, 6, 2981],
    [0.98, 0.82, 1]
  )
  billboard(-1, 33.5, 10, 17.61, 13.9, 'boards', print(1536, 1280, 1024, 1424), 1.11)
  billboard(-1, 16.8, 8.2, 14.22, 15.8, 'sail', null, 1.1)
  billboard(1, -76.2, 8.86, 14.9, 6.2, 'boards', print(1536, 2704, 1024, 720), 1.09, 14.48)
  // The station replaces two generic projecting signs.
  random()
  random()
  for (let j = -8; j <= 8; j++) {
    for (const s of [-1, 1]) {
      let h = 11 + random() * 21
      box(s * 12, h * 0.5, j * 10 + Math.sign(j || 1) * 178, 7, h, 10, 0x2e2236)
      panel(
        s * 8.46,
        h * 0.5,
        j * 10 + Math.sign(j || 1) * 178,
        9,
        h,
        (-s * PI) / 2,
        'blocks',
        rect(pick([0, 2, 3, 5]) * 256, 0, 255, 1020)
      )
    }
  }
  return units
}
