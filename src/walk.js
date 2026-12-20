import { access, edge } from './route.js'
export function promenade(b, label) {
  const { box, pole, quad, panel, model } = b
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
    box(9 * s, 0.42, 0, 3, 1.84, 300, 0x393446)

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
    strip(7.5, 10.36, 1.35)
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
          pole([s * 10.37, y, last], [s * 10.37, y, last + l], y === 2.91 ? 0.049 : 0.012, 0x827888)
      if (a < 150) {
        for (let j = 0; j < 4; j++) {
          let x = (10.38 + j * 0.32) * s,
            Y = 1.515 + j * 0.165
          box(x, Y - 0.141, a, 0.323, 0.282, 2.8, 0xada6a9)
          box(x - 0.158 * s, Y - 0.02, a, 0.036, 0.041, 2.77, 0xbabccc, 'steel')
        }
        for (const f of [-1, 1]) {
          box(s * 10.36, 2.19, a + 1.36 * f, 0.071, 1.52, 0.072, 0x73717b, 'steel')
          pole([s * 10.19, 2.34, a + 1.36 * f], [s * 11.57, 2.94, a + 1.36 * f], 0.038, 0x88839a)
        }
      }
      last = a + 1.4
    }
    quad(
      [
        [7.47 * s, 1.23, -150],
        [7.47 * s, 1.23, 150],
        [7.47 * s, 0, 150],
        [7.47 * s, 0, -150],
      ],
      0x615859,
      'stone',
      [0, 0, 90, 0, 90, 0.45, 0, 0.45]
    )
    box(7.49 * s, 1.22, 0, 0.17, 0.2, 300, 0x978d86)
    box(7.44 * s, 0.83, 0, 0.14, 0.15, 300, 0x574341)
    for (let z = -136; z <= 136; z += 2) {
      let X = s * 7.59
      box(X, 1.86, z, 0.125, 1.05, 0.105, 0x524957, 'steel')
      box(X, 1.411, z, 0.19, 0.122, 0.19, 0x453d44)
      box(X, 2.34, z, 0.155, 0.21, 0.15, 0x493d48, 'steel')
      if (z % 20 === 6 || z % 20 === -12) model('Lifering', s * 7.43, 1.89, z, 1, s === 1 ? 0 : Math.PI)
      if (Math.abs(z) > 14 && !access.some((a) => Math.abs(z - a) < 1.5))
        box(s * 10.37, 2.45, z, 0.078, 0.92, 0.08, 0x6b626b, 'steel')
    }
    for (const y of [1.52, 1.73, 1.945, 2.16]) {
      pole([7.59 * s, y, -136], [7.59 * s, y, 136], 0.014, 0x8e8897, 'steel', 5)
    }
    box(s * 7.59, 2.428, 0, 0.167, 0.087, 270, 0xaa6956)
    pole([7.59 * s, 2.465, -135], [7.59 * s, 2.465, 135], 0.074, 0xb36947, 'solid', 12)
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
        for (const a of [-1, 1]) {
          box(X + 1.32 * a, Y + 0.32, Z, 0.092, 1.38, 0.066, 0x7978a1, 'steel')
        }
      }
      for (const a of [-1, 1]) {
        for (let dy of [-0.32, 0.36, 0.99])
          pole(
            [X + 1.32 * a, 5.83 + dy, 5.42 * f],
            [X + 1.32 * a, 2.01 + dy, 12.97 * f],
            dy < 0 ? 0.179 : 0.058,
            0xb4b7cd
          )
      }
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
    box(0, 4.91, z, 31, 1.69, 7.1, 0x827384)
    box(0, 4.14, z, 31, 0.061, 7.22, 0x62adff, 'flat')
    for (let i = -15; i <= 15; i += 0.35)
      box(i, 6.29, z - Math.sign(z) * 3.5, 0.07, 1.09, 0.09, 0x746e87, 'steel')
    box(0, 6.82, z - Math.sign(z) * 3.5, 31, 0.098, 0.11, 0x9896ad, 'steel')
  }
}
