import { label } from './signage.js'
import { rect } from './builder.js'

// River-facing sign boxes. Their sides and rear brackets remain visible
// when approaching the tower along either bank.
export function towerBlock({ box, panel, pole }, street) {
  const iron = 0x342933,
    clay = 0x846252,
    white = 0xe1d7ce
  function sign(x, y, z, w, h, uv, light = 1.08) {
    box(x - 0.164, y, z, 0.31, h + 0.112, w + 0.116, iron, 'steel')
    panel(x, y, z, w, h, Math.PI / 2, 'street', rect(...uv), [light, light * 0.97, light * 0.94])
    for (const s of [-1, 1]) {
      box(x - 0.66, y + s * h * 0.364, z, 1.17, 0.063, w * 0.753, iron, 'steel')
      box(x + 0.01, y + s * (h / 2 + 0.008), z, 0.037, 0.042, w + 0.094, clay, 'steel')
    }
  }
  function wall(z, w, top, color, x = 15) {
    const h = top - 5.65
    box(-x - 5.23, top - h / 2, z, 10.46, h, w, color)
    box(-x - 0.2, top + 0.09, z, 0.71, 0.19, w + 0.12, 0x948989, 'steel')
    for (const s of [-1, 1])
      box(-x + 0.053, top - h / 2, z + s * (w * 0.5 - 0.104), 0.126, h, 0.176, 0x8b7e7e, 'steel')
  }
  function conduit(x, z, top) {
    pole([x, 5.61, z], [x, top, z], 0.081, 0xb1a4a0, 'steel', 9)
    for (let y = 6; y < top; y += 2.28) box(x, y, z, 0.24, 0.071, 0.19, iron, 'steel')
  }
  // Ganko's low, ribbed parapet. Each brush character has its own lamp.
  wall(-67.47, 8.84, 16.37, white)
  for (let i = 0; i < 58; i++) box(-14.97, 11, -63.13 - 0.15 * i, 0.078, 10.61, 0.024, 0xafa6a1)
  for (let i = 0; i < 5; i++)
    sign(-13.87, 15.12 - 1.773 * i, -66.42, 1.631, 1.63, [771 + 256 * i, 2051, 250, 250])
  sign(-14.21, 15.24, -68.79, 1.94, 1.86, [771, 2307, 250, 250])
  sign(-14.22, 12.014, -68.79, 1.383, 4.23, [3, 2243, 180, 826])
  conduit(-14.76, -70.96, 16.5)
  for (let i = 0; i < 2; i++) {
    const z = -66.54 + i * 1.41
    box(-14.57, 6.39, z, 0.81, 1.15, 1.363, 0xb9b1a2, 'steel')
    pole([-14.161, 6.39, z + 0.148], [-14.109, 6.39, z + 0.148], 0.411, 0x231f28, 'solid', 22)
    for (let j = -4; j <= 4; j++)
      box(-14.104, 6.39 + j * 0.082, z + 0.148, 0.023, 0.031, 0.81 - 0.014 * j * j, 0x938d83, 'steel')
    box(-14.113, 6.43, z - 0.44, 0.05, 0.818, 0.29, 0x514749)
  }
  for (let j = 0; j < 2; j++) {
    const u = -69.85 - j * 0.697
    box(-14.89, 7.61, u, 0.28, 1.23, 0.615, 0x9f9993, 'steel')
    box(-14.742, 7.61, u, 0.046, 1.079, 0.464, iron, 'glass')
  }
  sign(-12.94, 9.14, -62.97, 1.59, 6.04, [555, 2243, 172, 824], 0.9)
  // Deep pink floodlit board, cream grille below it and exposed services.
  wall(-76.34, 8.74, 23.38, 0xd3c2bc)
  for (const z of [-72.37, -80.27]) conduit(-14.72, z, 23.58)
  for (const y of [6.48, 7.83, 9.18, 10.53, 11.88]) box(-14.76, y, -76.4, 0.41, 0.087, 7.78, iron, 'steel')
  for (let j = 0; j < 6; j++) box(-14.655, 9.03, -73.02 - j * 1.31, 0.22, 6.06, 0.071, iron, 'steel')
  sign(-13.96, 16.45, -76.32, 6.82, 9.38, [1283, 2307, 538, 762], 1.039)
  sign(-13.93, 9.52, -76.32, 6.75, 4.17, [771, 2563, 506, 506], 1.12)
  for (let i = -2; i <= 2; i++) {
    const u = -76.32 + 1.444 * i
    pole([-14.95, 21.44, u], [-13.11, 21.61, u], 0.046, iron)
    box(-13.11, 21.6, u, 0.47, 0.13, 0.64, iron, 'steel')
    box(-13.11, 21.52, u, 0.34, 0.058, 0.55, 0xfff8fb, 'flat')
    street.glow(-13.17, 21.44, u, 2.11, 0xffe4da)
  }
  for (const y of [12.65, 18.42]) street.glow(-13.87, y, -79.37, 4.15, 0xffedea)

  // Cantilevered cream balconies above the sign strip on the next parcel.
  wall(-85.15, 8.68, 31.21, 0x383441, 16.57)
  for (let j = 0; j < 8; j++) {
    const y = 6.35 + j * 3.434
    for (let k = -1; k <= 1; k++) {
      const u = -85.15 + k * 2.78
      panel(
        -16.52,
        y + 1.14,
        u,
        2.63,
        2.63,
        Math.PI / 2,
        'windows',
        rect(297, 309, 160, 78),
        [0.37, 0.43, 0.54]
      )
      box(-16.464, y + 1.24, u, 0.16, 2.86, 0.078, iron, 'steel')
    }
    box(-15.36, y, -85.15, 2.53, 0.22, 8.66, 0xbbafa1)
    box(-14.04, y + 0.48, -85.15, 0.219, 1.27, 8.67, 0xe3d8cd)
    for (let k = -8; k <= 8; k++)
      box(-14.12, y + 1.336, -85.15 + k * 0.526, 0.045, 0.475, 0.038, iron, 'steel')
    box(-14.12, y + 1.57, -85.15, 0.073, 0.061, 8.6, 0x66535a, 'steel')
  }
  for (const u of [-89.41, -80.89]) box(-15.3, 18.3, u, 2.61, 25.18, 0.194, 0xd5c9c7)
  sign(-13.72, 13.9, -85.18, 8.271, 3.49, [1827, 2691, 218, 378])
  // Taller banks of light on the walk back to the bridge.
  for (const [u, h, id] of [
    [-24.1, 14.32, 15],
    [-17.98, 12.31, 16],
    [-15.26, 9.76, 10],
  ]) {
    box(-13.06, 6 + h / 2, u, 0.52, h + 0.23, 2.17, iron, 'steel')
    panel(-12.78, 6 + h / 2, u, 2.06, h, Math.PI / 2, 'type', label(id), [1.46, 1.43, 1.47])
    for (const y of [6.28, 5.72 + h]) box(-14.6, y, u, 3.12, 0.119, 0.148, iron, 'steel')
    for (let j = 0; j < 4; j++)
      street.glow(-12.69, 6.42 + (j * h) / 4, u, 3.24, id === 16 ? 0x597acc : 0x9996a9)
  }
  // Projecting pharmacy blade on the camera side of the canal.
  for (const s of [-1, 1]) {
    panel(
      13.04,
      10.36,
      -59.03 + s * 0.187,
      1.69,
      2.84,
      s > 0 ? 0 : Math.PI,
      'street',
      rect(1827, 2307, 218, 378),
      [1.23, 1.13, 1.12]
    )
    box(14.02, 10.36 + s * 1.24, -59.03, 3.2, 0.086, 0.117, 0x969091, 'steel')
  }
  box(13.04, 10.36, -59.03, 1.79, 2.93, 0.37, 0x817671, 'steel')
  street.glow(12.5, 9.11, -59.26, 1.87, 0xff7460)
}
