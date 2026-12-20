import { planters } from './route.js'
import * as T from 'three'
import { pick, random, rgb, rect } from './builder.js'

function ebisuWheel(b, street) {
  const { pole, box, app } = b
  const radius = 8.85,
    rise = 29.6,
    z = -52.4,
    bottom = 15.45
  const loop = 2 * rise + 2 * Math.PI * radius
  // Capsules follow a racetrack, remaining vertical around both returns.
  function track(distance, x) {
    let l = (distance + loop) % loop
    if (l < rise) return [x, bottom + l, z + radius]
    l -= rise
    if (l < Math.PI * radius)
      return [x, bottom + rise + radius * Math.sin(l / radius), z + radius * Math.cos(l / radius)]
    l -= Math.PI * radius
    if (l < rise) return [x, bottom + rise - l, z - radius]
    l -= rise
    return [x, bottom - radius * Math.sin(l / radius), z - radius * Math.cos(l / radius)]
  }
  for (const x of [-14.2, -12.25]) {
    for (const sign of [-1, 1]) {
      let Z = z + sign * radius
      for (const f of [-1, 1]) {
        pole([x, 2, Z + f * 0.58], [x, 43, Z + f * 0.58], 0.137, 0xff9c16, 'solid')
        for (let i = 4; i < 43; i += 2) {
          pole([x, i, Z + f * 0.58], [x, i + 2, Z - f * 0.58], 0.06, 0xffaa12, 'solid', 4)
          if (x < -14)
            pole([x, i, Z + f * 0.58], [x + 1.95, i + 2, Z + f * 0.58], 0.043, 0xe59c11, 'solid', 4)
        }
      }
    }
  }
  for (let i = 0; i < 144; i++) {
    let l = (i * loop) / 144,
      n = ((i + 1) * loop) / 144
    for (const x of [-12.69, -10.97]) {
      const a = track(l, x),
        c = track(n, x)
      pole(a, c, 0.138, 0xfca805, 'solid', 6)
      pole(track(l, x + 0.06), track(n, x + 0.06), 0.095, 0xffcb28, 'flat', 5)
      if (x === -10.97 && i % 2 === 0) {
        box(x + 0.18, a[1], a[2], 0.15, 0.17, 0.17, 0xffe797, 'flat')
        street.glow(x + 0.23, a[1], a[2], 1.13, 0xff7114)
      }
    }
    pole(track(l, -12.69), track(n, -10.97), 0.067, 0xfda412, 'solid', 4)
    if (i % 2 === 0) pole(track(l, -12.69), track(l, -10.97), 0.1, 0xff981e, 'solid', 4)
  }
  for (let i = 0; i < 12; i++) {
    let a = track(rise + (i * Math.PI * radius) / 12, -13.2)
    pole(a, [-13.2, bottom + rise, z], 0.095, 0xffaf19, 'solid')
    pole(a, [-14, 33, z], 0.094, 0xefa129, 'solid')
  }
  // Glass and scarlet cabin panels
  const parts = []
  // All cars share one instanced draw per profile.
  function part(x, y, z, w, h, d, c, kind = 'solid') {
    const g = new T.BoxGeometry(w, h, d)
    g.setAttribute('color', new T.Float32BufferAttribute(Array(24).fill(rgb(c)).flat(), 3))
    const mesh = new T.InstancedMesh(g, app.material(kind), 24)
    mesh.frustumCulled = false
    app.scene.add(mesh)
    parts.push({ mesh, position: { x, y, z } })
  }
  part(0, 0, 0, 1.72, 2.16, 2.1, 0x940e2b)
  part(0.05, 0.12, 0, 1.71, 1.22, 2.15, 0x152947, 'glass')
  part(0, 1.07, 0, 1.85, 0.19, 2.28, 0xf5214a)
  part(0, -0.87, 0, 1.83, 0.056, 2.21, 0xff5471, 'flat')
  part(0.92, 0.15, 0, 0.064, 1.29, 0.068, 0xa51539)
  for (const s of [-1, 1]) {
    part(0.913, 0.15, 1.03 * s, 0.061, 1.51, 0.075, 0xe0343e)
    part(0.92, 0.12 + s * 0.64, 0, 0.036, 0.055, 2.09, 0x384857, 'steel')
    part(0.93, -0.73, s * 0.87, 0.035, 0.061, 0.19, 0xffbc6b, 'flat')
  }
  return (t) =>
    parts.forEach(({ mesh, position: p }) => {
      const m = new T.Matrix4()
      for (let i = 0; i < 24; i++) {
        const [x, y, z] = track((loop * i) / 24 + t * 0.175, -11.62)
        mesh.setMatrixAt(i, m.makeTranslation(x + p.x, y + p.y, z + p.z))
      }
      mesh.instanceMatrix.needsUpdate = true
    })
}

