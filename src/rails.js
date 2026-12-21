import * as T from 'three'
import { rgb } from './builder.js'
import { edge, outside, rampHeight, join, end, courseLine, flights, stairHeight } from './bridge-layout.js'
import { railMaterial } from './rail-material.js'

const STEEL = 0,
  GRANITE = 1,
  TIMBER = 2
const pi = Math.PI
const dark = 0x312e33,
  silver = 0x8f8c84

// Each row is a cross-section with matching profile points. Sharing the
// surface vertices gives rounded rails continuous highlights around bends.
export function railings(b) {
  const pos = [],
    uv = [],
    colors = [],
    kind = [],
    index = [],
    seams = []
  const cube = new T.BoxGeometry()
  function loft(rows, finish, tone, closed = true) {
    const cols = rows[0].length
    for (let i = 0; i < rows.length; i++) {
      const start = pos.length / 3
      if (closed) seams.push([start, start + cols - 1])
      for (let j = 0; j < cols; j++) {
        const [x, y, z, u, v, shade = 1] = rows[i][j]
        const a = pos.length / 3
        pos.push(x, y, z)
        colors.push(...rgb(tone, shade))
        uv.push(u, v)
        kind.push(finish)
        if (i && j) index.push(a - cols - 1, a - cols, a, a - cols - 1, a, a - 1)
      }
    }
  }
  function fitting(x, y, z, w, h, d, tone = dark, slope = 0) {
    const start = pos.length / 3
    const p = cube.attributes.position
    for (let j = 0; j < p.count; j++) {
      const X = x + p.getX(j) * w,
        Y = y + p.getY(j) * h,
        Z = z + p.getZ(j) * d + (X - x) * slope
      pos.push(X, Y, Z)
      colors.push(...rgb(tone))
      uv.push(Y, X + Z)
      kind.push(STEEL)
    }
    for (const j of cube.index.array) index.push(start + j)
  }
  function tube(start, end, r, tone = silver, sides = 10, finish = STEEL, offset = 0, caps = false) {
    const axis = new T.Vector3(...end).sub(new T.Vector3(...start))
    const size = axis.length()
    axis.normalize()
    const u = new T.Vector3(0, 1, 0)
    if (Math.abs(axis.y) > 0.9) u.set(1, 0, 0)
    u.cross(axis).normalize()
    const v = axis.clone().cross(u)
    const rows = [[], []]
    for (let j = 0; j <= sides; j++) {
      const angle = (2 * pi * j) / sides
      const q = u
        .clone()
        .multiplyScalar(r * Math.sin(angle))
        .addScaledVector(v, r * Math.cos(angle))
      for (let k = 0; k <= 1; k++) {
        const p = k ? end : start
        const pair =
          finish === TIMBER
            ? [offset + r * angle * 1.35, k * size * 0.711 + offset]
            : [k * size * 1.64 + offset, angle * r * 1.64]
        rows[k].push([p[0] + q.x, p[1] + q.y, p[2] + q.z, ...pair])
      }
    }
    loft(rows, finish, tone)
    if (caps)
      for (const ring of rows) {
        const start = pos.length / 3
        for (const [x, y, z] of ring.slice(0, sides)) {
          pos.push(x, y, z)
          uv.push(x + y, z)
          colors.push(...rgb(tone, 0.67))
          kind.push(finish)
        }
        for (let j = 1; j < sides - 1; j++) index.push(start, start + j, start + j + 1)
      }
  }
  // Small mushroom-headed bolts, with an undercut washer. The centre
  // uses a fan, so the screw head has no open hole at normal incidence.
  function stud(x, y, z, axis, r) {
    const [dx, dy, dz] = axis
    const u = new T.Vector3(dz || dy, 0, -dx)
    const v = new T.Vector3(...axis).cross(u)
    const rows = []
    for (const [depth, radius, k] of [
      [0, 1, 0.17],
      [0.17, 1, 0.35],
      [0.24, 0.69, 0.91],
      [0.44, 0.69, 1.1],
      [0.55, 0.51, 0.75],
    ]) {
      const row = []
      for (let j = 0; j <= 8; j++) {
        const a = (j * pi) / 4
        const offset = u
          .clone()
          .multiplyScalar(Math.cos(a))
          .addScaledVector(v, Math.sin(a))
          .multiplyScalar(radius * r)
        row.push([
          x + offset.x + dx * depth * r,
          y + offset.y + dy * depth * r,
          z + offset.z + dz * depth * r,
          r * depth,
          a * r,
          k,
        ])
      }
      rows.push(row)
    }
    const last = pos.length / 3 + (rows.length - 1) * rows[0].length
    loft(rows, STEEL, 0xafa899)
    for (let j = 1; j < 7; j++) index.push(last, last + j, last + j + 1)
  }
  function finish(eastBank) {
    const g = new T.BufferGeometry()
    for (const [name, data, size] of [
      ['position', pos, 3],
      ['uv', uv, 2],
      ['color', colors, 3],
      ['finish', kind, 1],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, size))
    g.setIndex(index)
    g.computeVertexNormals()
    const n = g.attributes.normal,
      a = new T.Vector3(),
      c = new T.Vector3()
    for (const [i, j] of seams) {
      a.fromBufferAttribute(n, i).add(c.fromBufferAttribute(n, j)).normalize()
      n.setXYZ(i, a.x, a.y, a.z)
      n.setXYZ(j, a.x, a.y, a.z)
    }
    cube.dispose()
    const m = new T.Mesh(g, railMaterial(b.app, b.maps, eastBank))
    m.name = 'Railings'
    b.app.scene.add(m)
  }
  const capped = (a, b, r, c, n = 14) => tube(a, b, r, c, n, STEEL, 0, true)
  const rails = { tube, capped, fitting, loft, stud, finish }
  for (const s of [-1, 1]) bridge(rails, s)
  return rails
}

