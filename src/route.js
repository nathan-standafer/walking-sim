import { bridgeFloor, rampHeight, stairHeight } from './bridge-layout.js'
import { martFloor, occupied } from './shop-layout.js'
// Coordinates shared by the architecture, collision checks and camera.
// The deck and the low path overlap, so height also identifies the current floor.
export const arcadeWidth = 4.116
export const arcadeLimit = 49.6
export const access = [-100, -72, -31, -15, 15, 42, 63, 75]
// [centre along canal, half length of flat edge, additional deck width].
export const landings = {
  1: [
    [-94, 4, 0.78],
    [-68, 4, 1.19],
    [-38, 6, 0.81],
    [-18, 4, 1.33],
    [20, 4, 1.11],
    [44, 6, 0.87],
    [68, 4, 1.16],
  ],
  '-1': [
    [-98, 4, 0.82],
    [-74, 4, 0.95],
    [-52, 8, 1.23],
    [-26, 4, 0.8],
    [16, 4, 1.18],
    [38, 6, 1.06],
    [64, 4, 0.91],
  ],
}
export function quay(side, z) {
  for (const [center, half, depth] of landings[side]) {
    const d = Math.abs(z - center) - half
    if (d < 2) return 7.5 - depth * (1 - Math.max(0, d) / 2)
  }
  return 7.5
}
export const planters = [-91, -75, -35, -19, 18, 25, 35, 56, 69]
export const shopViews = [
  { name: 'Takoyaki stand', x: 11.41, z: 39.2, h: 2.01, yaw: 1.967, pitch: -0.054 },
  { name: 'Sushi counter', x: 11.31, z: 22.95, h: 2.01, yaw: 1.276, pitch: -0.023 },
  { name: 'Ramen bar', x: 10.98, z: 49.03, h: 2.01, yaw: 1.72, pitch: -0.042 },
  { name: 'Teppanyaki', x: -11.38, z: 60.37, h: 2.01, yaw: -1.24, pitch: -0.048 },
  { name: 'Izakaya', x: -11.29, z: 64.85, h: 2.01, yaw: -2.146, pitch: -0.013 },
  { name: 'Dining arcade', x: -11.79, z: 76.02, h: 2.01, yaw: -1.67, pitch: -0.024 },
  { name: 'Bistro', x: -11.39, z: -24.42, h: 2.01, yaw: -1.948, pitch: -0.051 },
  { name: 'Mini mart', x: -11.95, z: -29.74, h: 2.01, yaw: -1.18, pitch: -0.057 },
  { name: 'Souvenirs', x: -13.17, z: -51.38, h: 2.01, yaw: -1.797, pitch: -0.11 },
]
export const views = [
  { name: 'Glico lights', x: -7.47, z: 51, h: 1.35, yaw: 0.465, pitch: 0.268 },
  { name: 'Ebisubashi', x: 0, z: -8.53, h: 5.71, yaw: 0, pitch: -0.106 },
  { name: 'Lantern walk', x: -8.63, z: -22, h: 1.35, yaw: -0.33, pitch: 0.1 },
  { name: 'Ebisu Tower', x: 8.33, z: -67, h: 1.35, yaw: -2.18, pitch: 0.48 },
  { name: 'Riverside shops', x: 11.89, z: 21, h: 2.01, yaw: 2.88, pitch: 0.075 },
  { name: 'Tonbori Mart', x: 11.07, z: 30.5, h: 2.01, yaw: Math.PI / 2, pitch: 0.045 },
  { name: 'Inside the shop', x: 15.92, z: 31.72, h: 2.025, yaw: 0.68, pitch: -0.177 },
  { name: 'Drinks aisle', x: 22.55, z: 31.41, h: 2.025, yaw: 2.936, pitch: -0.225 },
  { name: 'By the railing', x: 10.81, z: 34.24, h: 2.01, yaw: 0.028, pitch: -0.155 },
  ...shopViews,
  { name: 'Bridge crossing', x: -8, z: 0, h: 5.71, yaw: 1.57, pitch: -0.145 },
  { name: 'Evening stroll', x: 11.86, z: 37.3, h: 2.01, yaw: 2.84, pitch: -0.135 },
  { name: 'River cruise', x: 7.92, z: 20.5, h: 1.35, yaw: -1.73, pitch: -0.26 },
  { name: 'Shinsaibashi-suji', x: -10.35, z: 0.14, h: 5.71, yaw: -1.56, pitch: 0.105 },
  { name: 'Ebisubashi-suji', x: 11.25, z: -0.32, h: 5.71, yaw: 1.546, pitch: 0.084 },
  { name: 'Canal façades', x: -8.41, z: -59, h: 1.35, yaw: 1.27, pitch: 0.31 },
  { name: 'Bridge railing', x: 0, z: -8.06, h: 5.71, yaw: 1.16, pitch: -0.56 },
  { name: 'Follow a gondola', x: -7.22, z: -52.21, h: 1.35, yaw: -1.57, pitch: 0.943, follow: true },
  { name: 'Tower panorama', x: 8.51, z: -94.9, h: 1.35, yaw: -2.66, pitch: 0.542 },
  { name: 'Tower riverwalk', x: 7.49, z: -71.23, h: 1.35, yaw: -2.432, pitch: 0.59, fov: 92 },
  { name: 'Curved river overlook', x: -0.75, z: 10.48, h: rampHeight(-0.75), yaw: 2.18, pitch: 0.335 },
  { name: 'Billboard corner', x: -5.5, z: 3.51, h: 5.71, yaw: 2.17, pitch: 0.46 },
  { name: 'Lantern terraces', x: -7.5, z: -30.4, h: 1.35, yaw: 1.523, pitch: 0.286 },
  { name: 'Tower neighbours', x: 8.2, z: -24.8, h: 1.35, yaw: -1.59, pitch: 0.295 },
  { name: 'Blue bridge', x: -8.1, z: 68.5, h: 1.35, yaw: 2.061, pitch: 0.409, fov: 57 },
  { name: 'Spiral stair', x: -8.21, z: -83, h: 1.35, yaw: 2.068, pitch: 0.317, fov: 50 },
  { name: 'Sailboat corner', x: 7.6, z: 19.31, h: 1.35, yaw: -1.529, pitch: 0.442, fov: 59 },
  { name: 'Tea house', x: 8.1, z: 36.7, h: 1.35, yaw: -1.917, pitch: 0.399, fov: 55 },
  { name: 'Glass lift', x: 8.1, z: 68.5, h: 1.35, yaw: -1.258, pitch: 0.476, fov: 55 },
  { name: 'Striped awnings', x: -8.15, z: 51.31, h: 1.35, yaw: 1.98, pitch: 0.408, fov: 48 },
  { name: 'Whisky bar', x: -8.05, z: -44.68, h: 1.35, yaw: 1.353, pitch: 0.36, fov: 49 },
]
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const modAngle = (v) => Math.atan2(Math.sin(v), Math.cos(v))

