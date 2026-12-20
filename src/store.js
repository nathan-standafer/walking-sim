import * as T from 'three'
import { rect } from './builder.js'
import { doorZ, shelves, counter, floor, front } from './shop-layout.js'
import { finishes } from './store-light.js'
import { stock } from './stock.js'

const { PI } = Math
const white = 0xfffdf8,
  black = 0x222734,
  metal = 0x778393,
  green = 0x008572,
  orange = 0xffb125
export function buildStore(b) {
  finishes(b)
  const { box, panel, pole } = b
  const fit = (x, y, z, w, h, d, c = white, m = 'store') => box(x, y, z, w, h, d, c, m)
  const sign = (x, y, z, w, h, a, uv, k = 1) => panel(x, y, z, w, h, a, 'retail', uv, [k, k, k])
  const art = (x, y, z, w, h, a, id) =>
    panel(x, y, z, w, h, a, 'posters', rect(3 + (id % 2) * 543, 3 + Math.floor(id / 2) * 724, 536, 716))
  const light = (x, y, z, w, h, d, v = [1.48, 1.54, 1.57]) => fit(x, y, z, w, h, d, v, 'flat')
  const pane = (x, y, z, w, h, a = -PI / 2, material = 'pane') => {
    const u = w * 0.5 * Math.cos(a),
      v = -w * 0.5 * Math.sin(a)
    b.quad(
      [
        [x - u, y + h * 0.5, z - v],
        [x + u, y + h * 0.5, z + v],
        [x + u, y - h * 0.5, z + v],
        [x - u, y - h * 0.5, z - v],
      ],
      white,
      material
    )
  }
  const aisle = (i) => rect((i % 2) * 1024 + 3, 206 + Math.floor(i / 2) * 216, 1016, 201)
  const hang = (x, z, i, w = 1.22) => {
    for (const dz of [-0.37, 0.37]) pole([x, 4.71, z + dz * w], [x, 5.43, z + dz * w], 0.007, black, 'store')
    fit(x, 4.57, z, 0.055, w * 0.206, w + 0.018, black)
    for (const s of [-1, 1]) sign(x + s * 0.031, 4.57, z, w, w * 0.2, (s * PI) / 2, aisle(i), 1.04)
  }
  // Full-depth shop shell. Flush thresholds keep the two walking surfaces continuous.
  fit(19.86, 1.935, 30.5, 9.9, 0.145, 10.96, black)
  b.quad(
    [
      [24.8, floor, 25.02],
      [24.8, floor, 35.98],
      [14.94, floor, 35.98],
      [14.94, floor, 25.02],
    ],
    0xe2dfd6,
    'tile'
  )
  fit(19.89, 5.52, 30.5, 9.92, 0.2, 10.96, 0xe8e5e0, 'panelling')
  fit(24.74, 3.73, 30.5, 0.16, 3.4, 10.94)
  for (const s of [-1, 1]) {
    fit(19.9, 3.73, 30.5 + s * 5.425, 9.9, 3.4, 0.14, 0xfff6e5)
    fit(19.9, 4.84, 30.5 + s * 5.33, 9.67, 0.65, 0.07, 0xdfae79, 'wood')
    fit(19.9, 4.47, 30.5 + s * 5.3, 9.64, 0.078, 0.17, black)
    light(19.9, 4.422, 30.5 + s * 5.27, 9.52, 0.02, 0.08, [1.44, 1.21, 0.82])
    for (let i = 0; i < 4; i++) {
      const x = 16.54 + 2.09 * i,
        z = 30.5 + s * 5.25
      if ((s === 1 && i === 0) || (s === -1 && i === 3)) continue
      fit(x, 4.81, z, 1.64, 0.373, 0.061, black)
      sign(
        x,
        4.81,
        z - 0.032 * s,
        1.62,
        0.34,
        s === -1 ? 0 : PI,
        aisle((s === 1 ? [0, 1, 0, 5] : [4, 3, 0, 0])[i])
      )
    }
  }
  for (let row = -2; row <= 2; row++) {
    let z = doorZ + row * 2.44
    for (let i = 0; i < 4; i++) {
      let x = 16.51 + i * 2.16
      fit(x, 5.36, z, 2.14, 0.111, 0.255, metal)
      fit(x, 5.3, z, 2.112, 0.028, 0.225, 0xe9e6db)
      for (const s of [-1, 1]) light(x, 5.278, z + 0.056 * s, 2.05, 0.026, 0.086)
    }
  }
  for (const x of [17.34, 21.66])
    for (const z of [29.28, 31.72]) {
      fit(x, 5.39, z, 0.76, 0.074, 0.76, 0xbfc0c0)
      fit(x, 5.35, z, 0.68, 0.024, 0.68, 0x535660)
      fit(x, 5.32, z, 0.54, 0.053, 0.54, 0xeae8de)
      for (let i = -3; i <= 3; i++) fit(x + 0.064 * i, 5.287, z, 0.026, 0.018, 0.42, 0x797b7f)
    }
  // Fixed windows, transom, and the two independently movable glazed leaves.
  fit(14.84, 5.19, doorZ, 0.66, 0.99, 10.94, 0x2a3343)
  sign(14.504, 5.185, doorZ, 10.85, 0.963, -PI / 2, rect(1, 3, 2046, 186), 1.21)
  fit(15.11, 5.02, doorZ, 0.19, 0.89, 10.72, 0xe1b689, 'wood')
  sign(15.215, 4.951, doorZ, 2.06, 0.66, PI / 2, rect(2, 1342, 955, 315))
  fit(14.98, 4.602, doorZ, 0.225, 0.195, 10.8, black)
  light(14.62, 4.675, doorZ, 0.069, 0.026, 10.58, [1.18, 1.32, 1.36])
  fit(14.868, 4.486, doorZ, 0.17, 0.141, 2.35, 0x363743)
  fit(14.757, 4.486, doorZ, 0.067, 0.062, 0.252, black)
  fit(14.719, 4.486, doorZ, 0.014, 0.018, 0.024, 0x67ffc2, 'flat')
  fit(14.935, 2.027, doorZ, 0.295, 0.026, 2.37, metal)
  for (let i = -2; i <= 2; i++) fit(14.933 + 0.059 * i, 2.041, doorZ, 0.018, 0.004, 2.25, black)
  fit(15.855, 2.032, doorZ, 1.36, 0.012, 2.24, 0x28373b)
  for (let k = 0; k < 62; k++) fit(15.201 + 0.021 * k, 2.039, doorZ, 0.006, 0.002, 2.202, 0x454c50)
  for (const s of [-1, 1]) {
    let z = doorZ + 3.25 * s
    fit(15, 2.165, z, 0.17, 0.27, 4.32, 0x202733)
    pane(15, 3.4, z, 4.34, 2.202)
    for (const d of [1.08, 2.2, 3.825, 5.39]) {
      fit(15, 3.29, doorZ + d * s, 0.146, 2.53, 0.081, black)
      fit(14.92, 3.29, doorZ + d * s, 0.021, 2.53, 0.016, metal)
    }
    const leaf = doorZ + 0.535 * s,
      m = 'slider' + s
    pane(14.87, 3.243, leaf, 1.07, 2.31, -PI / 2, 'glazing' + s)
    for (const k of [-1, 1]) {
      fit(14.87, 3.24, leaf + 0.514 * k, 0.066, 2.36, 0.044, metal, m)
      fit(14.831, 3.24, leaf + 0.51 * k, 0.019, 2.352, 0.014, black, m)
      fit(14.87, 3.24 + 1.144 * k, leaf, 0.08, 0.092, 1.076, black, m)
    }
    for (const [y, h, c] of [
      [2.912, 0.066, green],
      [2.968, 0.025, orange],
      [2.997, 0.014, black],
    ]) {
      fit(14.87, y, leaf, 0.024, h, 1.03, c, m)
      fit(14.998, y, z, 0.021, h, 4.27, c)
    }
    for (let i = 0; i < 8; i++) fit(14.87, 3.381, leaf + (i - 3.5) * 0.131, 0.018, 0.024, 0.079, white, m)
    for (const k of [0, 1]) {
      const pz = doorZ + s * (k ? 4.61 : 3.0)
      fit(14.983, 3.67, pz, 0.014, 1.053, 0.788, white)
      art(14.967, 3.67, pz, 0.777, 1.035, -PI / 2, s + 1 + k)
      art(15.027, 3.67, pz, 0.777, 1.035, PI / 2, 3 - (s + 1) - k)
    }
    sign(14.977, 4.25, doorZ + s * 1.65, 0.79, 0.29, -PI / 2, rect(1043, 1674, 999, 355))
    sign(15.018, 4.25, doorZ + s * 1.65, 0.79, 0.29, PI / 2, rect(1043, 1674, 999, 355))
  }
  sign(14.776, 4.621, doorZ, 0.547, 0.19, -PI / 2, rect(4, 1674, 1015, 355))
  // Drinks wall, adjustable gondolas and price rails.
  stock(b, fit, light, sign, pane, art, aisle)
  hang(18.49, shelves[0][1], 0)
  hang(18.49, shelves[1][1], 1)
  hang(17.351, 27.46, 3, 1.26)
  // Checkout, with a customer display, scanner, payment keypad and heated display case.
  const [cx, cz, w, d] = counter
  fit(cx, 2.48, cz, w - 0.14, 0.91, d - 0.1, 0xd6a775, 'wood')
  fit(cx, 2.121, cz, w - 0.095, 0.17, d - 0.07, black)
  fit(cx, 2.98, cz, w, 0.092, d, 0xe3e1d4)
  fit(cx, 2.915, cz + 0.39, w - 0.04, 0.055, 0.035, green)
  fit(cx, 2.71, cz + 0.39, w - 0.04, 0.294, 0.036, green)
  sign(cx, 2.71, cz + 0.415, 1.29, 0.298, 0, aisle(3), 1.17)
  fit(17.93, 3.073, 27.12, 0.488, 0.105, 0.463, black)
  fit(17.93, 3.221, 27.017, 0.122, 0.32, 0.082, black)
  fit(17.93, 3.332, 27.12, 0.482, 0.307, 0.083, 0x232733)
  sign(17.93, 3.332, 27.163, 0.434, 0.261, 0, rect(983, 1344, 512, 312))
  fit(17.64, 3.06, 27.405, 0.126, 0.065, 0.21, black)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      fit(
        17.6 + j * 0.04,
        3.099,
        27.385 + i * 0.028,
        0.034,
        0.012,
        0.023,
        i === 3 ? [0xc72420, orange, green][j] : metal
      )
  fit(17.36, 3.039, 27.058, 0.29, 0.036, 0.27, black)
  fit(17.36, 3.06, 27.058, 0.24, 0.012, 0.204, 0x4f1824)
  fit(17.36, 3.068, 27.058, 0.185, 0.006, 0.012, 0xff1533, 'flat')
  const tx = 16.12,
    tz = 27.27
  fit(tx, 3.076, tz, 1.04, 0.107, 0.516, black)
  fit(tx, 3.66, tz, 1.04, 0.102, 0.516, black)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) fit(tx + i * 0.49, 3.38, tz + j * 0.228, 0.035, 0.53, 0.038, metal)
  pane(tx, 3.373, tz + 0.239, 0.97, 0.486, 0)
  for (const i of [-1, 1]) pane(tx + i * 0.5, 3.373, tz, 0.454, 0.48)
  for (let i = 0; i < 3; i++) {
    let y = 3.137 + i * 0.16
    fit(tx, y, tz, 0.976, 0.02, 0.454, 0xbb7d42)
    light(tx, y + 0.132, tz + 0.188, 0.945, 0.016, 0.027, [1.63, 1.06, 0.41])
    for (let j = -1; j <= 1; j++) {
      const x = tx + j * 0.31
      fit(x, y + 0.011, tz, 0.289, 0.014, 0.416, metal)
      for (const s of [-1, 1]) {
        fit(x + s * 0.142, y + 0.019, tz, 0.005, 0.03, 0.416, white)
        fit(x, y + 0.019, tz + s * 0.207, 0.289, 0.03, 0.005, white)
      }
      for (let k = 0; k < 8; k++) {
        const px = x + ((k % 3) - 1) * 0.086,
          pz = tz - 0.133 + Math.floor(k / 3) * 0.135
        chicken(b, px, y + 0.058, pz, i)
      }
    }
  }
  sign(tx, 3.73, tz + 0.263, 0.51, 0.309, 0, rect(1524, 1344, 519, 312))
  // Coffee service behind the till.
  fit(17.04, 2.49, 25.424, 3.68, 0.924, 0.547, 0x8e8077)
  for (const x of [15.83, 16.54, 18.31]) {
    fit(x, 3.414, 25.468, 0.553, 0.934, 0.472, black)
    fit(x, 3.343, 25.679, 0.388, 0.54, 0.134, metal)
    fit(x, 3.322, 25.761, 0.341, 0.412, 0.057, black)
    light(x, 3.48, 25.798, 0.302, 0.042, 0.023)
    fit(x, 3.062, 25.765, 0.477, 0.045, 0.268, metal)
    fit(x, 3.389, 25.808, 0.095, 0.108, 0.076, black)
    for (const dx of [-0.029, 0.029])
      pole([x + dx, 3.35, 25.82], [x + dx, 3.299, 25.82], 0.011, metal, 'store')
    for (let i = -5; i <= 5; i++) fit(x + i * 0.035, 3.089, 25.786, 0.014, 0.01, 0.181, black)
    for (let i = 0; i < 3; i++)
      fit(x + 0.185, 3.452 - i * 0.05, 25.765, 0.034, 0.027, 0.02, [green, orange, black][i], 'flat')
    sign(x, 3.76, 25.71, 0.401, 0.079, 0, aisle(4))
  }
  for (const x of [16.16, 17.08, 17.99]) {
    fit(x, 2.495, 25.718, 0.908, 0.857, 0.045, 0xb29a81, 'wood')
    fit(x, 2.796, 25.749, 0.207, 0.026, 0.052, metal)
  }
  // Fresh cup stacks and lids beside the coffee machines.
  for (let k = 0; k < 3; k++) {
    const x = 16.95 + 0.145 * k
    for (let i = 0; i < 9 - k; i++) {
      const y = 2.957 + i * 0.022
      pole([x, y, 25.623], [x, y + 0.11, 25.623], 0.053, 0xfcead3, 'store', 12)
      pole([x, y + 0.106, 25.623], [x, y + 0.114, 25.623], 0.056, white, 'store', 12)
    }
  }
  fit(17.425, 3.967, 25.17, 1.019, 0.57, 0.04, black)
  sign(17.425, 3.967, 25.196, 0.99, 0.54, 0, rect(1043, 1674, 999, 355), 0.96)
  basketStack(fit, 15.6, 32.52)
  // Resolve the static batches once after the builder has flushed.
  let doors, packages
  return (camera) => {
    doors ??= [-1, 1].flatMap((s) =>
      ['slider', 'glazing'].map((name) => [s, b.app.scene.getObjectByName(name + s)])
    )
    packages ??= b.app.scene.getObjectByName('products')
    const { x, z } = camera.position
    const range = Math.hypot(x - front, Math.max(0, Math.abs(z - doorZ) - 0.91))
    const opening = 1 - T.MathUtils.smoothstep(range, 0.75, 2.51)
    for (const [s, mesh] of doors) mesh.position.z = s * opening * 1.057
    packages.visible = Math.hypot(x - front, z - doorZ) < 31
  }
}

