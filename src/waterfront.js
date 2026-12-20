import { rect } from './builder.js'
import { access, quay, landings } from './route.js'

const iron = 0x524d56
const brass = 0xb3855a
const pi = Math.PI

// Sample the same edge as floorAt(). Every bend falls on a two-metre
// post interval, including the diagonal shoulders of the lookouts.
export function boardwalk(b, s) {
  const { pole, quad, box, panel, model } = b
  for (let z = -150; z <= 150; z += 2) {
    const x = quay(s, z)
    const X = s * (x + 0.095)
    if (z < 150) {
      const end = quay(s, z + 2)
      const next = s * (end + 0.095)
      quad(
        [
          [s * x, 1.35, z],
          [s * end, 1.35, z + 2],
          [s * 10.36, 1.35, z + 2],
          [s * 10.36, 1.35, z],
        ],
        0xffffff,
        'ground'
      )
      const lip = (y, h, tone, material = 'solid') => {
        quad(
          [
            [s * x, y, z],
            [s * end, y, z + 2],
            [s * end, y - h, z + 2],
            [s * x, y - h, z],
          ],
          tone,
          material
        )
      }
      lip(1.35, 0.12, 0x9d8a75)
      lip(1.23, 0.144, 0x41383e)
      lip(1.086, 0.047, 0x8a7258, 'steel')
      // Bearing beam and cross member visible through gaps between pilings.
      box((x + 8.54) * 0.5 * s, 0.989, z, 8.71 - x, 0.21, 0.167, 0x3e3641)
      pole([X, 1.18, z], [next, 1.18, z + 2], 0.115, 0x3f3945, 'solid', 4)
      for (const y of [1.55, 1.758, 1.966, 2.174])
        pole([X, y, z], [next, y, z + 2], 0.014, 0x939399, 'steel', 5)
      pole([X, 2.376, z], [next, 2.376, z + 2], 0.037, 0x5a5964)
      pole([X, 2.46, z], [next, 2.46, z + 2], 0.074, 0xb0704f, 'solid', 10)
      // Angled toe plate and lighter margin inside the railing.
      quad(
        [
          [s * x, 1.354, z],
          [s * end, 1.354, z + 2],
          [s * (end + 0.21), 1.354, z + 2],
          [s * (x + 0.21), 1.354, z],
        ],
        0x77665d
      )
    }
    box(X, 1.852, z, 0.096, 1.022, 0.091, iron, 'steel')
    box(X, 1.404, z, 0.192, 0.101, 0.153, 0x5f5860, 'steel')
    box(X, 2.371, z, 0.14, 0.123, 0.156, 0x797270, 'steel')
    if (z % 4 === 0 || x < 7.49) {
      const post = (x + 0.174) * s
      pole([post, -0.14, z], [post, 1.16, z], 0.159, 0x37333b, 'solid', 8)
      for (const h of [0.29, 0.864]) pole([post, h, z], [post, h + 0.094, z], 0.181, iron, 'steel')
      box(post, 1.038, z, 0.454, 0.119, 0.469, 0x383441)
    }
    if (z % 6 === 0) {
      const f = (x - 0.074) * s
      box(f, 1.17, z, 0.181, 0.285, 0.161, iron, 'steel')
      pole([f, 0.21, z], [f, 1.15, z], 0.113, 0x28252b, 'solid')
      box(f, 1.291, z, 0.285, 0.046, 0.228, brass, 'steel')
    }
    if ((z % 20 === 6 || z % 20 === -12) && x === 7.5)
      model('Lifering', s * 7.44, 1.88, z, 1, s === 1 ? 0 : pi)
    if (Math.abs(z) > 14 && !access.some((a) => Math.abs(z - a) < 1.5))
      box(s * 10.37, 2.45, z, 0.078, 0.92, 0.08, 0x6b626b, 'steel')
  }
  for (const [i, [z]] of landings[s].entries()) {
    const x = quay(s, z)
    for (const f of [-1, 1]) {
      const p = z + f * 2
      box((x + 0.115) * s, 1.781, p, 0.21, 0.76, 0.202, iron, 'steel')
      box((x + 0.115) * s, 2.23, p, 0.22, 0.152, 0.226, [1.36, 1.13, 0.76], 'flat')
      box((x + 0.115) * s, 2.33, p, 0.251, 0.054, 0.25, brass, 'steel')
    }
    if (i % 2 === 0) {
      const u = i % 4 === 0 ? 0 : 1024
      panel(
        (x - 0.016) * s,
        1.89,
        z,
        3.85,
        0.834,
        (-s * pi) / 2,
        'street',
        rect(u + 4, 900, 1016, 248),
        [0.89, 0.83, 0.86]
      )
      panel(
        (x + 0.197) * s,
        1.89,
        z,
        3.85,
        0.834,
        (s * pi) / 2,
        'street',
        rect(u + 4, 900, 1016, 248),
        [0.77, 0.72, 0.74]
      )
      for (const h of [1.465, 2.306]) box((x + 0.094) * s, h, z, 0.219, 0.041, 3.88, 0x524554, 'steel')
    }
  }
}