// The polished stone bed, rounded cap and end blocks share the same
// joints. Map each cut piece into one of six tiles without crossing grout.
function bridge({ loft, tube, fitting, stud }, s) {
  const stone = [0xe1e2e4, 0xcacbcd, 0xd4cfcc, 0xe2dfd9, 0xe2e0e2, 0xcecbca]
  const metal = [0x979a99, 0x9c958b, 0x929397, 0xa59f95, 0x918f8d]
  for (const [left, right, ramp] of [
    [-15, -13.22],
    [-end, join],
    [13.22, 15],
    [-end, end, true],
  ]) {
    const path = courseLine(left, right, ramp ? outside : edge, ramp ? rampHeight : () => 5.71, s)
    const pt = (t, y, d) => path.point(t, y - 5.71, d)
    const a = 0,
      b = path.length
    const full = b < 2
    const count = full ? 3 : Math.round(b / 0.745)
    const step = b / count
    for (let j = 0; j < count; j++) {
      const x = a + step * j,
        mid = x + step * 0.5
      const p0 = pt(x, 5.71),
        p1 = pt(x + step, 5.71)
      const slope = (p1[2] - p0[2]) / (p1[0] - p0[0])
      const scale = 1 / Math.hypot(1, slope)
      const end = full || j === 0 || j === count - 1
      // Section coordinates are outwards from the bridge centre, then up.
      function course(section, seed) {
        const cell = Math.abs(seed * 7 + s * 13) % 6
        const col = (cell % 3) / 3,
          row = Math.floor(cell / 3) * 0.5
        // Run the grain by distance around the cap, so a broad panel
        // and its bevels retain the same density of mineral flecks.
        let arc = 0
        const widths = section.map(([d, y], k) => {
          if (k) arc += Math.hypot(d - section[k - 1][0], y - section[k - 1][1])
          return arc
        })
        const rows = []
        for (const u of [0, 0.008, 0.25, 0.5, 0.75, 0.992, 1]) {
          const v = x + u * step
          const seam = u === 0 || u === 1
          rows.push(
            section.map(([d, y], k) => [
              ...pt(v, y + (seam ? -0.003 : 0), d * (seam ? 0.971 : 1)),
              col + 0.017 + (widths[k] * 0.3) / arc,
              row + 0.015 + u * 0.47,
              seam ? 0.216 : 1,
            ])
          )
        }
        loft(rows, GRANITE, stone[cell], false)
        // End cuts close the crown, pedestal and both courses of the pier.
        for (const k of [0, rows.length - 1]) {
          if (k === 0 ? j !== 0 : j !== count - 1) continue
          const rim = rows[k]
          const centre = pt(
            k === 0 ? a : b,
            (section[0][1] + section[Math.floor(section.length / 2)][1]) * 0.5
          )
          const ring = [...rim, rim[0]]
          loft([ring, ring.map(() => [...centre, col + 0.15, row + 0.23, 0.91])], GRANITE, stone[cell], false)
        }
      }
      const cap = [
        [-0.118, 6.681],
        [-0.124, 6.688],
        [-0.124, 6.743],
      ]
      for (let k = 0; k <= 16; k++) {
        const t = (pi * k) / 16
        cap.push([-0.124 * Math.cos(t), 6.775 + Math.sin(t) * 0.103])
      }
      cap.push([0.124, 6.743], [0.124, 6.688], [0.118, 6.681])
      course(cap, j)
      course(
        [
          [-0.117, 5.702],
          [-0.117, 5.845],
          [-0.105, 5.858],
          [0.105, 5.858],
          [0.117, 5.845],
          [0.117, 5.702],
        ],
        j + 2
      )
      for (const [h, r, tone] of [
        [6.676, 0.025, dark],
        [5.873, 0.022, 0x595552],
      ]) {
        for (const side of [-1, 1]) tube(pt(x, h, side * 0.082), pt(x + step, h, side * 0.082), r, tone, 8)
      }
      if (end) {
        if (!full) {
          const side = j === 0 ? 1 : -1
          fitting(...pt(mid + side * step * 0.5, 6.256), 0.026, 0.802, 0.232, 0x746e64)
        }
        for (const lo of [5.855, 6.266]) {
          const hi = lo + 0.41
          course(
            [
              [-0.103, lo],
              [-0.113, lo + 0.008],
              [-0.113, hi - 0.006],
              [-0.103, hi],
              [0.103, hi],
              [0.113, hi - 0.006],
              [0.113, lo + 0.008],
              [0.103, lo],
            ],
            j + (lo > 6 ? 2 : 3)
          )
        }
      } else {
        // Opposing, spatula-shaped satin steel uprights with a narrow waist.
        // The folded edge is slightly brighter than the flat of each blade.
        for (let k = 0; k < 4; k++) {
          const u = x + (step * (k + 0.5)) / 4
          const rows = []
          for (const [y, w, d, shade] of [
            [5.857, 0.046, 0.004, 0.42],
            [5.92, 0.046, 0.014, 0.85],
            [6.24, 0.042, 0.066, 0.9],
            [6.32, 0.042, 0.074, 1],
            [6.36, 0.048, 0.075, 1.03],
            [6.389, 0.064, 0.071, 1.04],
            [6.407, 0.078, 0.066, 1.09],
            [6.45, 0.08, 0.055, 1.07],
            [6.615, 0.08, 0.014, 0.93],
            [6.676, 0.08, 0, 0.36],
          ]) {
            const profile = [
              [-w, 0.008],
              [-w, -0.009],
              [-w + 0.006, -0.017],
              [0, -0.026],
              [w - 0.006, -0.017],
              [w, -0.009],
              [w, 0.008],
              [w - 0.005, 0.015],
              [0, 0.021],
              [-w + 0.005, 0.015],
              [-w, 0.008],
            ]
            rows.push(
              profile.map(([dx, dz], i) => [
                ...pt(u + dx, y, d + dz),
                y * 1.46,
                u + i * 0.053,
                shade * ([1, 5, 6, 10].includes(i) ? 0.58 : 1),
              ])
            )
          }
          loft(rows, STEEL, metal[(j * 3 + k) % 5])
          stud(...pt(u, 6.581, -0.002), [s * slope * scale, 0, -s * scale], 0.013)
          fitting(...pt(u, 5.909, 0.011), 0.106 * scale, 0.046, 0.071, 0x595450, slope)
          fitting(...pt(u, 5.893, 0.011), 0.118 * scale, 0.015, 0.093, 0x292632, slope)
        }
        fitting(...pt(mid, 6.665), step * scale + 0.001, 0.048, 0.169, dark, slope)
        fitting(...pt(mid, 5.869), step * scale + 0.001, 0.033, 0.178, 0x4e4944, slope)
        fitting(...pt(mid, 5.896, -0.078), step * scale, 0.014, 0.023, 0xb0a592, slope)
        for (const u of [x + 0.084, x + step - 0.084]) stud(...pt(u, 5.886, -0.056), [0, 1, 0], 0.016)
      }
      for (const t of [-1, 1])
        if ((t < 0 && j === 0) || (t > 0 && j === count - 1)) {
          const u = t < 0 ? a : b
          fitting(...pt(u, 6.22), 0.029, 1.013, 0.245, 0x65615e)
          fitting(...pt(u, 6.735), 0.052, 0.075, 0.222, 0x69655f)
        }
    }
  }
}

