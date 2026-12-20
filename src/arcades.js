import { rect } from './builder.js'
import { arcadeWidth } from './route.js'
const metal = 0x615966,
  bronze = 0x966b43,
  black = 0x211b25
const blades = [22, 12, 17, 19, 16, 8, 14, 15, 6, 18, 5, 4, 7, 13, 2, 23]
const pack = (id) => rect(5 + (id % 4) * 312, 5 + [0, 329, 630, 947][id >> 2], 301, 282)
const light = [1.36, 1.09, 0.72],
  cool = [0.84, 1.02, 1.21]

// X runs away from the bridge, Z across the shopping street. The first
// two bays sit over the lower riverfront shops. Leave the underpass intact.
export function shoppingStreets(b, label) {
  const { box, quad, pole, panel } = b
  for (const s of [-1, 1]) {
    const north = s < 0
    const gate = north ? 24.6 : 21.9
    const enamel = north ? 0x25212a : 0x8b2b20
    const finish = north ? bronze : 0xd4ba7f
    const sign = (d, y, z, w, h, uv, tint = 0xffffff, key = 'street') =>
      panel(s * d, y, z, w, h, (-s * Math.PI) / 2, key, uv, tint)
    const width = arcadeWidth
    const floor = 5.72
    quad(
      [
        [15 * s, floor, -4.36],
        [70 * s, floor, -4.36],
        [70 * s, floor, 4.36],
        [15 * s, floor, 4.36],
      ],
      0xffffff,
      'ground'
    )
    box(42.5 * s, 5.58, 0, 55, 0.27, 8.68, black)
    for (const f of [-1, 1]) {
      const z = f * width
      box(43 * s, 12.24, z + f * 0.49, 56, 12.98, 0.67, 0x362d36, 'masonry')
      for (let i = 0; i < 11; i++) {
        const x = (17.52 + i * 5) * s
        const id = (i * 7 + (f > 0 ? 2 : 1) + (north ? 6 : 0)) % 16
        const wall = [0x6a4c3a, 0xa08369, 0x413546, 0x5a2625, 0xb5a798][id % 5]
        const bright = [1.08, 1.05, 1.09]
        const side = f === 1 ? Math.PI : 0
        // Shop thresholds, tall mullions, shadow boxes and display plinths.
        box(x, 7.75, z, 4.991, 4.01, 0.095, wall)
        box(x, 5.83, z - f * 0.23, 5, 0.223, 0.53, 0x77676b, 'steel')
        box(x, 9.34, z - f * 0.23, 5, 0.98, 0.54, black)
        panel(
          x,
          9.34,
          z - f * 0.51,
          4.88,
          0.885,
          side,
          'street',
          rect(512 * (id % 4) + 3, 384 + 128 * (id >> 2) + 3, 506, 122),
          bright
        )
        const foodIndex = [4, 7, 10, 11, 12, 14, 15].indexOf(id)
        const food = foodIndex >= 0
        const shift = id % 2 === 0 ? -1 : 1
        const trim = food ? 0x916443 : 0x999199
        const cell = food ? [0, 2, 4, 3, 1, 2, 3][foodIndex] : 5
        panel(
          x,
          7.356,
          z - f * 0.052,
          4.89,
          2.774,
          side,
          'kitchens',
          rect(4 + (cell % 2) * 627, 4 + Math.floor(cell / 2) * 418, 618, 408),
          food ? [0.91, 0.84, 0.81] : [0.93, 1.01, 1.13]
        )
        for (const u of [-2.48, -1.24, 0.09, 2.48])
          box(x + shift * u, 7.35, z - 0.196 * f, 0.064, 2.89, 0.39, trim, 'steel')
        box(x, 8.84, z - f * 0.42, 5, 0.114, 0.87, wall)
        box(x, 8.774, z - f * 0.63, 4.69, 0.022, 0.064, food ? light : cool, 'flat')
        if (i < 8) {
          const center = x + shift * 1.26
          const tone = food ? 0xba7740 : 0xc9b6a1
          const rows = food ? 1 : 2 + (id % 2)
          box(center, 6.2, z - f * 0.343, 2.09, 0.53, 0.562, tone)
          for (const dir of [-1, 1]) {
            box(center + dir * 1.035, 6.91, z - f * 0.583, 0.047, 1.93, 0.053, trim, 'steel')
            box(center + dir * 1.06, 6.215, z - f * 0.411, 0.034, 0.372, 0.335, trim, 'steel')
          }
          for (let row = 0; row <= rows; row++) {
            const y = 6.455 + row * 0.566
            box(center, y, z - f * 0.366, 2.16, 0.058, 0.594, tone, 'steel')
            box(center, y - 0.042, z - f * 0.598, 2.04, 0.021, 0.069, food ? light : cool, 'flat')
            if (row === rows) break
            if (food) {
              // Backlit food samples, plates and price tags in the restaurant cases.
              for (let j = 0; j < 3; j++) {
                const pos = center + (j - 1) * 0.657
                const dish = (id + j) % 6
                box(pos, y + 0.282, z - f * 0.212, 0.641, 0.473, 0.092, bronze)
                panel(
                  pos,
                  y + 0.279,
                  z - f * 0.267,
                  0.61,
                  0.452,
                  side,
                  'dishes',
                  rect(4 + (dish % 2) * 627, 4 + Math.floor(dish / 2) * 418, 619, 409)
                )
                const at = (t) => [pos, t, z - f * 0.47]
                pole(at(y + 0.032), at(y + 0.091), 0.164, 0xeac794, 'solid', 10)
                pole(at(y + 0.089), at(y + 0.121), 0.13, 0xc95321, 'solid', 9)
                box(pos + 0.113, y + 0.1, z - f * 0.622, 0.142, 0.092, 0.017, 0xffdfa8)
              }
            } else {
              // Give each box an end label, visible from a grazing angle.
              const count = 6
              const pitch = 1.98 / count
              for (let j = 0; j < count; j++) {
                const pos = center + (j - (count - 1) / 2) * pitch
                const h = 0.27 + 0.062 * ((id + j + row) % 4)
                const key = (id * 7 + j + row * 5) % 16
                const mid = y + 0.031 + h * 0.5
                box(
                  pos,
                  mid,
                  z - f * 0.373,
                  pitch * 0.84,
                  h,
                  0.31,
                  [0xb82c32, 0xeabf7b, 0x7b8b7b, 0x8e5148][key % 4]
                )
                panel(pos, mid, z - f * 0.532, pitch * 0.84, h, side, 'displays', pack(key))
                for (const dir of [-1, 1])
                  panel(
                    pos + dir * (pitch * 0.42 + 0.004),
                    mid,
                    z - f * 0.373,
                    0.298,
                    h,
                    (dir * Math.PI) / 2,
                    'displays',
                    pack(key),
                    0xbbacac
                  )
              }
            }
          }
          const p = x - shift * 1.85
          box(p, 7.24, z - f * 0.32, 0.879, 1.51, 0.16, bronze, 'steel')
          panel(
            p,
            7.24,
            z - f * 0.409,
            0.824,
            1.44,
            side,
            food ? 'venues' : 'posters',
            food
              ? rect(256 * (id % 8) + 3, 1027, 250, 378)
              : rect(4 + (id % 2) * 543, 4 + ((id >> 1) % 2) * 724, 535, 716)
          )
          if (food) {
            // Jointed curtains narrow the entry between the display and poster.
            const entry = x - shift * 0.57
            box(entry, 8.472, z - f * 0.443, 1.31, 0.051, 0.039, trim, 'steel')
            for (let j = 0; j < 3; j++) {
              const u = entry + (j - 1) * 0.41
              const style = [0, 3, 4, 7, 2, 5, 6][foodIndex]
              panel(
                u,
                8.168 + 0.014 * Math.sin(j),
                z - f * 0.451,
                0.394,
                0.587,
                side,
                'venues',
                rect(387 + style * 208, 1743, 202, 302)
              )
            }
            for (const dir of [-1, 1]) {
              const u = center + dir * 0.644
              pole([u, 8.744, z - f * 0.58], [u, 8.31, z - f * 0.58], 0.017, black)
              b.model('Lantern', u, 8.121, z - f * 0.58, 0.942)
            }
          } else {
            box(center, 8.05, z - f * 0.33, 2.19, 0.256, 0.468, trim)
            panel(
              center,
              8.05,
              z - f * 0.579,
              2.13,
              0.229,
              side,
              'retail',
              rect(4 + (id % 2) * 1024, 207 + 216 * (id % 3), 1015, 199)
            )
          }
        }
        for (let level = 0; level < (i < 2 ? 3 : 1); level++) {
          const y = 11.51 + level * 3.36
          panel(
            x,
            y,
            z - f * 0.068,
            4.94,
            3.28,
            side,
            'windows',
            rect(256 * [2, 3, 0, 5][(id + level) % 4] + 5, 86, 246, 122),
            [0.85, 0.78, 0.8]
          )
          for (const p of [-2.46, -1.23, 0, 1.23])
            box(x + p, y, z - f * 0.158, 0.081, 3.38, 0.214, metal, 'steel')
          box(x, y - 1.63, z - f * 0.18, 5, 0.16, 0.3, wall)
        }
        if (i % 2 === (north ? 1 : 0) || i === 0) {
          const face = width - 0.95
          box(x, 9.9, f * face, 0.28, 3.77, 1.138, metal, 'steel')
          for (const dir of [-1, 1])
            panel(
              x + dir * 0.149,
              9.9,
              f * face,
              1.015,
              3.62,
              (dir * Math.PI) / 2,
              'type',
              label(blades[id]),
              bright
            )
          for (const y of [9.25, 11.48]) box(x, y, f * (width - 0.25), 0.118, 0.124, 0.98, bronze, 'steel')
        }
        if (i < 2) {
          // Lighted floor directories at the street corners.
          const px = 15.29 + i * 5
          box(s * px, 12.48, f * 3.94, 0.39, 6.06, 1.15, black)
          for (let j = 0; j < 2; j++)
            sign(
              px - 0.201,
              11.02 + j * 2.925,
              f * 3.94,
              1.071,
              2.884,
              rect(((id + j) % 4) * 512 + 3, 1155, 506, 378),
              bright
            )
        }
      }
      box(s * gate, 9.865, 3.809 * f, 0.65, 8.31, 0.538, enamel)
      for (const dx of [-0.24, 0.24])
        box(s * (gate + dx), 9.841, 3.532 * f, 0.063, 8.21, 0.09, finish, 'steel')
      box(s * gate, 12.15, f * 3.27, 0.787, 2.71, 1.12, black)
      for (let j = 0; j < 6; j++)
        box(
          s * (gate - 0.401),
          11.067 + j * 0.431,
          f * 3.27,
          0.086,
          0.37,
          0.819,
          j % 2 === 0 ? light : 0xcd7544,
          'flat'
        )
      box(s * gate, 9.77, f * 3.48, 0.51, 2.42, 0.229, finish, 'steel')
    }
    // Barrel vault along Shinsaibashi, pitched clerestory on the south side.
    function profile(x, t, dy = 0) {
      return [
        s * x,
        10.7 + dy + (north ? 1.924 * Math.cos((t * Math.PI) / 2) : 1.34 * (1 - Math.abs(t))),
        t * 3.97,
      ]
    }
    const segments = north ? 12 : 4
    for (let j = 0; j < segments; j++) {
      const t = (j * 2) / segments - 1,
        u = ((j + 1) * 2) / segments - 1
      quad([profile(gate, t), profile(70, t), profile(70, u), profile(gate, u)], north ? 0x847970 : 0x9e8265)
      pole(profile(gate, t), profile(70, t), 0.048, metal, 'solid', 5)
      for (let k = 0; k < 19; k++) {
        const x = gate + 2.5 * k
        pole(
          profile(x, t, -0.01),
          profile(x, u, -0.01),
          k === 0 ? 0.16 : 0.064,
          k === 0 ? finish : metal,
          'steel',
          6
        )
      }
    }
    for (const f of [-1, 1]) {
      for (let i = 0; i < 2; i++)
        box(
          s * (gate + 70) * 0.5,
          10.54 - i * 0.17,
          f * (3.19 + i * 0.31),
          70 - gate,
          0.068,
          0.134,
          i ? finish : light,
          i ? 'steel' : 'flat'
        )
      for (let x = gate + 1; x < 68; x += 2.5) {
        box(x * s, 10.18, f * 3.31, 0.391, 0.217, 0.391, black)
        box(x * s, 10.049, f * 3.31, 0.327, 0.065, 0.327, north ? light : cool, 'flat')
      }
    }
    for (let x = gate + 2.5; x < 69; x += 5) {
      const y = north ? 10.95 : 10.84
      for (const f of [-1, 1]) {
        pole(profile(x, f * 0.47), [s * x, y + 0.13, f * 0.52], 0.024, bronze)
        pole([s * x, y, f * 0.51], [s * x, y, 0], 0.055, metal)
        const center = f * 0.479
        box(s * x, y - 0.24, center, 0.339, 0.491, 0.357, north ? light : cool, 'flat')
        for (const h of [0.023, -0.46, -0.519])
          box(s * x, y + h, center, 0.416, 0.069, 0.414, finish, 'steel')
      }
    }
    for (const distance of [gate, gate + 22.5, gate + 42]) {
      box(s * distance, 13.375, 0, 0.664, 2.55, 7.85, enamel)
      box(s * distance, 13.5, 0, 0.913, 3.02, 4.758, finish, 'steel')
      sign(
        distance - 0.47,
        13.486,
        0,
        4.58,
        2.71,
        rect((north ? 0 : 1024) + 4, 4, 1016, 376),
        [1.21, 1.14, 1.02]
      )
      for (const y of [12.11, 14.878]) box(s * (distance - 0.49), y, 0, 0.118, 0.071, 4.738, light, 'flat')
      for (const f of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          box(s * (distance - 0.35), 13.292, f * (2.53 + j * 0.39), 0.096, 2.05, 0.234, light, 'flat')
        }
      }
    }
    box(70.28 * s, 9.37, 0, 0.55, 7.35, 8.52, 0x372433)
    sign(69.995, 8.76, 0, 8, 6, rect(north ? 4 : 631, 422, 619, 409), 0xab9e97, 'kitchens')
    sign(69.98, 10.41, 0, 7.7, 1.33, rect(5, 512, 502, 122))
  }
}