// Irregular crumb surface on the hot food counter, built once in the store batch.
const crumb = new T.IcosahedronGeometry(1, 1).attributes.position
let grains = 449
const rand = () => (grains = (Math.imul(1664525, grains) + 1013904223) >>> 0) / 4294967296
function chicken(b, x, y, z, row) {
  const a = rand() * Math.PI
  const sx = 0.036 + rand() * 0.009,
    sy = 0.032 + rand() * 0.009
  const points = Array.from({ length: crumb.count }, (_, i) => {
    const v = new T.Vector3().fromBufferAttribute(crumb, i)
    const r = 0.99 + 0.12 * Math.sin(v.x * 47 + v.y * 17 + v.z * 19 + a)
    return v
      .multiplyScalar(r)
      .multiply(new T.Vector3(sx, sy, 0.051))
      .applyAxisAngle(new T.Vector3(0, 1, 0), a)
      .add(new T.Vector3(x, y, z))
      .toArray()
  })
  for (let i = 0; i < points.length; i += 3) {
    const tone = 0.81 + rand() * 0.37
    b.quad(
      [points[i], points[i + 1], points[i + 2], points[i + 2]],
      [1.24 * tone, (row === 1 ? 0.47 : 0.627) * tone, 0.154 * tone],
      'store'
    )
  }
}
function basketStack(fit, x, z) {
  fit(x, 2.108, z, 0.36, 0.164, 0.55, black)
  for (let n = 0; n < 12; n++) {
    const y = 2.31 + n * 0.044
    if (n === 0) fit(x, y - 0.11, z, 0.321, 0.016, 0.503, green)
    for (const s of [-1, 1]) {
      fit(x + s * 0.177, y + 0.103, z, 0.024, 0.032, 0.55, green)
      fit(x, y + 0.103, z + s * 0.268, 0.374, 0.032, 0.023, green)
      fit(x + s * 0.177, y + 0.125, z, 0.016, 0.012, 0.522, black)
      fit(x, y + 0.125, z + s * 0.268, 0.36, 0.012, 0.021, black)
      if (n === 0 || n === 11) {
        for (let k = -6; k <= 6; k++) fit(x + s * 0.168, y, z + 0.039 * k, 0.009, 0.214, 0.019, green)
        for (let k = -4; k <= 4; k++) fit(x + 0.039 * k, y, z + s * 0.253, 0.019, 0.214, 0.009, green)
      }
    }
  }
}
