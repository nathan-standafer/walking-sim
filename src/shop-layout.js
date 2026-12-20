// Coordinates in metres. Floor checks use the same rectangles as the display cases.
export const doorZ = 30.5,
  front = 15,
  floor = 2.025
export const shelves = [
  // x, z, length, depth, outward face (+Z, -Z or double), tray count
  [20.19, 28.86, 3.84, 0.86, 0, 5],
  [20.19, 32.14, 3.84, 0.86, 0, 5],
  [21.28, 25.39, 4.5, 0.54, 1, 7],
  [19.8, 35.59, 7.44, 0.54, -1, 7],
]
export const counter = [17.05, 27.18, 3.22, 0.84]
export const people = [
  ['Camilo', 11.27, 32.6, -1.13, 2.1],
  ['Juliette', 22.7, 33.66, 1.92, 1.6],
  ['Vivian', 17.43, 26.45, 0.04, 0.35],
]
export function occupied(x, z) {
  return people.some(([, px, pz]) => (x - px) ** 2 + (z - pz) ** 2 < 0.28)
}
export function martFloor(x, z) {
  if (z < 25.37 || z > 35.63 || x > 23.56) return null
  if (x < 14.6) return 2.01
  if (x < 15.34 && Math.abs(z - doorZ) > 0.8) return null
  if (x >= 15.3 && x < 18.93 && z < 27.85) return null
  if (Math.abs(x - 15.6) < 0.46 && Math.abs(z - 32.52) < 0.53) return null
  if (shelves.some(([px, pz, w, d]) => Math.abs(px - x) < w / 2 + 0.29 && Math.abs(pz - z) < d / 2 + 0.25))
    return null
  return x < 14.95 ? 2.01 : floor
}
