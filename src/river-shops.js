import {
  shopfront,
  steamMaterial,
  paint,
  wood,
  steel,
  tile,
  lit,
  cloth,
  ceramic,
  brass,
} from './shopfront.js'

const pi = Math.PI,
  black = 0x211a1a,
  oak = 0xba7851,
  walnut = 0x693922,
  ash = 0xf3c28c,
  ivory = 0xfff1ce
const hot = [1.65, 1.16, 0.61],
  cool = [1.26, 1.48, 1.56],
  gold = [1.4, 0.78, 0.26]
const names = [
  'Izakaya',
  'Mini mart',
  'Takoyaki',
  'Sushi',
  'Ramen',
  'Bistro',
  'Dining arcade',
  'Teppanyaki',
  'Souvenirs',
]
const headers = [
  [3, 2, 619, 72],
  [631, 4, 617, 81],
  [5, 320, 615, 97],
  [637, 322, 604, 83],
  [4, 632, 617, 88],
  [632, 634, 616, 76],
  [10, 945, 608, 79],
  [631, 949, 619, 76],
]
const menu = (id) => [256 * id + 3, 1027, 250, 378]
const cell = (id) => [4 + (id % 2) * 627, 4 + Math.floor(id / 2) * 418, 619, 409]
const pack = (id) => [5 + (id % 4) * 312, 5 + [0, 329, 630, 947][id >> 2], 301, [318, 291, 306, 303][id >> 2]]
const poster = (id) => [4 + (id % 2) * 543, 4 + Math.floor(id / 2) * 724, 535, 716]

