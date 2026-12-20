import { rect } from './builder.js'
import { fortune } from './fortune.js'

const face = Math.PI / 2
const steel = 0x494045,
  yellow = 0xffda35
export function station(b, street, z) {
  const { box, pole, quad, panel } = b
  fortune(b, z)
  // The corrugated cladding stops at the roof, leaving sky above the cap.
  box(-18.88, 21.89, z, 8.48, 32.56, 24.21, 0x35303b)
  for (const s of [-1, 1]) {
    const wing = z + s * 10.2
    box(-15.82, 22.41, wing, 2.52, 33.54, 3.86, 0x9c9491)
    for (let i = -12; i <= 12; i++) box(-14.533, 22.41, wing + i * 0.155, 0.056, 33.41, 0.038, 0x594f52)
    box(-15.8, 22.32, z + s * 12.14, 2.61, 33.41, 0.14, 0x92909a, 'steel')
    box(-14.47, 38.91, wing, 0.24, 0.39, 4.05, 0x851c27)
    for (let i = 0; i < 5; i++) {
      const u = z + s * (8.7 + i * 0.78)
      pole([-14.6, 39, u], [-13.93, 39.49, u], 0.036, steel)
      box(-13.93, 39.48, u, 0.19, 0.081, 0.23, steel)
    }
    // Prominent vertical banners on the two front chords.
    const p = z + s * 7.76
    box(-9.75, 10.01, p, 0.079, 6.49, 1.37, steel)
    panel(
      -9.7,
      10.01,
      p,
      1.31,
      6.39,
      face,
      'street',
      rect(s < 0 ? 195 : 375, 2244, 168, 824),
      [0.88, 0.87, 0.82]
    )
    for (const y of [6.72, 13.31]) {
      box(-9.76, y, p, 0.098, 0.087, 1.68, 0xd5b968, 'steel')
      pole([-9.76, y, p], [-10.11, y, p], 0.063, steel)
    }
    for (const d of [-0.52, 0.52]) box(-11.2, 2.6, p + d, 0.54, 1.18, 0.56, 0xffc635)
    for (let i = -2; i <= 2; i++) {
      const u = p + i * 0.295
      pole([-10.91, 2.13, u - 0.11], [-10.91, 2.66, u + 0.11], 0.054, 0x171419)
    }
    box(-11.21, 2.43, p, 0.551, 0.71, 1.73, 0xfaca50)
    box(-11.21, 3.28, p, 0.59, 1.03, 1.69, 0xccc0ad)
  }
  // A lipped service deck and the three long-throw lights aimed at Ebisu.
  for (const j of [-1, 0, 1]) {
    const u = z + 4.62 * j
    for (const k of [-0.22, 0.22]) {
      pole([-13.84, 19.59, u + k], [-8.1, 19.16, u + k], 0.062, steel)
      pole([-11.01, 18.59, u + k], [-8.1, 19.16, u + k], 0.047, steel)
    }
    box(-8.1, 19.21, u, 0.51, 0.26, 0.64, steel, 'steel')
    box(-8.1, 19.354, u, 0.413, 0.041, 0.546, [1.6, 1.43, 1.02], 'flat')
    street.glow(-8.18, 19.42, u, 3.04, 0xffe178)
  }
  box(-12.11, 19.65, z, 4.86, 0.173, 13.47, 0x887653, 'steel')
  box(-9.68, 19.71, z, 0.065, 0.31, 13.49, 0xd6b668, 'steel')
  for (let i = -7; i <= 7; i++) box(-11.98, 19.52, z + i * 0.94, 4.63, 0.11, 0.081, steel, 'steel')
  for (let j = -4; j <= 4; j++) {
    box(-13.88, 11.39, z + j * 1.58, 0.3, 3.92, 1.51, j % 3 === 1 ? 0xaa5e37 : 0x877759)
    box(-13.69, 12.98, z + j * 1.58, 0.29, 0.144, 1.46, [1.3, 1.19, 1.03], 'flat')
  }

  // Projecting black marquee, separate light boxes and a bowed metal apron.
  box(-12.27, 6.68, z, 4.57, 2.26, 14.31, 0x29252b, 'steel')
  panel(-9.975, 6.68, z, 14.28, 2.17, face, 'street', rect(3, 1795, 2042, 250), [1.27, 1.23, 1.06])
  const edge = (u, h) => [-10.16 + 0.64 * (1 - u * u), h, z + u * 7.155]
  const lip = (u) => 10.09 + 0.93 * u * u
  const glazing = b.app.material('guard')
  b.mats.guard = glazing
  glazing.transparent = true
  glazing.depthWrite = false
  for (let j = 0; j < 30; j++) {
    const a = j / 15 - 1,
      c = (j + 1) / 15 - 1
    const strip = (h, k, color, type) => {
      quad([edge(a, lip(a) + h), edge(c, lip(c) + h), edge(c, lip(c) + k), edge(a, lip(a) + k)], color, type)
    }
    const shade = 0.62 + 0.084 * Math.cos(a * 4) + 0.038 * Math.cos(j * 3.2)
    quad(
      [edge(a, 7.79), edge(c, 7.79), edge(c, lip(c)), edge(a, lip(a))],
      [shade * 0.87, shade * 0.95, shade * 1.13],
      'aluminum'
    )
    quad([edge(a, 7.79), edge(c, 7.79), [-10.22, 7.79, z + c * 7.155], [-10.22, 7.79, z + a * 7.155]], steel)
    strip(0, 0.104, 0x665954, 'steel')
    strip(0.104, 0.81, 0xcdd6db, 'guard')
    pole(edge(a, lip(a) + 0.81), edge(c, lip(c) + 0.81), 0.043, 0xb9afa5, 'steel')
    if (j % 2 === 0) pole(edge(a, 7.84), edge(a, lip(a)), 0.013, 0x715e57, 'steel')
    if (j % 3 === 0) pole(edge(a, lip(a)), edge(a, lip(a) + 0.81), 0.029, 0x9e938c, 'steel')
  }
  for (const s of [-1, 1]) box(-12.29, 9.56, z + s * 7.151, 4.32, 3.65, 0.048, 0x645d65, 'steel')
  box(-9.493, 8.18, z, 0.24, 0.964, 4.46, 0x19151c)
  panel(-9.36, 8.18, z, 4.41, 0.935, face, 'street', rect(3, 2051, 762, 170), [1.52, 1.41, 1.44])
  for (let j = -3; j <= 3; j++) street.glow(-9.81, 6.71, z + j * 1.13, 1.51, 0x8c6308)
  // Pools from the two loading gates and short light bars inside the return.
  for (const s of [-1, 1]) {
    for (const j of [0, 1, 2]) {
      box(-13.52, 11.35, z + s * (2.7 + j * 0.47), 0.071, 2.72, 0.094, [1.5, 1.24, 0.91], 'flat')
    }
    street.glow(-13.38, 11.47, z + s * 3.46, 3.11, 0xffefba)
    street.glow(-11.18, 16.35, z + s * 4.76, 2.31, 0xffeb86)
  }
  // Continuous orange fabric canopy and fluorescent soffit above both doors.
  for (let j = -9; j < 9; j++) {
    const u = z + j * 0.942,
      v = u + 0.942
    quad(
      [
        [-10.05, 5.69, u],
        [-10.05, 5.69, v],
        [-8.31, 4.917, v],
        [-8.31, 4.917, u],
      ],
      j % 2 ? 0xee6813 : 0xe75f0b,
      'flat'
    )
    box(-8.313, 4.798, u + 0.471, 0.066, 0.251, 0.942, 0xcb4214, 'flat')
    pole([-10.05, 5.67, u], [-8.3, 4.88, u], 0.026, 0x953114)
    box(-12.94, 5.281, u + 0.472, 0.14, 0.091, 0.896, [1.42, 1.29, 1.12], 'flat')
    if (j % 2 === 0) street.glow(-13.19, 5.11, u, 2.53, 0xffd097)
  }
  for (const u of [-6.34, -4.81, -2.63, 1.24, 3.27, 5.64]) {
    const d = z + u
    box(-13.94, 4.69, d, 0.071, 1.02, 0.68, yellow)
    panel(-13.89, 4.69, d, 0.668, 1.01, face, 'street', rect(1027, 2307, 250, 250), [1.22, 1.2, 1.19])
    for (const k of [-0.26, 0.26]) pole([-13.94, 5.19, d + k], [-13.94, 5.58, d + k], 0.013, steel)
  }
}
