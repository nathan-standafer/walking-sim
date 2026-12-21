// Each half is a half-turn of the other. In local coordinates u increases
// from the stair landing to the plaza entrance, v points out over the river.
export const radius = 9
export const join = Math.sqrt(radius ** 2 - 5.5 ** 2)
export const edge = (u) => Math.sqrt(Math.max(5.5 ** 2, radius ** 2 - u * u))
export const end = 10.49
const arc = (u) => Math.sqrt(11.25 ** 2 - u * u)
const tangent = (u, x) => arc(x) - ((u - x) * x) / arc(x)
export function outside(u) {
  // Tangent towards the lower landing. Tighten the high end into the stairs.
  if (u < -2.7) return tangent(u, -2.7)
  if (u > 7.25) return 5.5 + ((end - u) * (arc(7.25) - 5.5)) / (end - 7.25)
  return arc(u)
}
export const landing = 4.52
export const lowerStart = 7.46
export const lowerEnd = outside(-end)
export function rampHeight(u) {
  const t = Math.max(0, Math.min(1, (u + 8.6) / (join + 8.6)))
  // Ease the pitch into the two level landings.
  return landing + (5.71 - landing) * (t - Math.sin(2 * Math.PI * t) * 0.105)
}
const splitFlight = [
  [5.5, lowerStart, 5.71, landing, 7],
  [lowerStart, lowerEnd, landing, landing, 1],
  [lowerEnd, 13, landing, 2.01, 15],
]
const straightFlight = [[5.5, 13, 5.71, 2.01, 22]]
export const flights = (low) => (low ? splitFlight : straightFlight)
export function stairHeight(v, low) {
  for (const [a, b, high, bottom] of flights(low))
    if (v <= b) return high + (bottom - high) * Math.max(0, (v - a) / (b - a))
  return 2.01
}
export function bridgeFloor(x, z) {
  const v = Math.abs(z),
    u = z < 0 ? -x : x
  const gap = edge(u) - v
  if (gap > 0.29) return 5.71
  // A solid inner parapet except for the opening at the uphill end.
  if (u > join + 0.32 && u < end - 0.3 && v < outside(u) - 0.36) return 5.71
  if (u < -end + 0.32 && u >= -10.81 && v > lowerStart + 0.25 && v < lowerEnd - 0.27) return landing
  if (Math.abs(u) < end - 0.3 && gap < -0.33 && v < outside(u) - 0.34) return rampHeight(u)
  return null
}

// Index by metres along a curve, so cladding joints and blade widths
// stay even as the rail turns away from the canal.
export function courseLine(a, b, boundary, height, side) {
  const table = [0]
  const step = (b - a) / 256
  for (let i = 1; i <= 256; i++) {
    const u = a + i * step
    table.push(table[i - 1] + Math.hypot(step, boundary(u) - boundary(u - step)))
  }
  const length = table[256]
  function at(t) {
    let lo = 0,
      hi = 256
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (table[mid] < t) lo = mid
      else hi = mid
    }
    return a + step * (lo + (t - table[lo]) / (table[hi] - table[lo]))
  }
  function point(t, y, d = 0) {
    const u = at(t)
    const slope =
      (boundary(Math.min(b, u + 0.01)) - boundary(Math.max(a, u - 0.01))) /
      (Math.min(b, u + 0.01) - Math.max(a, u - 0.01))
    const k = d / Math.hypot(1, slope)
    return [side * (u - k * slope), height(u) + y, side * (boundary(u) + k)]
  }
  const centre = Math.min(255, Math.max(0, -a / step))
  const index = Math.floor(centre)
  const mid = table[index] + (centre - index) * (table[index + 1] - table[index])
  return { length, point, at, mid }
}