export function floorAt(x, z, h) {
  const X = Math.abs(x),
    Z = Math.abs(z)
  if (h > 4.3 && X >= 14.05 && X < arcadeLimit && Z < arcadeWidth - 1.06) return 5.71
  if (h > 4.3 && X < 14.05) {
    const level = bridgeFloor(x, z)
    if (level !== null) return level
  }
  // Ground-level passages between the rear of the stairs and the restaurants.
  if (h < 2.15 && Z < 16.75 && X <= 14.23 && X > (Z < 5.07 ? 12.84 : Z < 13.05 ? 13.58 : 13.45)) return 2.01
  if (X > 10.8 && X < 12.91 && Z >= 4.9 && Z < 13.1) {
    return stairHeight(Z, x * z < 0)
  }
  if (z > 80 || z < -111) return null
  if (X >= 6.35 && X >= quay(Math.sign(x), z) + 0.31 && X < (Z < 5.4 ? 9.38 : 9.9)) return 1.35
  if (X > 9.86 && X < 11.72 && access.some((a) => Math.abs(a - z) < 1.08)) {
    return 1.35 + 0.66 * clamp((X - 10.22) / 1.27, 0, 1)
  }
  if (x > 10.68 && z > 25 && z < 36 && occupied(x, z)) return null
  if (x > 13.49) return martFloor(x, z)
  if (X >= 10.68 && X <= 13.49 && Z >= 13.05) {
    if (X < 11.63 && access.some((a) => Math.abs(a - z) < 1.52)) return null
    if (
      X < 12 &&
      planters.some((a) => Math.abs(a + 0.65 * Math.sign(x) - z) < 1 && (x > 0 || a < 0 || a > 50))
    )
      return null
    if (x < 0 && Math.abs(z + 52.4) < 10.4 && X < 13.07) return null
    return 2.01
  }
  return null
}
export function move(p, dx, dz) {
  if (!dx && !dz) return
  if (p.h < 1.4 && Math.abs(p.x) < 7.82) {
    const edge = quay(Math.sign(p.x) || 1, p.z) + 0.31
    if (Math.abs(p.x) < edge) p.x = (Math.sign(p.x) || 1) * (edge + 0.01)
  }
  const stepCount = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08))
  for (let n = 0; n < stepCount; n++) {
    function slide(x, z) {
      const h = floorAt(x, z, p.h)
      if (h === null || Math.abs(h - p.h) > 0.14) return
      p.x = x
      p.z = z
      p.h = h
    }
    slide(p.x + dx / stepCount, p.z)
    slide(p.x, p.z + dz / stepCount)
  }
}