// Smooth timber grips are fitted in two-metre lengths. Collars and sockets
// bridge the small changes of angle where the deck widens over the water.
export function quayRails({ tube, fitting, stud }, X, next, z) {
  const tone = [0xc2957e, 0xd4ac84, 0xc29a81, 0xd7ac96, 0xbe9983]
  const seed = Math.abs(z * 0.5 + (X > 0 ? 9 : 0))
  if (z < 150) {
    for (const y of [1.55, 1.758, 1.966, 2.174]) tube([X, y, z], [next, y, z + 2], 0.012, 0x656368, 6)
    tube([X, 2.383, z], [next, 2.383, z + 2], 0.023, 0x453d38, 8)
    tube([X, 2.46, z], [next, 2.46, z + 2], 0.068, tone[seed % 5], 20, TIMBER, seed * 0.347)
  }
  fitting(X, 1.852, z, 0.089, 1.022, 0.077, 0x403d39)
  fitting(X, 1.389, z, 0.182, 0.071, 0.165, 0x57514a)
  fitting(X, 1.44, z, 0.117, 0.038, 0.121, 0x282624)
  fitting(X, 2.319, z, 0.101, 0.019, 0.094, 0x292529)
  fitting(X, 2.359, z, 0.116, 0.074, 0.121, 0x514b46)
  fitting(X, 2.391, z, 0.133, 0.021, 0.139, 0x726458)
  if (z >= -112 && z <= 82) stud(X + 0.058 * Math.sign(X), 2.354, z, [Math.sign(X), 0, 0], 0.016)
  tube([X, 2.46, z - 0.049], [X, 2.46, z + 0.049], 0.071, 0x4a4034, 20)
  for (const t of [-1, 1]) {
    tube([X, 2.46, z + t * 0.036], [X, 2.46, z + t * 0.043], 0.072, 0x947760, 20)
    const x = X + t * 0.064
    if (z >= -112 && z <= 82) stud(x, 1.424, z, [0, 1, 0], 0.016)
  }
}