function garden(b, street, x, z) {
  const { panel, box } = b
  const h = 3.15 + random() * 0.96
  street.shade(x, 2.024, z, 2.3, 3.44)
  // Recessed seat on the street side stays inside the planter footprint.
  const s = Math.sign(x)
  const center = x - 0.152 * s
  const stone = Math.floor(Math.abs(z)) % 3 === 1
  const rim = stone ? 0xa79185 : 0x875031
  box(center, 2.305, z, 0.781, 0.574, 1.39, 0x352c32)
  for (let j = 0; j < 5; j++)
    box(center, 2.115 + j * 0.109, z, 0.82, 0.092, 1.418, rim, stone ? 'masonry' : 'solid')
  box(center, 2.61, z, 0.881, 0.067, 1.472, 0xb28969)
  box(center, 2.643, z, 0.755, 0.043, 1.285, 0x27221d)
  for (const f of [-1, 1]) {
    box(x + 0.461 * s, 2.19, z + 0.536 * f, 0.197, 0.367, 0.092, 0x453943, 'steel')
    box(x + 0.47 * s, 2.38, z + 0.536 * f, 0.55, 0.073, 0.087, 0x5c4e49, 'steel')
  }
  for (let j = 0; j < 5; j++) box(x + s * (0.312 + j * 0.086), 2.438, z, 0.078, 0.064, 1.476, 0xba7145)
  box(x + s * 0.614, 2.388, z, 0.047, 0.021, 1.02, [1.08, 0.68, 0.361], 'flat')
  for (let j = 0; j < 25; j++) {
    const u = Math.sin(j * 37.19) * 0.25,
      v = Math.cos(j * 12.71) * 0.553
    b.pole(
      [center + u, 2.65, z + v],
      [center + u * 1.56, 2.77 + 0.113 * Math.sin(j * 3), z + v * 1.2],
      0.088,
      j % 2 ? 0x327238 : 0x628735,
      'solid',
      5
    )
  }
  const id = Math.floor(random() * 3)
  for (let i = 0; i < 3; i++) {
    panel(
      center,
      2.6 + h * 0.57,
      z,
      h * 0.66,
      h * 1.16,
      (i * Math.PI) / 3 + 0.21,
      'trees',
      rect(((id + i) % 3) * 512 + 3, 0, 506, 1024),
      [0.49, 0.69, 1.29]
    )
  }
}

