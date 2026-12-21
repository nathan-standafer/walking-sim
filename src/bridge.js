import { edge, end, outside, rampHeight, courseLine, flights } from './bridge-layout.js'
import { stairRail } from './rails.js'
import { rect } from './builder.js'

export function crossing(b, rails) {
  const { model, quad } = b
  model('Ebisu', 0, 0, 0)
  for (let i = -60; i < 60; i++) {
    const a = i / 4,
      c = a + 0.25
    quad(
      [
        [a, 5.72, -edge(a)],
        [c, 5.72, -edge(c)],
        [c, 5.72, edge(c)],
        [a, 5.72, edge(a)],
      ],
      0xffffff,
      'ground'
    )
  }
  for (const side of [-1, 1]) {
    apron(b, side)
    for (const bank of [-1, 1]) stairs(b, rails, bank, side)
  }
}
function apron({ quad, pole, box }, side) {
  const line = courseLine(-end, end, outside, rampHeight, side)
  const p = line.point
  const inner = (t, y) => {
    const u = line.at(t)
    return [side * u, rampHeight(u) + y, side * edge(u)]
  }
  // Cut joints symmetrically about the canal axis. Leave more headroom
  // under the low landing where the riverwalk passes directly underneath.
  const mid = line.mid
  const left = Math.round(mid / 0.86),
    right = Math.round((line.length - mid) / 0.86)
  const at = (i) => mid + i * (i < 0 ? mid / left : (line.length - mid) / right)
  for (let i = -left; i < right; i++) {
    const a = at(i),
      c = at(i + 1)
    const base = (t) => -0.74 - 0.48 * Math.min(1, Math.max(0, (line.at(t) + 10.5) / 8))
    for (let j = 0; j < 4; j++) {
      const x = a + ((c - a) * j) / 4,
        z = x + (c - a) / 4
      quad([inner(x, 0.01), inner(z, 0.01), p(z, 0.01), p(x, 0.01)], 0xffffff, 'ground', [
        x,
        0,
        z,
        0,
        z,
        outside(line.at(z)) - edge(line.at(z)),
        x,
        outside(line.at(x)) - edge(line.at(x)),
      ])
      quad([inner(x, base(x)), inner(z, base(z)), p(z, base(z)), p(x, base(x))], 0x302e3b)
      function band(top, bottom, offset, tone, type) {
        quad(
          [p(x, top(x), offset), p(z, top(z), offset), p(z, bottom(z), offset), p(x, bottom(x), offset)],
          tone,
          type
        )
      }
      band(() => 0.036, base, 0.016, 0x2c2731)
      band(
        () => 0.034,
        () => -0.073,
        0.041,
        0x666374,
        'steel'
      )
      band((t) => base(t) + 0.074, base, 0.046, 0x34313b, 'steel')
      band(
        () => -0.058,
        () => -0.077,
        0.059,
        side > 0 ? [0.68, 0.81, 1.15] : [1.07, 0.76, 0.54],
        'flat'
      )
      // The enamel finish catches cool light on the sign side and warmer
      // restaurant lights on the opposite curve. UV height controls grazing light.
      const lo = j === 0 ? x + 0.009 : x,
        hi = j === 3 ? z - 0.009 : z
      quad(
        [
          p(lo, -0.094, 0.038),
          p(hi, -0.094, 0.038),
          p(hi, base(hi) + 0.097, 0.038),
          p(lo, base(lo) + 0.097, 0.038),
        ],
        i % 3 === 0 ? 0xcdcbd0 : 0xdad9db,
        'apron'
      )
      if (i >= -2 && i < 2) {
        const u = 1024 + (i + 2) * 256 + 64 * j
        quad(
          [p(x, -0.19, 0.049), p(z, -0.19, 0.049), p(z, -1.025, 0.049), p(x, -1.025, 0.049)],
          0xffffff,
          'type',
          rect(u / 2048, 768 / 2048, 64 / 2048, 256 / 2048)
        )
      }
    }
    if (i % 3 === 0) {
      pole(inner(a, base(a)), p(a, base(a) - 0.016), 0.077, 0x393747)
      const [x, y, z] = p(a, base(a) - 0.042, -0.21)
      box(x, y, z, 0.193, 0.059, 0.127, 0xffcc86, 'flat')
    }
  }
  // Close the reveal between the upper stair flight and the low landing.
  quad([inner(0, 0), p(0, 0), p(0, -0.74), inner(0, -0.74)], 0x827a77)
}
function stairs({ box, quad }, rails, s, f) {
  const x = 11.85 * s
  for (const [a, b, high, low, n] of flights(s !== f)) {
    const rise = (high - low) / n,
      run = (b - a) / n
    for (let j = 0; j < n; j++) {
      const y = high - j * rise,
        z = (a + (j + 0.5) * run) * f
      box(x, y - 0.15, z, 2.81, 0.3, run + 0.002, 0xa19b9a, 'steps')
      if (!rise) continue
      box(x, y - 0.018, z + f * (run / 2 - 0.014), 2.79, 0.036, 0.036, 0xb9b3ad, 'steel')
      box(x, y + 0.002, z + f * (run / 2 - 0.061), 2.66, 0.005, 0.031, 0x3a3942)
      if (j % 3 === 1)
        for (const k of [-1, 1])
          box(x + k * 1.15, y - 0.085, z + f * (run / 2 + 0.008), 0.221, 0.042, 0.023, 0xffedc9, 'flat')
    }
    for (const k of [-1, 1]) {
      const wall = x + k * 1.408 * s
      quad(
        [
          [wall, high - 0.045, a * f],
          [wall, low - 0.045, b * f],
          [wall, 2, b * f],
          [wall, 2, a * f],
        ],
        k > 0 ? 0x96857b : 0x655d64,
        'stone',
        [0, 0, (b - a) / 3, (high - low) / 3, (b - a) / 3, (high - 2) / 3, 0, (high - 2) / 3]
      )
    }
  }
  for (const a of [-1, 1]) stairRail(rails, x + 1.32 * a, f)
}
