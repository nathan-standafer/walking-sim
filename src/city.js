import { rect, random, pick, rgb } from './builder.js'
const PI = Math.PI
export function buildCity(b, label) {
  const { box, pole, panel, model } = b
  function shop(s, z, width, id, depth = 15) {
    if (s === 1 && z === 30.5) {
      // This unit has a separate, walkable model. Keep the city seed stable.
      if ([0, 2, 4, 7].includes(id)) random()
      return
    }
    let x = depth * s
    const warm = ![1, 6].includes(id)
    panel(
      x,
      3.84,
      z,
      width,
      3.72,
      (-PI / 2) * s,
      'shops',
      rect((id % 2) * 627 + 4, Math.floor(id / 2) * 313 + 4, 620, 306),
      warm ? [1.18, 1.12, 1.1] : [0.97, 1, 1.13]
    )
    box(x - s * 0.15, 5.72, z, 0.6, 0.15, width, 0x46353f)
    box(x - s * 0.08, 2.07, z, 0.32, 0.09, width, 0x4d4046)
    for (const k of [-1, 1]) box(x - s * 0.1, 3.87, z + k * width * 0.5, 0.29, 3.76, 0.14, 0x36313b)
    if ([0, 2, 4, 7].includes(id)) {
      box(x - s * 0.62, 5.19, z, 1.48, 0.14, width - 0.22, pick([0x7e181d, 0x1d426f, 0xa34c26, 0x291b1a]))
      for (let i = -1; i <= 1; i += 2) {
        pole(
          [x - s, 2, z + i * (width / 2 - 0.38)],
          [x - s, 5.18, z + i * (width / 2 - 0.38)],
          0.04,
          0x353040
        )
        model('Lantern', x - s * 0.94, 4.82, z + i * (width / 2 - 0.38), 1.1)
      }
    }
  }
  function billboard(s, z, w, y, h, key, uv, c = 1, x = 14.52) {
    const X = x * s
    box(X + s * 0.36, y, z, 0.69, h + 0.4, w + 0.35, 0x1b1a2a)
    panel(X, y, z, w, h, (-s * PI) / 2, key, uv, [c, c, c])
    for (const a of [-1, 1]) {
      box(X - 0.026 * s, y + a * (h / 2 + 0.07), z, 0.12, 0.095, w + 0.27, 0x62627c, 'steel')
      box(X - 0.026 * s, y, z + a * (w / 2 + 0.07), 0.12, h + 0.2, 0.11, 0x666890, 'steel')
    }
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
      let x = 15 + random() * 0.98,
        h = 14 + random() * 17
      let id = pick([0, 1, 2, 3, 4, 5])
      if (s === 1 && i === -2 && id === 5) id = 3
      const end = h + 5.68
      box((x + 6.04) * s, 1 + end / 2, z, 12, end - 2, 0 + 8.93, 0x323043)
      panel(
        s * x,
        5.68 + h / 2,
        z,
        8.86,
        h,
        (-s * PI) / 2,
        'blocks',
        rect(256 * id + 3, 3, 250, 1018),
        [1.02, 0.97, 1.1]
      )
      // Windowed returns, roof machinery and utility lines
      for (const face of [-1, 1]) {
        panel(
          (x + 6) * s,
          end / 2 + 1,
          z + face * 4.482,
          11.9,
          end - 2,
          face === 1 ? 0 : PI,
          'blocks',
          rect(pick([1, 3, 4]) * 256 + 3, 3, 250, 1018),
          [0.62, 0.58, 0.77]
        )
        pole(
          [s * (x - 0.12), 2, z + face * 4.26],
          [s * (x - 0.12), end + 0.17, z + face * 4.26],
          0.071,
          0x766c71
        )
      }
      box((x + 3) * s, end + 0.24, z, 6.5, 0.49, 9, 0x423a4c)
      box((x + 3) * s, end + 1, z + 1, 3, 2.7, 3.8, 0x272334)
      if (i % 3 === 0) {
        pole([s * (x + 1), end, z], [s * (x + 1), end + 4, z], 0.041, 0x888996)
        box(s * (x + 1), end + 4, z, 0.12, 0.13, 0.12, 0xff172e, 'flat')
      }
      for (let j = 0; j < 3; j++) {
        let p = 7 + random() * (h - 4),
          q = z + pick([-1, 1]) * 2.21
        box((x - 0.24) * s, p, q, 0.49, 0.67, 1.13, 0x817978)
        for (let n = 0; n < 6; n++)
          box((x - 0.504) * s, p - 0.22 + 0.085 * n, q, 0.037, 0.033, 0.83, 0x282437)
      }
      shop(s, z, 8.94, pick([0, 1, 2, 3, 4, 5, 6, 7]), x)
      if (random() < 0.41)
        blade(
          s,
          z - 3.28,
          9 + random() * 10,
          3.1 + random() * 6.3,
          pick([0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 19, 20, 21, 22, 23]),
          x
        )
      if (random() < 0.28 || i === -2) {
        const idx = pick([3, 4, 5, 7, 9, 11, 14, 19])
        billboard(s, z + 2.8, 1.97, 12.8, 11, 'type', label(idx), 1.08, x - 0.68)
      }
      if (random() < 0.35) {
        let Y = end + 2.7
        box(s * (x + 1), Y, z, 1, 4, 8.2, 0x171a28)
        for (const a of [-1, 1]) pole([x * s, end, z + a * 3], [(x + 1) * s, Y, z + a * 3], 0.07, 0x4b4658)
        panel(
          (x + 0.46) * s,
          Y,
          z,
          7.88,
          3.69,
          (-s * PI) / 2,
          'type',
          label(pick([26, 27, 30, 31])),
          [1.05, 1.15, 1.24]
        )
      }
      box(s * (x + 18), 14, z, 15, 27 + random() * 18, 12, 0x171526)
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
    const bottom = start === 25 ? 5.56 : 2
    box(22, (bottom + h) / 2, z, 13.76, h - bottom, w - 0.06, 0x26273a)
    panel(22, 1 + h / 2, end, 13.7, h - 2, 0, 'blocks', rect(1027, 20, 250, 1000), [0.69, 0.74, 0.95])
    shop(1, z, w, pick([2, 3, 4, 5]), 15)
    for (let j = 0; j < 3; j++) {
      box(18 + random() * 7, h + 0.71, z + random() * 3, 1.6, 1.62, 1.9, 0x2b243a)
    }
  }
  billboard(1, 3, 5.79, 14.24, 17, 'blocks', rect(1283, 6, 246, 1011), 1.13)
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
  billboard(1, 39.6, 6.9, 4.12, 3.49, 'east', [1223, 623, 1369, 602, 1384, 734, 1232, 740], 1.07, 13.81)
  for (const z of [25.02, 35.96]) box(14.44, 16.13, z, 0.12, 20.86, 0.12, 0xb9efff, 'flat')
  billboard(-1, 33.5, 10, 17.61, 13.9, 'east', [5, 5, 196, 0, 165, 311, 6, 127], 0.95)
  billboard(-1, 16.8, 8.2, 14.22, 15.8, 'east', [199, 233, 263, 256, 233, 545, 151, 527], 1.13)
  billboard(-1, -52.4, 19.52, 12.76, 21.5, 'market', undefined, 1.06, 14.31)
  billboard(-1, -52.4, 19.52, 29.85, 12.35, 'wheel', [624, 16, 829, 4, 808, 235, 641, 279], 0.82, 14.31)
  billboard(1, -76.2, 8.86, 14.9, 6.2, 'west', [938, 249, 1111, 211, 1100, 330, 940, 351], 0.99, 14.48)
  for (let a of [-1, 1]) blade(-1, -52.4 + a * 11, 11, 9.4, a === 1 ? 8 : 9)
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
}
