import { serviceWalk } from './architecture.js'
import { rect } from './builder.js'

// Wrap one display around the canal elevation and both returns. Split the
// artwork on the corner bisectors so a whole can reads from either street.
function canopy(b) {
  const { box, quad, pole } = b
  const front = 13.27,
    r = 0.73,
    half = 6.03,
    back = front + half * 2
  function point(f, t, y) {
    const a = (t * Math.PI) / 2
    return [front + r * (1 - Math.cos(a)), y, 12 + f * (half - r + r * Math.sin(a))]
  }
  function strip(a, c, u, v) {
    const bottom = 15,
      top = 27.66
    const at = (p, y) => [p[0], y, p[2]]
    quad(
      [at(a, top), at(c, top), at(c, bottom), at(a, bottom)],
      [1.08, 1.025, 0.99],
      'lager',
      rect(u, 0, v - u, 1)
    )
    for (const h of [bottom - 0.064, top + 0.064]) {
      pole(at(a, h), at(c, h), 0.089, 0x655564, 'steel', 8)
      pole(at(a, h + 0.11), at(c, h + 0.11), 0.026, 0xffefcc, 'flat', 6)
    }
  }
  const margin = (r * Math.PI) / 4 / (half * 2 - 2 * r + (Math.PI * r) / 2)
  strip(point(-1, 0, 0), point(1, 0, 0), margin, 1 - margin)
  for (const f of [-1, 1]) {
    const offset = f === 1 ? 1 : 0
    for (let i = 0; i < 16; i++) {
      const start = i < 8 ? offset - f * margin : 1 - offset
      const u = start + (f * margin * (i % 8)) / 8
      strip(point(f, i / 16, 0), point(f, (i + 1) / 16, 0), u, u + (f * margin) / 8)
    }
    strip(point(f, 1, 0), [back, 0, 12 + f * half], 1 - offset + f * margin, offset)
    box(back, 21.34, 12 + f * half, 0.14, 12.88, 0.14, 0x4e4557, 'steel')
    for (let i = 0; i < 9; i++) {
      const x = front + 1.05 + i * 1.32,
        z = 12 + f * half
      pole([x, 27.64, z - f * 0.22], [x, 28.02, z + f * 0.75], 0.034, 0x524e51)
      box(x, 28.02, z + 0.76 * f, 0.328, 0.096, 0.2, 0x4e4859)
      box(x, 27.968, z + 0.74 * f, 0.299, 0.026, 0.16, [1.46, 1.34, 1.21], 'flat')
    }
  }
  box(back, 21.33, 12, 0.21, 12.67, 12, 0x342d39)
  box(front + half, 27.63, 12, 11.98, 0.15, 11.94, 0x363342)
  serviceWalk(b, 1, front, 12, 15, 10.76)
}