// Small-scale details along the shop edge. Keep the centre of the upper
// walk, the stair mouths and the convenience store entrance unobstructed.
export function streetFurniture(b, s) {
  const { pole, box, panel, quad } = b
  for (let z = -110; z < 80; z += 2) {
    if (s === 1 && z > 24 && z < 37) continue
    const X = s * 14.474
    box(X, 2.014, z + 1, 0.153, 0.009, 1.993, 0x2a242a)
    for (const f of [-1, 1]) box(X + f * 0.084, 2.019, z + 1, 0.016, 0.012, 1.98, iron, 'steel')
    for (let i = 0; i < 16; i++) box(X, 2.019, z + 0.063 + i * 0.125, 0.142, 0.012, 0.064, 0x817575, 'steel')
  }
  for (let z of access) {
    // Ribbed steel nosings, flush warning studs and drain covers.
    for (const h of [1.35, 2.01]) {
      const x = h === 1.35 ? 9.94 : 11.84
      for (let row = -1; row <= 1; row++) {
        const X = s * (x + 0.113 * row)
        box(X, h + 0.008, z, 0.106, 0.016, 2.49, 0xb3813a)
        for (let i = -10; i <= 10; i++) box(X, h + 0.02, z + i * 0.118, 0.057, 0.012, 0.061, 0xe2b056)
      }
    }
    if (Math.abs(z) < 17) continue
    const x = s * 10.737,
      p = z + 2.04
    // Latticed, warm glass lanterns at the stairheads.
    box(x, 2.234, p, 0.387, 0.449, 0.401, iron, 'steel')
    box(x, 2.89, p, 0.334, 0.911, 0.35, [1.09, 0.84, 0.457], 'flat')
    for (let i = -3; i <= 3; i++) box(x, 2.89 + i * 0.119, p, 0.359, 0.019, 0.361, 0x58483b)
    for (const f of [-1, 1]) {
      box(x, 2.89 + 0.477 * f, p, 0.441, 0.069, 0.439, 0x352831, 'steel')
      for (const q of [-1, 1]) box(x + 0.161 * f, 2.89, p + 0.167 * q, 0.031, 0.924, 0.032, 0x4f433a)
    }
  }
  for (const z of [-103, -68, -47, -25, 16.9, 40, 55, 69]) {
    if (s < 0 && z === -47) continue
    const X = 8.218 * s
    pole([X, 1.351, z], [X, 1.359, z], 0.301, iron, 'solid', 16)
    const disk = (r, y, tone) => {
      for (let i = 0; i < 16; i++) {
        const a = (pi * i) / 8,
          d = (pi * (i + 1)) / 8
        quad(
          [
            [X, y, z],
            [X + Math.cos(a) * r, y, z + Math.sin(a) * r],
            [X + Math.cos(d) * r, y, z + Math.sin(d) * r],
            [X, y, z],
          ],
          tone
        )
      }
    }
    disk(0.3, 1.359, 0x37343e)
    disk(0.26, 1.36, 0x625957)
    for (let i = -3; i <= 3; i++) box(X, 1.36, z + i * 0.058, 0.428 - 0.018 * i * i, 0.004, 0.02, 0x2f2d32)
  }
}