// The historic front artwork is cut into signboards and menu cards.
// Each room has separate front, seating, serving, kitchen and back-wall layers.
export function buildRiverShops(b, units, occupants) {
  const sequence = Array(names.length).fill(0)
  b.mats.steam = steamMaterial(b.app.shared)
  const rooms = units.map((unit, index) => {
    const { z, side, width } = unit
    const n = Math.floor(z / 9)
    const styles = [0, 5, 2, 3, 4, 1, 7, 0, 6, 4, 5, 1, 3, 7, 2, 0, 4, 3, 1, 5, 6, 7]
    let id = styles[(n + 44 + (side > 0 ? 7 : 0)) % styles.length]
    if (side < 0 && z === -67.5) id = 3
    if (side < 0 && z === -85.5) id = 2
    if (side < 0 && [-58.5, -49.5].includes(z)) id = 8
    if (side > 0) id = { 3: 6, 12: 0, 21.5: 3, 41: 2, 50: 4 }[z] ?? id
    unit.style = names[id]
    unit.id = id
    const seed = (index * 37 + unit.original * 11 + 13) % 101
    const variation = sequence[id]++ % 3
    const retail = id === 1 || id === 8,
      arcade = id === 6,
      stall = id === 2,
      sushi = id === 3
    const depth = arcade ? 9.8 : retail ? 7.45 : stall ? 4.9 : 5.6 + (seed % 4) * 0.42
    const warm = retail ? [1.03, 1.04, 1.13] : sushi ? [1.18, 1.02, 0.84] : [1.19, 0.88, 0.68]
    const room = shopfront(b, unit, depth, warm)
    const { box, picture, drum, turn, glass, shadow } = room
    const W = width / 2
    const beam = retail
      ? 0x536577
      : sushi
        ? 0x74492f
        : id === 4
          ? 0x702625
          : [0x42261a, 0x422728, 0x2a3542][variation]
    const mirror = seed % 2 ? 1 : -1
    const background = [0, 5, 1, 2, 4, 3, 0, 1, 5][id]
    const outer = side * (15 - 0.65)
    const bulb = retail ? cool : hot
    function steam(x, y, d, w, h) {
      const X = side * (15 + d),
        Z = z + x * side,
        Y = y + 2.03
      b.quad(
        [
          [X, Y + h, Z - w / 2],
          [X, Y + h, Z + w / 2],
          [X, Y, Z + w / 2],
          [X, Y, Z - w / 2],
        ],
        hot,
        'steam'
      )
    }
    function pendant(x, y, d, i) {
      drum(x, (3.54 + y) / 2, d, 0.012, 3.54 - y, black, paint, 5)
      drum(x, y + 0.065, d, 0.037, 0.13, black, steel)
      if (sushi || id === 0 || id === 7) {
        const red = !sushi && (i + seed) % 3 === 1
        turn(
          x,
          y,
          d,
          [
            [0.066, 0.012],
            [0.128, -0.036],
            [0.15, -0.235],
            [0.116, -0.35],
            [0.071, -0.386],
            [0, -0.386],
          ],
          red ? [1.39, 0.21, 0.074] : hot,
          lit,
          14
        )
        drum(x, y - 0.398, d, 0.084, 0.041, black)
        drum(x, y + 0.017, d, 0.083, 0.034, black)
        for (let j = 0; j < 8; j++)
          drum(x, y - 0.073 - j * 0.033, d, 0.135 + j * 0.0029, 0.004, red ? 0xb02311 : 0xf4a65c, lit, 12)
      } else {
        turn(
          x,
          y,
          d,
          [
            [0.043, 0],
            [0.092, -0.071],
            [0.189, -0.143],
            [0.194, -0.17],
          ],
          id === 5 ? 0xc98a3e : 0x423023,
          id === 5 ? brass : steel,
          14
        )
        turn(
          x,
          y,
          d,
          [
            [0.189, -0.171],
            [0.16, -0.189],
            [0.048, -0.19],
            [0.057, -0.246],
            [0.029, -0.275],
            [0, -0.276],
          ],
          hot,
          lit,
          14
        )
      }
    }
    function lightbox(x, y, d, w, h, src, key = 'shops', k = 1.1) {
      box(x, y, d, w + 0.056, h + 0.056, 0.072, black)
      picture(key, src, x, y, d - 0.039, w, h, 0, [k, k, k])
    }
    function stool(x, d, back = true) {
      shadow(x, d, 1.08, 1.1)
      if (!back) {
        drum(x, 0.054, d, 0.216, 0.073, black, steel, 14)
        drum(x, 0.331, d, 0.047, 0.54, 0x634a43, steel, 10)
        drum(x, 0.236, d, 0.168, 0.022, 0xa99b7b, brass)
        drum(x, 0.579, d, 0.23, 0.099, id === 4 ? 0xbd3124 : 0x49281c, ceramic, 16)
        return
      }
      box(x, 0.594, d, 0.437, 0.083, 0.409, id === 4 ? 0x99231a : 0x5b3226, ceramic)
      box(x, 0.531, d, 0.415, 0.048, 0.394, oak, wood)
      for (const a of [-1, 1]) {
        for (const q of [-1, 1]) box(x + a * 0.167, 0.284, d + q * 0.149, 0.038, 0.568, 0.041, walnut, wood)
        box(x + a * 0.177, 0.779, d - 0.176, 0.039, 0.547, 0.041, oak, wood)
      }
      box(x, 1.002, d - 0.179, 0.403, 0.117, 0.039, oak, wood)
      box(x, 0.224, d - 0.157, 0.364, 0.026, 0.031, 0xc7a777, brass)
    }
    function place(x, d, name, action, turn, seat) {
      occupants.push({
        x: side * (15 + d),
        y: 2.035,
        z: z + side * x,
        yaw: (side * pi) / 2 + turn,
        name,
        action,
        room: index,
        seat,
      })
      shadow(x, d, 0.86, 0.77, 0.62)
    }
    function diner(x, d, turn = 0) {
      const guests = ['street', 'bomber', 'shoulderbag', 'student', 'jacket', 'worker', 'grandpa', 'hood']
      const name = guests[(seed + occupants.length * 3) % guests.length]
      place(x, d, name, 'dine', turn, 0.63)
    }
    function cook(x, d, i) {
      const staff = ['sushi', 'chef', 'ladle', 'barista']
      place(x, d, staff[i], 'cook', pi + 0.32 * Math.sin(x * 2 + seed))
    }
    function bottle(x, y, d, i, scale = 1) {
      const colors = [0x594021, 0x153228, 0x39201d, 0x6f3c14, 0x253737]
      const r = 0.043 * scale,
        h = 0.31 * scale
      turn(
        x,
        y,
        d,
        [
          [r, 0],
          [r, h * 0.59],
          [r * 0.4, h * 0.72],
          [r * 0.4, h],
        ],
        colors[i % 5],
        ceramic,
        7
      )
      drum(
        x,
        y + h * 0.345,
        d,
        r * 1.02,
        h * 0.36,
        [0xefe6cc, 0xd39555, 0xb13727, 0xe3bc79, 0xffe9bd][i % 5],
        paint,
        7
      )
      drum(x, y + h, d, r * 0.5, 0.034, i % 2 ? black : 0xc19651, brass, 7)
    }
    function dish(x, y, d, i) {
      const ramen = id === 4 || id === 0
      turn(
        x,
        y,
        d,
        ramen
          ? [
              [0.056, 0],
              [0.126, 0.088],
              [0.126, 0.102],
              [0.118, 0.099],
              [0.113, 0.076],
              [0, 0.076],
            ]
          : [
              [0.056, 0],
              [0.132, 0.02],
              [0.128, 0.031],
              [0.107, 0.015],
              [0, 0.015],
            ],
        ramen && i % 2 ? 0xc02f1b : ivory,
        ceramic,
        12
      )
      if (ramen) drum(x, y + 0.079, d, 0.113, 0.009, 0xb87829, paint)
      for (const a of [-1, 1])
        box(x + 0.012 * a, y + (ramen ? 0.11 : 0.036), d + 0.015, 0.006, 0.006, 0.253, 0xdda768, wood)
      drum(x + 0.211, y + 0.061, d + 0.078, 0.043, 0.122, 0xf7b440, ceramic)
      drum(x + 0.211, y + 0.126, d + 0.078, 0.044, 0.023, 0xffeed3, ceramic)
    }
    function windowScreen(x, w, opaque = false) {
      for (const t of [-1, 1]) box(x + t * w * 0.5, 1.303, 0.023, 0.087, 2.6, 0.136, beam, wood)
      if (opaque) box(x, 1.294, 0.09, w, 2.585, 0.121, black)
      const bars = Math.floor(w / 0.115)
      for (let i = 0; i < bars; i++)
        box(x - w * 0.5 + ((i + 0.5) * w) / bars, 1.336, -0.032, 0.044, 2.623, 0.078, beam, wood)
    }
    // Continuous foundation, returns and reveals under the upper floors.
    box(
      0,
      -0.016,
      depth / 2 - 0.08,
      width,
      0.052,
      depth + 0.19,
      retail ? 0xd0cbc8 : arcade ? 0x99785a : 0x785442,
      tile
    )
    box(0, 3.585, depth / 2, width, 0.142, depth + 0.12, retail ? 0xf0f2f3 : 0x64432e, wood)
    box(0, 3.621, 0.32, width, 0.118, 2.45, black)
    box(0, 1.79, depth, width, 3.58, 0.106, walnut, wood)
    for (const q of [-1, 1]) {
      box(q * (W - 0.066), 1.805, depth / 2, 0.135, 3.61, depth + 0.09, retail ? 0xc6bfb5 : 0x9c6646, wood)
      box(q * (W - 0.108), 1.798, -0.06, 0.22, 3.598, 0.29, beam, wood)
      for (let j = 1; j < depth; j += 1.34) box(q * (W - 0.16), 1.716, j, 0.086, 3.43, 0.097, beam, wood)
      box(q * (W - 0.16), 0.414, depth * 0.5, 0.11, 0.782, depth, beam, wood)
      box(q * (W - 0.19), 0.853, depth * 0.5, 0.066, 0.045, depth, oak, wood)
      if (!arcade)
        picture(
          'kitchens',
          id === 1 ? [632, 954, 608, 287] : cell(background),
          q * (W - 0.172),
          1.974,
          depth * 0.56,
          depth * 0.744,
          2.204,
          (-q * pi) / 2,
          [0.76, 0.71, 0.68]
        )
    }
    box(0, 3.1, -0.063, width - 0.073, 1.057, 0.32, beam, wood)
    box(0, 2.556, -0.108, width, 0.091, 0.454, black)
    box(0, 0.051, -0.065, width, 0.073, 0.36, 0x685352, steel)
    if (id === 8) {
      for (let i = -1; i <= 1; i++) {
        const x = i * width * 0.301
        lightbox(
          x,
          3.091,
          -0.28,
          2.525,
          0.901,
          [387 + 336 * ((i + 2 + variation) % 3), 1555, 330, 140],
          'venues'
        )
      }
    } else if ((variation !== 0 || arcade) && !(side > 0 && [21.5, 41, 50].includes(z))) {
      picture(
        'venues',
        [1024 * (variation % 2) + 2, 128 * id + 2, 1020, 124],
        0,
        3.102,
        -0.232,
        width - 0.251,
        0.94,
        0,
        [1.19, 1.13, 1.04]
      )
    } else {
      const span = id === 3 ? width * 0.78 : width - 0.32
      picture(
        'shops',
        headers[id],
        0,
        3.102,
        -0.232,
        span,
        0.94,
        0,
        retail ? [1.07, 1.14, 1.2] : [1.24, 1.19, 1.09]
      )
    }
    const awning = stall || id === 0 || id === 4 || id === 7
    const canopy =
      Math.abs(z) > 11 &&
      Math.abs(z) < 113 &&
      ((id === 5 && variation !== 2) ||
        (stall && variation === 1) ||
        id === 7 ||
        ((id === 4 || id === 0 || id === 8) && variation !== 0))
    if (canopy) shopCanopy(b, unit, variation)
    if (!retail && !arcade && Math.abs(z) > 17 && Math.abs(z) < 105 && variation !== 1)
      menuStand(b, unit, mirror)
    const overhang = !canopy && awning ? 0.863 : 0.402
    box(0, 2.598, -overhang / 2, width, 0.103, overhang, beam, wood)
    box(0, 2.54, -overhang + 0.081, width - 0.24, 0.018, 0.042, retail ? cool : gold, lit)
    for (let i = -1; i <= 1; i++) {
      const x = i * width * 0.342
      box(x, 3.599, -0.352, 0.038, 0.052, 0.442, black)
      box(x, 3.542, -0.532, 0.196, 0.082, 0.166, black, steel)
      box(x, 3.493, -0.538, 0.157, 0.024, 0.115, bulb, lit)
    }
    if (awning || sushi) {
      for (const q of [-1, 1]) {
        const x = q * (W - 0.55)
        if (Math.abs(z + side * x) < 5.86) continue
        b.model('Lantern', outer, 4.245, z + side * x, 1.21)
        picture(
          'venues',
          [1408 + [0, 2, 3, 4, 7].indexOf(id) * 128, 1409, 128, 326],
          x,
          2.215,
          -0.86,
          0.224,
          0.411,
          0,
          0xffffff,
          0.027
        )
        drum(x, 2.493, -0.65, 0.015, 0.185, black)
      }
    }
    for (let i = 0; i < 2; i++) {
      const x = width * (i ? 0.255 : -0.255)
      picture(
        'kitchens',
        id === 1 ? [632, 954, 608, 287] : cell(background),
        x,
        1.886,
        depth - 0.062,
        width * 0.503,
        2.803,
        0,
        [1.08, 1.02, 0.99]
      )
    }
    if (!arcade) {
      box(0, 0.465, depth - 0.397, width - 0.25, 0.929, 0.675, beam, wood)
      box(0, 0.951, depth - 0.415, width - 0.25, 0.061, 0.722, retail ? ivory : oak, wood)
    }
    box(0, 3.205, depth - 0.19, width - 0.27, 0.114, 0.28, hot, lit)
    if (!retail && !arcade) {
      // Projecting kitchen pass and a hanging split curtain
      // interrupt the seam between the two rear-wall sections.
      const widthOfPass = stall ? 1.045 : 1.28
      box(0, 1.894, depth - 0.149, widthOfPass + 0.087, 1.908, 0.14, beam, wood)
      box(0, 1.875, depth - 0.247, widthOfPass - 0.116, 1.754, 0.079, 0x211617)
      for (const s of [-1, 1]) {
        picture(
          'venues',
          [384 + id * 208 + 3, 1743, 202, 302],
          s * widthOfPass * 0.24,
          2.253,
          depth - 0.321,
          widthOfPass * 0.444,
          1.027,
          0,
          [0.84, 0.78, 0.71],
          0.033
        )
      }
      box(0, 2.833, depth - 0.269, widthOfPass + 0.135, 0.084, 0.232, walnut, wood)
      box(0, 2.78, depth - 0.334, widthOfPass - 0.08, 0.026, 0.108, hot, lit)
    }
    const edge = (W - 0.922) * mirror
    if (!retail && !arcade) {
      windowScreen(edge, 1.37, true)
      const illustrated = sushi || id === 7 || stall
      if (id !== 4)
        lightbox(
          edge,
          illustrated ? 1.41 : 1.271,
          -0.155,
          1.012,
          illustrated ? 1.285 : 1.57,
          menu(id),
          'venues',
          0.91
        )
      if (illustrated)
        lightbox(edge, 0.512, -0.174, 1.013, 0.444, cell(sushi ? 5 : stall ? 0 : 4), 'dishes', 0.94)
      if (!stall) {
        const door = -mirror * (W - 1.032)
        windowScreen(door, 1.394, sushi)
        box(door, 1.118, -0.149, 0.039, 0.52, 0.055, 0xdb994e, brass)
        for (const q of [-1, 1]) box(door, 0.228 + q * 0.16, -0.113, 1.34, 0.052, 0.036, beam, wood)
      }
      if (awning || sushi) {
        const src =
          id === 0
            ? [238, 94, 295, 59]
            : sushi
              ? [743, 432, 97, 52]
              : id === 7
                ? [775, 1046, 351, 62]
                : id === 4
                  ? [139, 726, 285, 45]
                  : null
        if (src) {
          const w = sushi ? 1.76 : width * 0.538
          const mid = sushi ? -mirror * (W - 1.063) : 0
          const count = sushi ? 3 : 5
          for (let i = 0; i < count; i++) {
            const x = mid + w * ((i + 0.5) / count - 0.5)
            picture(
              'shops',
              [src[0] + (i * src[2]) / count, src[1], src[2] / count, src[3]],
              x,
              2.287,
              -0.237,
              w / count - 0.024,
              0.515,
              0,
              [1.19, 1.15, 1.12],
              0.041
            )
          }
        }
      }
    }
    if (!stall) {
      glass(0, 1.286, 0.047, width - 0.344, 2.483)
      box(0, 0.157, 0.018, width - 0.25, 0.251, 0.134, beam, wood)
      if (!retail && !arcade) box(0, 0.313, 0.024, width - 0.32, 0.199, 0.12, beam, wood)
      const count = Math.max(4, Math.round(width / 1.56))
      for (let i = 1; i < count; i++) {
        if (arcade && i === count / 2) continue
        const x = width * (i / count - 0.5)
        box(x, 1.292, -0.02, 0.065, 2.491, 0.096, beam, retail ? steel : wood)
      }
    }
    if (arcade) passage()
    else if (retail) shop()
    else if (stall) takeaway()
    else restaurant()
    const end = room.coarse()
    if (!arcade && !retail) details()
    if (retail) goods()
    return room.finish(end)

    function restaurant() {
      const counter = id === 5 ? 3.704 : id === 7 ? 3.48 : sushi ? 2.486 : 2.14 + (seed % 3) * 0.212
      const w = width - 1.097
      box(0, 0.508, counter, w, 0.965, 0.699, walnut, wood)
      box(0, 0.997, counter, w + 0.119, 0.089, 0.906, sushi ? ash : id === 5 ? 0x7f4631 : oak, wood)
      box(0, 0.912, counter - 0.39, w, 0.022, 0.056, gold, lit)
      box(0, 1.087, counter + 0.344, w, 0.121, 0.16, oak, wood)
      box(0, 0.33, counter - 0.543, w, 0.031, 0.044, 0xbf975b, brass)
      const count = Math.floor(w / 0.84)
      for (let i = 0; i < count; i++) {
        const x = ((i + 0.5) / count - 0.5) * w
        stool(x, counter - 0.866, id !== 4)
        if ((i + seed) % 3 === 0 || (i + seed) % 5 === 0)
          diner(x, counter - 0.866, 0.105 * Math.sin(i + seed))
        if (id === 7) box(x, 1.048, counter, 0.571, 0.014, 0.363, 0x51494a, steel)
        if (sushi) box(x, 1.161, counter + 0.326, 0.78, 0.137, 0.236, 0xd2d6cc, steel)
      }
      for (let i = 0; i < 2; i++) {
        const x = (i - 0.5) * w * 0.405 + mirror * 0.309
        cook(x, counter + 0.756, i === 0 ? [3, 1, 1, 0, 2, 3, 3, 1][id] : [1, 3, 0, 3, 1, 1, 3, 2][id])
      }
      for (let x = -Math.floor((W - 0.43) / 2) * 2; x < W - 0.43; x += 2) {
        pendant(x, 2.43, counter - 0.132, Math.round(x * 0.5))
        pendant(x + 0.22, 2.935, depth - 1.31, 2)
      }
      if (id === 5) {
        // Round brass tables with upholstered chairs and votives.
        for (let i = -1; i <= 1; i++) {
          const x = i * width * 0.259 + 0.127 * mirror,
            d = 1.315 + 0.247 * ((seed + i) % 2)
          shadow(x, d, 1.84, 1.62)
          drum(x, 0.039, d, 0.31, 0.065, black, steel, 20)
          drum(x, 0.402, d, 0.055, 0.748, oak, brass, 12)
          drum(x, 0.796, d, 0.553, 0.079, oak, brass, 24)
          drum(x, 0.837, d, 0.543, 0.017, 0x641f24, cloth, 24)
          for (let s of [-1, 1]) {
            stool(x + s * 0.359, d - 0.527)
            if ((seed + 3 * i + s) % 4 !== 0 && (i !== 0 || s === mirror))
              diner(x + s * 0.359, d - 0.527, s * 0.36)
            dish(x + s * 0.271, 0.849, d - 0.091, 1)
          }
          bottle(x + 0.193, 0.852, d + 0.231, seed + i + 1, 1.08)
          drum(x - 0.072, 0.933, d + 0.213, 0.048, 0.168, hot, lit)
          pendant(x, 2.326, d, 1)
        }
      }
      if (id === 7) {
        for (let f of [-1, 1]) {
          const x = f * width * (0.16 + variation * 0.016)
          shadow(x, 1.285, 2.33, 1.72)
          box(x, 0.403, 1.285, 0.097, 0.805, 0.154, black, steel)
          box(x, 0.809, 1.285, 1.621, 0.076, 0.853, oak, wood)
          box(x, 0.86, 1.285, 0.724, 0.031, 0.416, 0x363637, steel)
          for (let q of [-1, 1]) stool(x + 0.313 * q, 0.624, false)
          diner(x + f * 0.304, 0.627, f * 0.16)
          dish(x + 0.514, 0.85, 1.197, 1)
          bottle(x - 0.474, 0.856, 1.448, seed, 1.16)
          drum(x, 0.91, 1.285, 0.153, 0.062, 0xb65d22, ceramic, 16)
          steam(x, 0.936, 1.285, 0.73, 1.07)
          drum(x, 2.857, 1.343, 0.114, 1.305, 0x726155, steel)
          turn(
            x,
            2.28,
            1.343,
            [
              [0.106, 0],
              [0.259, -0.152],
              [0.261, -0.19],
            ],
            0xa58263,
            steel
          )
          drum(x, 2.082, 1.343, 0.205, 0.018, hot, lit, 18)
        }
      }
      if (id === 4) {
        const X = mirror * (W - 0.903)
        box(X, 1.008, -0.414, 1.055, 1.928, 0.51, 0xe4e0c9, steel)
        picture('venues', [2, 1411, 380, 634], X, 1.018, -0.679, 0.963, 1.824)
        box(X, 0.357, -0.71, 0.76, 0.057, 0.106, black, steel)
        box(X, 0.24, -0.697, 0.74, 0.058, 0.063, black)
        for (let k = 0; k < 6; k++) box(X, 1.335 - 0.164 * k, -0.693, 0.845, 0.012, 0.026, 0x5d5344, steel)
        lightbox(-X, 1.225, -0.213, 0.831, 1.373, menu(id), 'venues', 0.909)
        lightbox(-X, 0.471, -0.236, 0.834, 0.393, cell(3), 'dishes')
      }
      if (id === 0) {
        for (let j = 0; j < 6; j++) {
          const x = mirror * (W - 0.462 - j * 0.346)
          picture(
            'shops',
            [75 + (j % 5) * 27, 101, 23, 68],
            x,
            2.025,
            -0.284,
            0.278,
            0.724,
            0,
            [1.13, 0.99, 0.91]
          )
        }
      }
      unit.counter = counter
    }
    function takeaway() {
      const w = width - 1.985
      const x = -mirror * 0.642
      box(0, 0.545, 0.318, width - 0.16, 1.058, 0.626, 0x392528, wood)
      box(x, 1.064, 0.243, w + 0.46, 0.074, 0.957, 0xb2a194, steel)
      box(x, 0.976, -0.118, w + 0.469, 0.034, 0.055, hot, lit)
      for (let i = -1; i <= 1; i++) {
        const X = x + i * 1.493
        lightbox(X, 0.55, -0.073, 1.412, 0.786, cell(i + 1), 'dishes', 0.96)
        picture(
          'venues',
          [387 + (i + 1) * 336, 1411, 330, 138],
          X,
          0.824,
          -0.115,
          1.413,
          0.245,
          0,
          [0.91, 0.9, 0.87]
        )
        box(X, 1.147, 0.238, 1.35, 0.106, 0.67, 0x38302e, steel)
        for (const q of [-1, 1]) steam(X + q * 0.297, 1.222, 0.124, 0.957, 0.742 + q * 0.136)
        box(X, 2.553, 1.138, 1.478, 0.396, 1.58, 0x8b7166, steel)
        box(X, 2.321, 0.609, 1.276, 0.038, 0.142, hot, lit)
        pendant(X + 0.427, 2.263, 0.059, i)
        if (i !== 0) cook(X, 1.015, i < 0 ? 0 : 2)
      }
      cook(x + 0.193, 2.53, 1)
      for (const s of [-1, 1]) {
        const X = x + s * (w * 0.5 - 0.15)
        box(X, 1.786, 0.039, 0.083, 1.353, 0.107, black, steel)
        for (let k = 0; k < 5; k++)
          box(X - s * 0.403, 1.143 + k * 0.042, 0.118, 0.488, 0.041, 0.257, ivory, ceramic)
      }
    }
    function details() {
      const D = unit.counter
      if (stall) {
        for (let j = -1; j <= 1; j++) {
          const x = -mirror * 0.642 + j * 1.493
          for (let i = -5; i <= 5; i++)
            for (let k = 0; k < 5; k++) {
              if ((k + 13 * i + j) % 7 === 0) continue
              turn(
                x + i * 0.112,
                1.2,
                -0.005 + k * 0.115,
                [
                  [0.046, 0],
                  [0.039, 0.027],
                  [0.026, 0.043],
                  [0, 0.048],
                ],
                (i * k + seed) % 3 === 1 ? 0xb35322 : 0xde8b2a,
                ceramic,
                7
              )
            }
        }
      } else {
        const count = Math.floor((width - 1.097) / 0.84)
        for (let i = 0; i < count; i++) {
          const x = ((i + 0.5) / count - 0.5) * (width - 1.097)
          if ((i + seed) % 4 !== 1) dish(x, 1.043, D - 0.149, i)
          if (id === 4 && (i + seed) % 4 === 0) steam(x, 1.147, D - 0.149, 0.589, 0.688)
          if (i % 2 === 0) {
            bottle(x - 0.226, 1.049, D + 0.086, i, 0.68)
            drum(x - 0.088, 1.112, D + 0.134, 0.047, 0.134, 0xb93419, ceramic)
            for (let k = 0; k < 5; k++)
              drum(x - 0.116 + k * 0.014, 1.25, D + 0.135, 0.005, 0.189, ivory, wood, 4)
          }
          if (sushi)
            for (let k = -1; k <= 1; k++) {
              box(x + k * 0.183, 1.243, D + 0.298, 0.133, 0.04, 0.1, ivory, ceramic)
              box(
                x + k * 0.183,
                1.27,
                D + 0.298,
                0.146,
                0.023,
                0.092,
                [0xed8066, 0xe3c58d, 0xc04a40][k + 1],
                ceramic
              )
            }
          for (let k = -2; k <= 2; k++) box(x + 0.148 * k, 0.492, D - 0.355, 0.034, 0.851, 0.031, oak, wood)
        }
      }
      for (let j = -1; j <= 1; j++) {
        const x = j * width * 0.267
        box(x, 1.763, depth - 0.288, 1.87, 0.066, 0.339, walnut, wood)
        for (let k = 0; k < 9; k++) {
          const X = x + (k - 4) * 0.186
          if (id === 4 || stall || sushi) drum(X, 1.833, depth - 0.276, 0.079, 0.077, ivory, ceramic, 8)
          else bottle(X, 1.801, depth - 0.334, (k + seed) % 5, 0.83 + 0.16 * (k % 3))
        }
      }
    }
    function passage() {
      const mid = 1.743
      for (const q of [-1, 1]) {
        box(q * ((W + mid) * 0.5), 1.702, 0.115, W - mid, 3.4, 0.174, 0x343034, tile)
        lightbox(q * (mid + 0.955), 1.523, -0.03, 1.304, 1.946, menu(q < 0 ? 6 : 1), 'venues', 0.92)
        for (let i = 0; i < 4; i++) {
          const d = 1.1 + i * 2.171
          const key = (i + seed + (q > 0 ? 0 : 3)) % 6
          picture('kitchens', cell(key), q * (mid + 0.693), 1.48, d, 2.135, 2.86, (-q * pi) / 2)
          box(q * mid, 1.521, d + 0.966, 0.155, 3.04, 0.169, beam, wood)
          box(q * mid, 1.183, d - 0.732, 0.102, 2.28, 0.067, beam, wood)
          box(q * (mid - 0.18), 2.177, d + 0.194, 0.491, 0.869, 0.122, black)
          for (let f of [-1, 1])
            picture(
              'type',
              [(key + 2) * 128 + 3, 6, 122, 756],
              q * (mid - 0.18),
              2.177,
              d + 0.194 + 0.067 * f,
              0.466,
              0.844,
              f === 1 ? pi : 0
            )
          box(q * mid, 0.353, d, 0.148, 0.704, 2.15, beam, wood)
          box(q * mid, 0.728, d, 0.211, 0.048, 2.15, oak, wood)
          if (i % 2 === 0) {
            box(q * (mid - 0.078), 1.054, d + 0.398, 0.086, 0.54, 0.394, black)
            picture(
              'dishes',
              cell((key + i) % 6),
              q * (mid - 0.126),
              1.054,
              d + 0.398,
              0.373,
              0.516,
              (-q * pi) / 2
            )
          }
          box(q * mid, 2.811, d, 0.13, 0.677, 2.15, beam, wood)
          pendant(q * 1.269, 2.601, d - 0.47, i)
        }
      }
      for (let i = 0; i < 5; i++) {
        box(0, 3.187, 0.773 + i * 1.88, 3.532, 0.35, 0.146, walnut, wood)
        box(0, 2.993, 0.773 + i * 1.88, 1.263, 0.036, 0.171, hot, lit)
      }
      picture('shops', [254, 1043, 183, 192], 0, 1.48, depth - 0.12, 3.513, 2.96)
      place(-0.35, 6.64, 'parka', 'talk', 2.35)
      place(-1.027, 6.04, 'grandpa', 'talk', -0.9)
      box(0, 2.797, 0.036, 2.5, 0.411, 0.128, black)
      picture('type', [1027, 1924, 1018, 120], 0, 2.797, -0.039, 2.433, 0.351)
    }
    function shop() {
      for (let i = -2; i <= 2; i++)
        for (let j = 0; j < 3; j++) {
          const x = (i * (width - 0.965)) / 5,
            d = 1.311 + j * 2.27
          box(x, 3.333, d, 0.206, 0.13, 2.16, 0x9b9eaa)
          box(x, 3.248, d, 0.174, 0.042, 2.127, cool, lit)
        }
      for (const q of [-1, 1]) {
        const x = q * width * 0.297
        if (id === 1) {
          box(x, 1.144, 0.073, 2.726, 0.07, 0.063, 0x13b8a7, lit)
          lightbox(
            x + 0.906 * q,
            1.64,
            0.004,
            0.774,
            1.041,
            poster(q === 1 ? seed % 2 : 2 + (seed % 2)),
            'posters'
          )
        }
        box(x, 1.034, depth - 1.002, 2.747, 2.04, 0.226, 0xd1d4c6, steel)
        for (let i = 0; i < 2; i++)
          picture(
            'kitchens',
            id === 1 ? [632, 954, 608, 287] : cell(5),
            x + (i - 0.5) * 1.343,
            1.068,
            depth - 1.123,
            1.34,
            1.976
          )
      }
      for (const s of [-1, 1]) box(s * 1.06, 1.259, 0.026, 0.062, 2.497, 0.085, 0x75838b, steel)
      for (const x of [-0.531, 0.531]) {
        box(x, 0.989, -0.024, 0.987, 0.107, 0.056, id === 8 ? 0xe53017 : 0x1276ae, lit)
        box(x, 1.103, -0.024, 0.987, 0.061, 0.046, id === 8 ? 0xffcf2e : 0x02b47a, lit)
      }
      for (const q of [-1, 1]) {
        const x = q * width * 0.252
        if (id === 8) giftStand(x)
        for (let j = id === 8 ? 1 : 0; j < 2; j++) {
          const d = 1.37 + 2.527 * j
          shadow(x, d, 3.36, 2.337, 0.93)
          box(x, 0.812, d, 1.54, 1.524, 0.554, 0x64594e)
          for (let s of [-1, 1]) {
            box(x + s * 0.76, 0.827, d, 0.055, 1.55, 0.948, 0xbab6a4, steel)
            picture('kitchens', [642, 943, 299, 292], x + s * 0.791, 0.838, d, 0.87, 1.437, (s * pi) / 2)
          }
          for (let i = 0; i < 6; i++) {
            box(x, 0.114 + i * 0.261, d, 1.514, 0.04, 0.919, 0xf9e8d7, steel)
            box(x, 0.135 + i * 0.261, d - 0.463, 1.54, 0.049, 0.035, 0x34333a)
          }
          picture('kitchens', cell(5), x, 0.831, d - 0.281, 1.512, 1.479)
        }
      }
      if (id === 8) {
        box(0, 0.934, 5.235, 2.17, 1.821, 0.432, 0x30252b)
        picture('kitchens', cell(5), 0, 0.934, 4.997, 2.16, 1.791)
      } else {
        // Refrigerated drinks behind the central aisle.
        box(0, 1.222, 5.446, 3.261, 2.432, 0.586, 0x253042, steel)
        lightbox(0, 2.224, 5.009, 3.23, 0.441, [1028, 855, 1015, 199], 'retail')
        for (let i = -1; i <= 1; i++) {
          const x = i * 1.07
          for (let r = 0; r < 6; r++) {
            const y = 0.201 + 0.298 * r
            box(x, y, 5.023, 1.06, 0.057, 0.288, 0xc3d6da, steel)
            box(x, y + 0.035, 4.926, 0.981, 0.014, 0.032, cool, lit)
            for (let j = -3; j <= 3; j++) {
              picture(
                'products',
                pack(8 + ((i + r + Math.abs(j) + seed + 4) % 4)),
                x + j * 0.139,
                y + 0.158,
                4.958,
                0.121,
                0.233,
                0,
                [1.11, 1.22, 1.23],
                0.025
              )
            }
          }
          for (let s of [-1, 1]) box(x + s * 0.515, 1.055, 4.852, 0.043, 1.903, 0.146, 0x363745, steel)
          box(x + 0.446, 1.06, 4.744, 0.033, 0.577, 0.057, black, steel)
        }
      }
      for (let i = -1; i <= 1; i++) {
        const x = i * width * 0.267
        if (id === 8) {
          if (i === 0)
            lightbox(x, 2.26, 1.435, 1.473, 0.52, [387 + 336 * (seed % 3), 1555, 330, 140], 'venues')
          else
            lightbox(
              x,
              2.26,
              1.435,
              1.473,
              0.52,
              i > 0 ? [170, 482, 316, 120] : [11, 614, 301, 102],
              'market'
            )
        } else
          lightbox(x, 2.33, 1.249, 1.364, 0.273, [4 + i * i * 1024, 207 + 216 * (i + 1), 1015, 199], 'retail')
      }
      place(0.804 * mirror, 2.56, ['pleats', 'coat', 'sweater'][variation], 'browse', -mirror * 1.18)
      place(-0.687 * mirror, 4.23, ['worker', 'hood', 'grandma'][variation], 'browse', mirror * 1.54)
    }
    function giftStand(x) {
      shadow(x, 1.21, 3.995, 2.128)
      box(x, 0.391, 1.12, 1.952, 0.766, 1.265, 0x461514, wood)
      box(x, 0.756, 1.12, 2, 0.058, 1.32, 0xa51614, ceramic)
      box(x, 0.714, 0.46, 2, 0.021, 0.042, gold, lit)
      box(x, 0.93, 1.385, 1.911, 0.297, 0.644, walnut, wood)
      box(x, 1.079, 1.385, 1.964, 0.043, 0.682, 0xc6281f, ceramic)
      // Ceramic beckoning cats along the top of a lacquered display.
      for (let i = -1; i <= 1; i++) {
        const X = x + i * 0.562,
          d = 1.283
        const color = (i + variation) % 2 === 0 ? ivory : 0xefaf43
        turn(
          X,
          1.1,
          d,
          [
            [0.141, 0],
            [0.161, 0.03],
            [0.17, 0.097],
            [0.155, 0.18],
            [0.108, 0.244],
            [0.149, 0.27],
            [0.173, 0.313],
            [0.18, 0.366],
            [0.167, 0.403],
            [0.128, 0.448],
            [0.079, 0.472],
            [0, 0.481],
          ],
          color,
          ceramic,
          20
        )
        drum(X, 1.342, d, 0.146, 0.034, 0xc32718, ceramic, 16)
        for (const q of [-1, 1]) {
          turn(
            X + q * 0.103,
            1.508,
            d,
            [
              [0.071, 0],
              [0.017, 0.118],
              [0, 0.123],
            ],
            color,
            ceramic
          )
          turn(
            X + q * 0.062,
            1.476,
            d - 0.162,
            [
              [0.004, -0.018],
              [0.016, -0.01],
              [0.018, 0.005],
              [0.009, 0.019],
              [0, 0.02],
            ],
            black,
            paint
          )
          for (let k = 0; k < 3; k++)
            box(X + 0.114 * q, 1.438 + 0.014 * k, d - 0.139, 0.045, 0.004, 0.014, black)
          drum(X + q * 0.091, 1.141, d - 0.12, 0.068, 0.08, color, ceramic)
        }
        drum(X, 1.438, d - 0.18, 0.018, 0.02, 0xa01119)
        drum(X, 1.311, d - 0.148, 0.047, 0.054, 0xfac249, brass)
        const paw = X + 0.191 * Math.sign(x)
        turn(
          paw,
          1.216,
          d - 0.042,
          [
            [0.038, 0],
            [0.049, 0.217],
            [0.055, 0.267],
            [0.032, 0.31],
            [0, 0.316],
          ],
          color,
          ceramic
        )
        drum(paw, 1.427, d - 0.042, 0.055, 0.031, 0xcf2716)
      }
      for (let i = -2; i <= 2; i++) {
        const X = x + i * 0.366
        for (let j = 0; j < 2 + ((seed + i) % 2); j++) {
          const y = 0.843 + j * 0.12
          box(
            X,
            y,
            0.769,
            0.344,
            0.108,
            0.382,
            [0xbc2424, 0xf1c47e, 0x114d41, 0x182b4e][(seed + i + j + 4) % 4]
          )
          box(X, y + 0.039, 0.769, 0.352, 0.023, 0.39, 0xf2b451, brass)
          box(X - 0.082, y, 0.769, 0.048, 0.119, 0.398, ivory)
          picture('market', [173, 482, 302, 113], X + 0.071, y - 0.004, 0.576, 0.174, 0.066)
        }
      }
    }
    function goods() {
      for (const q of [-1, 1])
        for (let j = id === 8 ? 1 : 0; j < 2; j++)
          for (let row = 0; row < 6; row++) {
            const d = 1.37 + 2.527 * j
            const x = q * width * 0.252
            const y = 0.134 + row * 0.261
            for (let i = 0; i < 9; i++) {
              const X = x + (i - 4) * 0.164,
                id = (seed + Math.floor(i / 3) + row * 7 + j + (q > 0 ? 5 : 0)) % 16
              const h = 0.18 + (id % 3) * 0.023
              box(X, y + h / 2, d - 0.36, 0.146, h, 0.138, [0x9e2921, 0x4c8733, 0xe29826, 0xb76d53][id % 4])
              picture('products', pack(id), X, y + h / 2, d - 0.432, 0.145, h)
              if (i % 3 === 1)
                picture(
                  'retail',
                  [5 + 256 * (id % 8), 1074 + Math.floor(id / 8) * 128, 244, 121],
                  X,
                  y,
                  d - 0.483,
                  0.149,
                  0.067
                )
            }
          }
    }
  })
  return (camera) => {
    for (const mesh of rooms) {
      const d = Math.hypot(camera.position.z - mesh.position.z, camera.position.x - mesh.position.x)
      mesh.geometry.setDrawRange(0, d > 35 ? mesh.userData.shop.simpleCount : Infinity)
    }
  }
}