export function detail(b, street, label) {
  const { box, pole, panel, model } = b
  const wheel = ebisuWheel(b, street)
  for (const s of [-1, 1]) {
    for (const z of planters) {
      if (s > 0 || z < 0 || z > 50) garden(b, street, 11.21 * s, z + 0.65 * s)
    }
    // Suspension wire and lanterns strung between the shopfronts and river
    for (let i = 0; i < 7; i++) {
      let z = -98 + i * 11,
        X = s * 10.65
      if (s < 0 && Math.abs(z + 5.5 + 52.4) < 15) continue
      pole([X, 2, z], [X, 6.61, z], 0.049, 0x3c3645)
      pole([X, 2, z + 11], [X, 6.61, z + 11], 0.049, 0x3c3645)
      function point(f) {
        return [X, 6.52 - 0.85 * Math.sin(f * Math.PI), z + f * 11]
      }
      for (let j = 0; j < 12; j++) {
        let f = j / 12
        pole(point(f), point(f + 1 / 12), 0.019, 0x1e1a26, 'solid', 4)
        let [x, y, Z] = point(f + 0.03)
        model('Lantern', x, y - 0.27, Z, 1.09)
        street.glow(x - s * 0.18, y - 0.27, Z, 1.46, 0x99552a)
      }
    }
    // Keep posts at party walls, clear of the serving windows.
    for (const z of [-90, -72, -54, -36, -18, 18, 36, 54, 72]) {
      let x = 13.68 * s
      if (s < 0 && z === -54) continue
      pole([x, 2, z], [x, 5.38, z], 0.054, 0x48393e)
      pole([x, 5.36, z], [x - 0.69 * s, 5.61, z], 0.048, 0x584947)
      box(x - 0.71 * s, 5.53, z, 0.34, 0.16, 0.37, 0x373140)
      box(x - 0.71 * s, 5.42, z, 0.29, 0.063, 0.29, 0xffebc1, 'flat')
      street.glow(x - 0.85 * s, 5.3, z, 2.21, 0xffb063)
    }
    for (let z of [-117, 85]) {
      const f = -Math.sign(z)
      for (let j = 0; j < 11; j++) {
        let x = (j + 0.5) * 1.25 * s
        box(x, 4.99, z + 3.555 * f, 1.24, 1.42, 0.04, 0xa29ead)
        box(x, 4.27, z + 3.59 * f, 1.25, 0.08, 0.04, 0xa6ceff, 'flat')
      }
      for (let x of [8.6, 11.1]) box(x * s, 2.34, z, 0.83, 4.3, 7.4, 0x332b34)
    }
    // Closing skyline in the haze at the far turn in the river
    for (let k = 0; k < 9; k++) {
      let z = s * (175 + random() * 47),
        x = (k - 4) * 9,
        H = 10 + random() * 37
      box(x, H * 0.5, z, 9, H, 9, 0x272538)
      panel(
        x,
        H * 0.5,
        z - s * 4.6,
        8.87,
        H,
        s > 0 ? Math.PI : 0,
        'blocks',
        rect(pick([0, 2, 3, 5]) * 256 + 4, 0, 248, 1024)
      )
      for (let l = 0; l < 5; l++)
        box(x, 4.46 + l * 3, z - s * 4.65, 6.33, 0.55, 0.17, pick([0xffad75, 0x5b90ff, 0x24325e]), 'flat')
    }
  }
  // Roof spotlights on the beer sign and steel billboard supports
  for (let i = 0; i < 8; i++) {
    const x = 13.42 + i * 1.27
    pole([x, 27.7, 18], [x, 27.9, 19.15], 0.037, 0x6e6075)
    box(x, 27.91, 19.15, 0.31, 0.12, 0.19, 0xd5d7ff, 'flat')
    street.glow(x, 27.95, 19.28, 2.61, 0xb5bcff)
  }
  for (let z of [17.94, 25, 35.98, 46.1, 53.9]) {
    for (let i = 0; i < 13; i++) {
      let y = 5.76 + i * 1.94
      pole([14.45, y, z], [15.46, y + 1.94, z], 0.052, 0x574a6a)
      pole([14.45, y, z], [15.5, y, z], 0.045, 0x776e82)
    }
    if (z < 45) street.glow(14.18, 26.27, z, 3.44, 0x99caff)
  }
  street.glow(14.25, 5.88, 35.97, 3.76, 0x81c2ff)
  street.glow(-12.2, 6.7, -6.42, 5.12, 0xff890f)
  street.glow(13.23, 6.23, 18.37, 4.19, 0xffb162)
  for (const s of [-1, 1]) {
    const z = s > 0 ? 85 : -117
    box(0, 4.53, z - s * 3.676, 15.98, 0.48, 0.04, 0x335ccc, 'flat')
    box(0, 4.26, z - s * 3.697, 16, 0.12, 0.04, 0x83c8ff, 'flat')
    for (let i = -4; i <= 4; i++) {
      street.glow(i * 1.81, 4.41, z - s * 3.82, 6.4, 0x195dff)
      box(i * 1.8, 5.63, z - s * 3.62, 0.21, 0.145, 0.11, 0xffbd85, 'flat')
    }
    for (const f of [-1, 1]) {
      // Keep the canal open beyond the last bridge. Stagger distant
      // façades on each bank to avoid a pair of towers blocking the axis.
      const w = f === s ? 8.19 : 6.56
      const x = f * (w * 0.5 + 3.18 + (f === s ? 0 : 1.72))
      const back = z + s * (f === s ? 36 : 54)
      const front = back - s * 4.43
      const floors = f === s ? 6 : 10,
        h = floors * 3.41
      const angle = s > 0 ? Math.PI : 0
      box(x, h * 0.5, back, w, h, 8.71, 0x2f3349)
      panel(
        x,
        h * 0.5,
        front,
        w - 0.16,
        h - 0.09,
        angle,
        'blocks',
        rect((f > 0 ? 2 : 3) * 256 + 3, 0, 250, 1024),
        [0.75, 0.74, 0.94]
      )
      box(x + 0.84, h + 1.13, back, w * 0.63, 2.39, 5.36, 0x433e52)
      for (let j = 1; j <= floors; j++) {
        const y = j * 3.41
        box(x, y, front, w + 0.09, 0.16, 0.68, 0x70667a, 'steel')
        if (f === s) box(x, y - 0.12, front - s * 0.37, w - 0.07, 0.062, 0.085, [0.53, 0.74, 1.23], 'flat')
      }
      const sx = x - f * w * 0.318
      box(sx, 11.65, front - s * 0.45, 2.46, 10.37, 0.74, 0x3c344b)
      panel(
        sx,
        11.65,
        front - s * 0.85,
        2.32,
        10.1,
        angle,
        'type',
        label(f === 1 ? 3 : 19),
        [1.21, 1.12, 1.08]
      )
      for (let j = 0; j < 4; j++) {
        const y = h - 1.5 - j * 3.41
        for (let k = 0; k < 6; k++) {
          const tone = pick([0xffc787, 0xb2c6fd, 0x9894c2, 0xfdaf93])
          if ((k + j + f) % 4 !== 0)
            box(x + (k - 2.5) * w * 0.132, y, front - s * 0.066, w * 0.092, 0.997, 0.04, tone, 'flat')
        }
        street.glow(x, y, front - s * 0.67, 6.77, 0x284cb2)
      }
    }
  }
  return wheel
}
