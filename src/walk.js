import { railings, stairRail } from './rails.js'
import { boardwalk, streetFurniture } from './waterfront.js'
import { access, edge } from './route.js'
export function promenade(b, label) {
  const { box, pole, quad, panel, model } = b
  const rails = railings(b)
  model('Ebisu', 0, 0, 0)
  for (let i = -15; i < 15; i++) {
    const x = i + 1
    quad(
      [
        [i, 5.72, -edge(i)],
        [x, 5.72, -edge(x)],
        [x, 5.72, edge(x)],
        [i, 5.72, edge(i)],
      ],
      0xffffff,
      'ground'
    )
  }
  for (const s of [-1, 1]) {
    panel(0, 4.91, 6.88 * s, 4.29, 0.83, s > 0 ? 0 : Math.PI, 'type', label(24))
    box(9.432 * s, 0.354, 0, 1.868, 1.98, 300, 0x23202c)

    const strip = (a, b, y) =>
      quad(
        [
          [a * s, y, -150],
          [b * s, y, -150],
          [b * s, y, 150],
          [a * s, y, 150],
        ],
        0xffffff,
        'ground'
      )
    boardwalk(b, s, rails)
    streetFurniture(b, s)
    strip(11.5, 15.72, 2.01)
    box(13.98 * s, 1, 0, 4.96, 2, 300, 0x393040)
    let last = -150
    for (const a of [...access, 151.4]) {
      let l = a - 1.4 - last,
        z = last + l * 0.5
      box(10.87 * s, 1, z, 1.26, 2, l, 0x393040)
      quad(
        [
          [10.23 * s, 2, -l / 2 + z],
          [10.23 * s, 2, l / 2 + z],
          [10.23 * s, 1.34, l / 2 + z],
          [10.23 * s, 1.34, -l / 2 + z],
        ],
        0xb7a9bf,
        'stone',
        [0, 0, l / 3, 0, l / 3, 0.2, 0, 0.2]
      )
      quad(
        [
          [10.22 * s, 2.01, last],
          [11.51 * s, 2.01, last],
          [11.51 * s, 2.01, last + l],
          [10.22 * s, 2.01, last + l],
        ],
        0xffffff,
        'ground'
      )
      if (Math.abs(z) > 13)
        for (let y of [2.19, 2.44, 2.64, 2.91])
          rails.tube(
            [s * 10.37, y, last],
            [s * 10.37, y, last + l],
            y === 2.91 ? 0.044 : 0.012,
            y === 2.91 ? 0x93836c : 0x605e5d,
            y === 2.91 ? 18 : 6
          )
      if (a < 150) {
        for (let j = 0; j < 4; j++) {
          let x = (10.38 + j * 0.32) * s,
            Y = 1.515 + j * 0.165
          box(x, Y - 0.141, a, 0.323, 0.282, 2.8, 0xada6a9)
          box(x - 0.158 * s, Y - 0.02, a, 0.036, 0.041, 2.77, 0xbabccc, 'steel')
        }
        for (const f of [-1, 1]) {
          rails.fitting(s * 10.36, 2.19, a + 1.36 * f, 0.071, 1.52, 0.072, 0x554e49)
          const side = a + 1.36 * f
          rails.capped([s * 10.19, 2.34, side], [s * 11.57, 2.94, side], 0.038, 0x938c83, 16)
          rails.fitting(s * 11.49, 2.447, side, 0.067, 0.886, 0.071, 0x605755)
          rails.fitting(s * 11.49, 2.039, side, 0.14, 0.06, 0.132, 0x625a50)
          rails.fitting(s * 10.36, 2.905, side, 0.094, 0.103, 0.109, 0x746b5d)
        }
      }
      last = a + 1.4
    }
    for (let z = -132; z <= 132; z += 3) {
      if (access.some((a) => Math.abs(z - a) < 1.55)) continue
      box(10.189 * s, 1.609, z, 0.103, 0.231, 0.33, 0x65514c, 'steel')
      box(10.134 * s, 1.61, z, 0.018, 0.123, 0.19, 0xfff4cb, 'flat')
    }
    // Stone underpass, cable trays and lighting inside the span
    quad(
      [
        [10.067 * s, 4.1, -5.26],
        [10.067 * s, 4.1, 5.26],
        [10.067 * s, 1.35, 5.26],
        [10.067 * s, 1.35, -5.26],
      ],
      0x544b59,
      'stone',
      [0, 0, 3, 0, 3, 0.81, 0, 0.81]
    )
    for (const z of [-3.1, 0, 3.1]) {
      box(9.997 * s, 1.64, z, 0.09, 0.11, 0.26, 0xffedbf, 'flat')
      box(8.93 * s, 3.91, z, 0.23, 0.11, 1.44, 0x686271)
      box(8.93 * s, 3.84, z, 0.14, 0.035, 1.34, 0xfff3cf, 'flat')
    }
    pole([9.834 * s, 3.48, -5.07], [9.834 * s, 3.48, 5.07], 0.07, 0x545464)
    panel(10.033 * s, 2.69, 0, 3.94, 0.64, -Math.PI * 0.5 * s, 'type', label(28))
    for (const z of [-112, 81]) {
      for (let i = 0; i < 4; i++) box(7.68 * s + i * s * 2, 1.99, z, 0.13, 1.37, 0.16, 0x545259, 'steel')
      for (let i = 0; i < 3; i++) box(11 * s, 1.76 + 0.43 * i, z, 6.9, 0.07, 0.094, 0x817986, 'steel')
    }
    for (const f of [-1, 1]) {
      // broad lit staircase onto the bridge
      const X = 11.85 * s
      for (let j = 0; j < 22; j++) {
        let Y = 5.71 - (j * 3.7) / 22,
          Z = f * (5.66 + 0.332 * j)
        box(X, Y - 0.137, Z, 2.81, 0.273, 0.34, 0x9491a8)
        box(X, Y - 0.018, Z + f * 0.16, 2.83, 0.036, 0.042, 0xc2caff, 'steel')
        if (j % 2 === 0) box(X, Y - 0.098, Z + f * 0.174, 1.24, 0.062, 0.024, 0xeef4ff, 'flat')
      }
      for (const a of [-1, 1]) stairRail(rails, X + 1.32 * a, f)
      // Close the back of the steps along the narrow shop lane.
      const wall = 13.265 * s
      quad(
        [
          [wall, 5.696, 5.51 * f],
          [wall, 2.045, 12.95 * f],
          [wall, 2, 12.95 * f],
          [wall, 2, 5.51 * f],
        ],
        0x96857b,
        'stone',
        [0, 0, 2.4, 1.19, 2.4, 1.2, 0, 1.2]
      )
      box(12.79 * s, 3.398, 5.424 * f, 0.938, 2.804, 0.186, 0x40373b)
      for (let i = 0; i < 4; i++) {
        const z = f * (5.566 + 1.624 * i)
        box(13.29 * s, 2.241, z, 0.05, 0.248, 0.283, 0x221f28)
        box(13.321 * s, 2.231, z, 0.017, 0.115, 0.219, 0xffbe69, 'flat')
      }
    }
    // Set the abutment back under the span to expose the shop windows.
    box(11.24 * s, 2.81, 0, 2.33, 3.91, 10.87, 0x1d1825)
    const wall = 12.413 * s
    quad(
      [
        [wall, 4.73, -5.395],
        [wall, 4.73, 5.395],
        [wall, 2, 5.395],
        [wall, 2, -5.395],
      ],
      0x988979,
      'stone',
      [0, 0, 3.55, 0, 3.55, 0.9, 0, 0.9]
    )
    for (const z of [-4.01, -2, 0, 2, 4.01]) {
      box(12.451 * s, 3.297, z, 0.105, 2.573, 0.11, 0x45372c, 'steel')
      box(13.671 * s, 4.13, z, 2.54, 0.081, 0.137, 0x48363b)
      box(13.459 * s, 4.066, z, 0.602, 0.041, 0.092, 0xffcf83, 'flat')
      box(12.527 * s, 2.234, z, 0.089, 0.282, 0.097, 0xffcf83, 'flat')
    }
  }
  for (const z of [-117, 85]) {
    // Street lights and crossheads silhouette the two farther crossings.
    const face = z - Math.sign(z) * 3.46
    for (const x of [-12, -6, 6, 12]) {
      pole([x, 5.66, face], [x, 9.62, face], 0.074, 0x615969)
      for (const f of [-1, 1]) {
        const tip = x + 0.53 * f
        pole([x, 9.24, face], [tip, 9.56, face], 0.039, 0x91817b)
        box(tip, 9.61, face, 0.285, 0.494, 0.268, z < 0 ? [1.3, 0.94, 0.58] : [0.93, 1.02, 1.37], 'flat')
        for (const y of [9.37, 9.88]) box(tip, y, face, 0.368, 0.072, 0.345, 0x4a4251, 'steel')
      }
      box(x, 6.35, face, 0.36, 1.199, 0.35, 0x5d5665)
    }
    box(0, 4.91, z, 31, 1.69, 7.1, 0x827384)
    box(0, 4.14, z, 31, 0.061, 7.22, 0x62adff, 'flat')
    for (let i = -15; i <= 15; i += 0.35)
      box(i, 6.29, z - Math.sign(z) * 3.5, 0.07, 1.09, 0.09, 0x746e87, 'steel')
    box(0, 6.82, z - Math.sign(z) * 3.5, 31, 0.098, 0.11, 0x9896ad, 'steel')
  }
  return rails
}
