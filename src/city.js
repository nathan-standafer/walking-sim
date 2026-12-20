import { parcel, buildUpper, roofSign, serviceWalk } from './architecture.js'
import { rect, random, pick } from './builder.js'
const PI = Math.PI
export function buildCity(b, label) {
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
    if (w > 4 && key !== 'market') serviceWalk(b, s, x, z, y - h * 0.5, w)
  }
  function blade(s, z, y, h, i, depth = 15) {
    let w = h * pick([0.145, 0.174, 0.212, 0.32]),
      x = s * (depth - w / 2 - 0.74)
    if (s < 0 && Math.abs(z + 52.4) < 10.2) return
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
      buildUpper(b, lot, [pick([1, 3, 4]), pick([1, 3, 4])])
      if (i % 3 === 0) {
        pole([s * (x + 2), end, lot.z], [s * (x + 2), end + 4, lot.z], 0.041, 0x888996)
        box(s * (x + 2), end + 4, lot.z, 0.12, 0.13, 0.12, 0xff172e, 'flat')
      }
      for (let j = 0; j < 6; j++) random()
      shop(s, z, 8.94, pick([0, 1, 2, 3, 4, 5, 6, 7]))
      if (random() < 0.41)
        blade(
          s,
          lot.z - lot.width * 0.37,
          9 + random() * 10,
          3.1 + random() * 6.3,
          pick([0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 19, 20, 21, 22, 23]),
          Math.min(x, 14.79)
        )
      if (random() < 0.28 || i === -2) {
        const idx = pick([3, 4, 5, 7, 9, 11, 14, 19])
        if (!lot.wheel)
          billboard(
            s,
            lot.z + lot.width * 0.299,
            1.75,
            12.8,
            11,
            'type',
            label(idx),
            1.08,
            Math.min(x - 1.04, 14.08)
          )
      }
      if (random() < 0.35) {
        const pickId = pick([26, 27, 30, 31])
        if (!lot.wheel) roofSign(b, lot, label, pickId)
      }
      box(s * (x + 18), 14, lot.z, 15, 27 + random() * 18, lot.width, 0x171526)
    }
  }
  // The landmark block, from the bridge eastwards. UVs are in the original
  // reference pixels, ordered top left, top right, bottom right, bottom left.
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
    box(22, (bottom + h) / 2, z + cut * 0.5, 13.76, h - bottom, w - cut - 0.06, 0x26273a)
    panel(22, 1 + h / 2, end, 13.7, h - 2, 0, 'blocks', rect(1027, 20, 250, 1000), [0.69, 0.74, 0.95])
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
  billboard(1, 12, 11.86, 10.36, 9.05, 'ebisu', [629, 192, 817, 204, 817, 458, 628, 456], 1.07, 13.33)
  billboard(1, 12, 11.91, 21.33, 12.66, 'east', [758, 321, 891, 336, 896, 552, 757, 545], 1.04, 13.33)
  box(19.23, 21.33, 12, 11.7, 12.7, 11.84, 0xba8041)
  for (let f of [-1, 1]) {
    panel(
      19.23,
      21.33,
      12 + 6.21 * f,
      11.7,
      12.7,
      f === 1 ? 0 : PI,
      'east',
      [668, 431, 756, 324, 756, 548, 674, 606],
      [1.05, 1, 1]
    )
    panel(
      19.23,
      10.27,
      12 + 6.21 * f,
      11.65,
      9.1,
      f === 1 ? 0 : PI,
      'ebisu',
      [533, 260, 628, 194, 628, 455, 531, 458]
    )
  }
  blade(1, 6, 10.9, 6.87, 1)
  billboard(1, 21.5, 6.63, 15.31, 19.26, 'east', [888, 312, 955, 264, 972, 723, 900, 723], 0.95)
  billboard(1, 21.5, 6.46, 29.19, 8.1, 'east', [895, 143, 957, 56, 958, 242, 899, 285], 1.02)
  billboard(1, 30.5, 10.86, 16.13, 20.43, 'east', [968, 262, 1115, 129, 1165, 700, 989, 715], 0.86)
  billboard(1, 30.5, 10.54, 29.14, 5.18, 'east', [977, 44, 1085, 0, 1098, 104, 978, 237], 0.91)
  billboard(1, 41, 9.7, 9.04, 6.52, 'east', [1167, 485, 1368, 410, 1384, 595, 1173, 634], 0.97)
  billboard(1, 41, 9.7, 15.94, 6.9, 'east', [1147, 299, 1337, 164, 1358, 354, 1164, 447], 1.15)
  billboard(1, 41, 9.7, 23.38, 7.58, 'east', [1124, 0, 1316, 0, 1329, 120, 1145, 270], 1.02)
  billboard(1, 50, 7.7, 16.63, 21.7, 'east', [1330, 146, 1425, 48, 1531, 678, 1406, 698], 1.07)

  for (const z of [25.02, 35.96]) box(14.44, 16.13, z, 0.12, 20.86, 0.12, 0xb9efff, 'flat')
  billboard(-1, 33.5, 10, 17.61, 13.9, 'east', [5, 5, 196, 0, 165, 311, 6, 127], 0.95)
  billboard(-1, 16.8, 8.2, 14.22, 15.8, 'east', [199, 233, 263, 256, 233, 545, 151, 527], 1.13)
  // The illuminated sign sits on the station fascia. Split its artwork
  // from the upper floors so none of the moving cars obscures the name.
  billboard(-1, -52.4, 14.12, 7.31, 3.21, 'market', rect(1, 789, 1198, 303), 1.12, 10.69)
  box(-12.8, 7.32, -52.4, 3.65, 3.48, 14.26, 0x342d36)
  billboard(-1, -52.4, 14.32, 24.54, 9.11, 'market', rect(0, 456, 1199, 332), 0.99, 13.98)
  billboard(-1, -52.4, 19.52, 33.2, 7.91, 'market', rect(0, 0, 1199, 456), 0.78, 14.31)
  billboard(-1, -52.4, 13.81, 11.3, 4.11, 'market', rect(30, 8, 1141, 243), 0.63, 14.31)
  box(-15.2, 22.35, -52.4, 1.04, 33.56, 24.21, 0x414150)
  for (let k = -60; k <= 60; k++) box(-14.625, 22.35, -52.4, 0.11, 33.48, 0.032, 0x625f68)
  billboard(1, -76.2, 8.86, 14.9, 6.2, 'west', [938, 249, 1111, 211, 1100, 330, 940, 351], 0.99, 14.48)
  for (let a of [-1, 1]) blade(-1, -52.4 + a * 12.31, 11, 9.4, a === 1 ? 8 : 9)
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