export function restaurant(b, people) {
  const { box, model, panel, pole } = b
  canopy(b)
  const glazing = b.app.material('restaurantGlass')
  glazing.transparent = true
  glazing.depthWrite = false
  b.mats.restaurantGlass = glazing
  const bronze = 0x553934,
    beam = 0x2b2229
  const guests = ['grandpa', 'hood', 'bomber', 'jacket', 'worker', 'shoulderbag', 'street', 'student']
  // Floor slabs, wood soffits, shoji screens, curtains and hanging lights.
  for (let floor = 0; floor < 3; floor++) {
    const y = 5.72 + 3.08 * floor
    const lamp = floor === 1 ? [1.24, 0.801, 0.39] : [1.35, 0.986, 0.578]
    box(19.37, y - 0.066, 12, 12.08, 0.243, 12, bronze)
    box(19.37, y + 2.937, 12, 11.92, 0.094, 11.93, [0.81, 0.548, 0.311], 'tatami')
    box(22, y + 1.57, 12, 6.8, 3.1, 5.31, [1.13, 0.808, 0.445], 'tatami')
    for (let i = 0; i < 16; i++) box(18.56, y + 1.54, 9.47 + i * 0.338, 0.081, 2.96, 0.042, bronze)
    for (let j = 0; j < 7; j++) box(18.55, y + 0.396 * j + 0.228, 12, 0.082, 0.048, 5.36, bronze)
    for (const f of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const x = 19.02 + j * 1.08
        box(x, y + 1.52, 12 + f * 2.694, 0.071, 2.97, 0.14, bronze)
        panel(
          x + 0.49,
          y + 1.578,
          12 + f * 2.704,
          0.737,
          0.811,
          f === 1 ? 0 : Math.PI,
          'dishes',
          rect(4 + (j % 2) * 627, 4 + ((floor + j) % 3) * 418, 619, 409),
          [0.69, 0.49, 0.32]
        )
      }
      box(25.3, y + 1.58, 12 + f * 4.21, 0.22, 3.15, 3.5, 0x4b302a)
    }
    for (let j = 0; j < 6; j++) {
      const z = 7.14 + 1.95 * j
      box(19.45, y + 2.83, z, 11.6, 0.13, 0.144, bronze)
      box(17.23, y + 2.73, z, 0.92, 0.083, 0.35, lamp, 'flat')
      if (j === 0 || j === 5) continue
      pole([15.16, y + 2.84, z], [15.16, y + 2.31, z], 0.015, beam)
      model('Lantern', 15.16, y + 2.27, z, 0.88)
    }
    // The back bar is visible from the stairs and through the side windows.
    for (const f of [-1, 1]) {
      const z = 12 + f * 3.21
      box(23.46, y + 1.51, z, 3.68, 2.97, 0.12, 0x4b2822)
      for (let row = 0; row < 4; row++) {
        const h = y + 0.72 + 0.49 * row
        box(23.46, h, z + 0.15 * f, 3.62, 0.071, 0.33, bronze)
        box(23.46, h - 0.04, z + 0.23 * f, 3.54, 0.028, 0.09, lamp, 'flat')
        for (let i = 0; i < 13; i++) {
          const x = 21.88 + i * 0.245
          const H = 0.19 + 0.08 * Math.sin(i * 2.1 + row * 2)
          const glass = [0x562f23, 0x22472c, 0xb48b5a][(i + row) % 3]
          box(x, h + H * 0.5 + 0.03, z + 0.16 * f, 0.12, H, 0.11, glass, 'steel')
          box(x, h + H + 0.081, z + 0.16 * f, 0.057, 0.114, 0.057, glass)
          box(x, h + 0.128, z + 0.22 * f, 0.084, 0.104, 0.011, 0xefd69b)
        }
      }
    }
    // Single panes let the diners and lanterns shift
    // against the back wall as you cross the bridge or go down the stairs.
    for (const f of [-1, 0, 1]) {
      const frame = (u, v, d, w, h, depth, color, material) =>
        f === 0
          ? box(13.58 + d, y + v, 12 + u, depth, h, w, color, material)
          : box(19.46 + u, y + v, 12 + f * (5.87 - d), w, h, depth, color, material)
      const point = (u, v) => (f === 0 ? [13.596, y + v, 12 + u] : [19.46 + u, y + v, 12 + f * 5.854])
      b.quad(
        [point(-5.82, 2.65), point(5.82, 2.65), point(5.82, 0.6), point(-5.82, 0.6)],
        0xffffff,
        'restaurantGlass'
      )
      frame(0, 0.319, 0.085, 11.84, 0.637, 0.24, 0x9f6542, 'tatami')
      frame(0, 2.824, 0.095, 11.84, 0.377, 0.29, 0x724930, 'tatami')
      for (const v of [0.124, 0.583, 2.617, 2.942]) frame(0, v, -0.067, 11.92, 0.099, 0.19, beam, 'steel')
      for (const v of [0.48, 0.698, 2.454]) frame(0, v, -0.116, 11.94, 0.045, 0.036, 0x937263, 'steel')
      for (let j = 0; j <= 8; j++) {
        const u = (j - 4) * 1.469
        frame(u, 1.54, -0.025, j % 2 ? 0.067 : 0.173, 3.04, 0.174, beam)
        frame(u, 1.54, -0.125, 0.046, 3.01, 0.042, bronze, 'steel')
        if (j === 8) continue
        const lines = 3 + ((j * 7 + f + 4 * floor + 4) % 6) + (floor === 1 && j < 3 ? 11 : 0)
        for (let k = 0; k < lines; k++)
          frame(u + 0.735, 2.548 - k * 0.041, 0.078, 1.384, 0.036, 0.047, 0xb68257)
        frame(u + 0.732, 2.616, -0.004, 1.37, 0.036, 0.05, [1.33, 0.765, 0.295], 'flat')
        if (j % 2) continue
        frame(u + 1.469, 2.547, 1.281, 0.69, 0.105, 0.574, lamp, 'flat')
        frame(u + 1.469, 2.633, 1.281, 0.76, 0.078, 0.645, bronze)
      }
    }
    // Four pairs per storey. Reuse the same seated rig and gestures as
    // the smaller restaurants, with world-space coordinates for each chair.
    for (let j = 0; j < 4; j++) {
      const side = j < 2 ? 0 : j === 2 ? -1 : 1
      const x = side ? 17.02 + floor * 0.59 : 14.734
      const z = side ? 12 + side * 4.78 : 12 + (j ? 0.99 : -1) * (1.31 + floor * 0.36)
      box(x, y + 0.841, z, 0.929, 0.088, 0.884, 0x9b603f)
      box(x, y + 0.449, z, 0.16, 0.78, 0.16, beam)
      for (const k of [-1, 1]) {
        const X = x + (side ? 0.769 * k : 0),
          Z = z + (side ? 0 : 0.769 * k)
        box(X, y + 0.391, Z, 0.527, 0.484, 0.492, bronze)
        box(X, y + 0.62, Z, 0.61, 0.092, 0.559, 0xa03521)
        box(
          X + (side ? 0.28 * k : 0),
          y + 0.773,
          Z + (side ? 0 : 0.28 * k),
          side ? 0.078 : 0.614,
          0.757,
          side ? 0.624 : 0.076,
          bronze
        )
        box(x + 0.227 * k, y + 0.968, z + 0.134 * k, 0.091, 0.168, 0.081, 0xe9c99c)
        pole(
          [x + 0.068 * k, y + 0.871, z + 0.31 * k],
          [x + 0.068 * k, y + 0.925, z + 0.31 * k],
          0.109,
          0xf1e3c3,
          'solid',
          10
        )
        pole(
          [x + 0.34 * k, y + 0.864, z - 0.22 * k],
          [x + 0.34 * k, y + 1.095, z - 0.22 * k],
          0.046,
          0x603523,
          'steel'
        )
        pole(
          [x + 0.34 * k, y + 1.095, z - 0.22 * k],
          [x + 0.34 * k, y + 1.18, z - 0.22 * k],
          0.024,
          0x623521,
          'steel'
        )
        people.push({
          x: X,
          y: y + 0.056,
          z: Z,
          name: guests[(floor * 3 + j * 2 + (k > 0 ? 1 : 0)) % guests.length],
          action: 'dine',
          seat: 0.63,
          room: 'corner-' + floor,
          yaw: side ? (-k * Math.PI) / 2 : k === 1 ? Math.PI : 0,
        })
      }
    }
  }
}