// Feet follow this route. The look direction is eased independently to linger
// on signs, the canal and the tower. A manual input always leaves tour mode.
export const tour = [
  [-7.47, 51, 0.465, 0.268],
  [-8.61, 46, 0.67, 0.286],
  [-8.61, 34, 1.34, 0.35],
  [-8.61, 23, 1.81, 0.22],
  [-8.61, 17, 0.54, 0.067],
  [-8.61, 15, -1.12, -0.13],
  [-12.32, 15, -1.23, 0.04],
  [-12.32, 13, 0.02, 0.29],
  // Follow the curved approach and look across to the illuminated screens.
  [-12.13, 8.21, 0.79, -0.07],
  [-9.17, 8.14, 1.49, 0.03],
  [-6.8, 7.82, 1.71, 0.23],
  [-5.03, 8.35, 1.87, 0.308],
  [-3.13, 9.21, 2.14, 0.34],
  [-0.27, 10.13, 2.23, 0.33],
  [2.18, 9.55, 2.016, 0.37],
  [4.49, 8.54, 1.65, 0.24],
  [6.62, 7.29, 1.01, 0.06],
  [8.55, 6.18, 0.329, -0.067],
  [8.57, 3.32, -0.97, 0.04],
  [0, 0.23, -1.57, 0.035],
  [0, -8.47, 0, -0.104],
  [1.46, -3.45, -0.12, 0.035],
  [11.89, -3.83, 0.12, -0.26],
  [11.89, -13, -0.52, -0.23],
  [12.12, -15, -1.54, -0.12],
  [8.64, -15, -0.62, 0.1],
  [8.64, -34, -0.74, 0.23],
  [8.64, -50, -1.43, 0.42],
  [8.64, -65, -2.32, 0.36],
  [8.64, -31, -2.88, 0.072],
  [8.64, -9, -2.93, -0.05],
  [8.64, 9, -2.86, 0.01],
  [8.64, 27, 2.34, 0.28],
  [8.64, 41, 1.84, 0.36],
  [8.64, 42, 1.57, 0.12],
  [12.05, 42, 1.32, -0.08],
  [12.05, 39, 1.93, -0.07],
  [12.78, 34, 0.42, 0.028],
  [12.78, 30.5, 1.57, 0],
  [16.2, 30.5, 0.87, -0.12],
  [19.1, 30.5, 1.57, -0.18],
  [22.7, 30.5, 2.19, -0.13],
  [22.7, 31.35, 3.47, -0.17],
  [22.7, 30.5, 4.71, -0.12],
  [16.15, 30.5, 5.42, -0.17],
  [12.78, 30.5, 4.4, 0.18],
  [12.78, 34, 3.18, 0],
  [12.78, 42, 4.65, -0.18],
  [8.64, 42, 3.8, 0.18],
  [8.64, 58, 3.64, 0.14],
  [8.64, 67, 4.61, 0.025],
]

// The launch veers towards the boarding quay, then returns to the channel.
// The tangent of the same curve also steers the seats and the wake.
export function cruisePose(t) {
  const z = 166 - ((t * 1.95 + 144) % 283)
  const u = (z + 44) / 20
  const bend = 4.55 * Math.exp(-u * u)
  const x = 1.34 + 0.53 * Math.sin(t * 0.16) - bend
  const yaw = Math.atan((2 * u * bend) / 20 - (0.53 * 0.16 * Math.cos(t * 0.16)) / 1.95)
  return { x, z, yaw }
}