// Project a fabric awning from the fascia. The folded hem and cantilever
// braces are visible from the lower deck, especially along the row of shops.
function shopCanopy(b, { side: s, z, width, id }, variation) {
  const { box, pole, quad } = b
  const striped = id === 5 || id === 8
  const dye = id === 7 ? 0x29294d : id === 8 ? 0x195462 : id === 0 ? 0x4a313c : 0xb32521
  const span = width - (striped ? 0.24 : 1.69)
  const count = Math.ceil(span / 0.38) * 2 + 1
  const depth = 1.35 + variation * 0.154
  const lip = 4.39 - 0.062 * variation
  const pt = (d, y, u) => [s * (15 - d), y, z + s * u]
  const bar = (a, b, r = 0.031) => pole(pt(...a), pt(...b), r, 0x726055, 'steel', 5)
  const a = span / 2
  for (let j = 0; j < count; j++) {
    const u = span * (j / count - 0.5),
      v = u + span / count
    const color = striped && j % 2 ? 0xf7dbb1 : dye
    quad([pt(0.237, 4.669, u), pt(0.237, 4.669, v), pt(depth, lip, v), pt(depth, lip, u)], color)
    const hem = lip - (striped ? 0.132 : 0.189)
    quad([pt(depth, lip, u), pt(depth, lip, v), pt(depth, hem, v), pt(depth, hem, u)], color)
    if (striped) {
      quad(
        [
          pt(depth, hem, u),
          pt(depth, hem, v),
          pt(depth, hem - 0.055, v - 0.042),
          pt(depth, hem - 0.055, u + 0.042),
        ],
        color
      )
    } else if (j % 3 === 0) bar([0.26, 4.68, u], [depth, lip + 0.01, u], 0.009)
  }
  if (!striped) box(...pt(depth, lip - 0.16, 0), 0.014, 0.018, span, 0xf1c798)
  box(...pt(depth - 0.028, lip - 0.022, 0), 0.066, 0.061, span + 0.11, 0x67666a, 'steel')
  box(...pt(depth - 0.133, lip - 0.028, 0), 0.042, 0.037, span - 0.17, [1.24, 0.85, 0.479], 'flat')
  for (const u of [-a + 0.048, 0, a - 0.048]) {
    bar([0.237, 4.614, u], [depth, lip - 0.035, u])
    bar([0.206, 4.079, u], [depth - 0.08, lip - 0.054, u])
  }
}

function menuStand(b, { side: s, z, width, id }, dir) {
  const { box, pole, panel } = b
  const mid = z + s * dir * (width / 2 - 0.884)
  // Use the existing venue menus on both sides for approaching walkers.
  for (const f of [-1, 1]) {
    const at = (x, y) => [x * s, y, mid + f * (0.249 - 0.216 * (y - 2.02))]
    for (const x of [13.808, 14.423]) pole(at(x, 2.016), at(x, 3.152), 0.037, 0x865335, 'solid', 6)
    box(14.117 * s, 2.717, mid + f * 0.118, 0.622, 0.872, 0.096, 0x4f2b1a)
    panel(
      14.117 * s,
      2.715,
      mid + f * 0.169,
      0.553,
      0.827,
      f > 0 ? 0 : pi,
      'venues',
      [256 * id + 3, 1027, 256 * id + 253, 1027, 256 * id + 253, 1405, 256 * id + 3, 1405],
      [1.1, 1.03, 0.95]
    )
  }
  box(14.117 * s, 3.165, mid, 0.692, 0.052, 0.362, 0xa5724e)
}