// The two grips turn into one another at the foot of each flight.
// Sweep the bend in the plane of the stair, tangent to both long tubes.
export function stairRail({ fitting, capped, loft, stud }, x, f) {
  const lowSide = x * f < 0
  const runs = flights(lowSide)
  const [start, end, top, base] = runs.at(-1)
  const angle = Math.atan2(top - base, end - start)
  const point = (z, dy) => [x, stairHeight(z, lowSide) + 0.08 + dy, z * f]
  const r = 0.049,
    radius = 0.131
  const inset = radius * Math.sin(angle)
  const high = point(12.97 + inset, 0.99),
    low = point(12.97 - inset, 0.36)
  const c = 0x857b70
  for (const [a, b, h, k] of runs) {
    if (h === k && Math.abs(x) < 11) continue // Open the landing to the ramp.
    capped(point(a, 0.99), b === 13 ? high : point(b, 0.99), r, c, 16)
    capped(point(a, 0.36), b === 13 ? low : point(b, 0.36), r, c, 16)
    capped(point(a, -0.32), point(b, -0.32), 0.122, 0x454040, 10)
  }
  const rows = []
  for (const [a, b, y] of [
    [angle, pi / 2, high[1] - radius * Math.cos(angle)],
    [pi / 2, pi + angle, low[1] + radius * Math.cos(angle)],
  ]) {
    for (let i = 0; i <= 9; i++) {
      const arc = a + ((b - a) * i) / 9
      const ring = []
      for (let j = 0; j <= 16; j++) {
        const phi = (j * pi) / 8
        const bend = radius + r * Math.cos(phi)
        ring.push([
          x + r * Math.sin(phi),
          y + bend * Math.cos(arc),
          f * (12.97 + bend * Math.sin(arc)),
          arc * 0.2 + y,
          r * phi * 1.5,
        ])
      }
      rows.push(ring)
    }
  }
  loft(rows, STEEL, c)
  for (const [a, b, h, k, count] of runs) {
    if (h === k && Math.abs(x) < 11) continue
    const n = count === 1 ? 5 : count * 2
    for (let i = 0; i < n; i++) {
      const z = a + ((b - a) * (i + 0.5)) / n
      const y = point(z, 0)[1]
      const post = i % 10 === 0 || i === n - 1
      const w = post ? 0.076 : 0.031
      fitting(x, y + 0.324, z * f, w, 1.322, w, post ? 0x56524d : 0x756f69)
      if (post) {
        fitting(x, y + 0.07, z * f, 0.116, 0.126, 0.119, 0x45403e)
        fitting(x, y + 0.923, z * f, 0.096, 0.063, 0.102, 0x433f3f)
        for (const d of [-1, 1]) stud(x + 0.058 * d, y + 0.07, z * f, [d, 0, 0], 0.019)
      }
    }
  }
  for (const z of [5.55, 9.43, 12.74])
    for (const dy of [0.99, 0.36]) capped(point(z - 0.025, dy), point(z + 0.025, dy), r + 0.004, 0x554b43, 16)
}
