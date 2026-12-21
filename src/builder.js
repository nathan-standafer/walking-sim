import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const displays = ['sprint', 'lager', 'boards', 'milk', 'sail', 'wind']
export const rgb = (c, k = 1) =>
  typeof c === 'number' ? [c >> 16, (c >> 8) & 255, c & 255].map((v) => (v * k) / 255) : c.map((v) => v * k)
let seed = 117
export const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export const pick = (a) => a[Math.floor(random() * a.length)]
export const rect = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h]
// Sign crops are expressed on a 2048-unit design grid, even at 2x.
export const artSize = (maps, key) => (key === 'type' ? { width: 2048, height: 2048 } : maps[key].image)
export const full = [0, 0, 1, 0, 1, 1, 0, 1]
// Projective UV mapping for signage photographed from an oblique viewpoint.
// Tessellate the display plane so that its lettering is undistorted head on.
function rectifier([x, y, b, c, d, e, f, g]) {
  const a = b - d,
    i = f - d,
    j = x - b + d - f,
    l = c - e,
    m = g - e,
    n = y - c + e - g
  const p = (j * m - i * n) / (a * m - i * l),
    q = (a * n - j * l) / (a * m - i * l)
  return (u, v) => [
    (x + (b - x + p * b) * u + (f - x + q * f) * v) / (1 + p * u + q * v),
    (y + (c - y + p * c) * u + (g - y + q * g) * v) / (1 + p * u + q * v),
  ]
}
const unitBox = new T.BoxGeometry()
const V = (...xyz) => new T.Vector3(...xyz)
export async function builder(app) {
  const maps = {
    granite: '/textures/granite_tile_03_diff_1k.jpg',
    handrail: '/textures/fine_grained_wood_col_1k.jpg',
    steelRough: '/textures/Metal010_1K-JPG_Roughness.jpg',
    steelDetail: '/textures/Metal010_1K-JPG_NormalGL.jpg',
  }
  for (const name of [
    ...displays,
    'blocks',
    'shops',
    'kitchens',
    'venues',
    'street',
    'dishes',
    'stone',
    'market',
    'fortune',
    'trees',
    'type',
    'products',
    'posters',
    'retail',
  ])
    maps[name] = '/textures/' + name + '.png'
  // The portable build supplies the same files as embedded data URLs.
  const local = (url) => window.embedded?.[url] ?? url
  const loader = new T.TextureLoader()
  const [library, ...textures] = await Promise.all([
    new GLTFLoader().loadAsync(local('/models/river.glb')),
    ...Object.values(maps).map((x) => loader.loadAsync(local(x))),
  ])
  Object.keys(maps).forEach((k, i) => {
    maps[k] = textures[i]
    maps[k].anisotropy = displays.includes(k) || k === 'type' ? 8 : 4
  })
  maps.windows = maps.blocks
  // The convenience store hides its own product batch outside the store.
  maps.displays = maps.products
  maps.trees.anisotropy = 1
  maps.stone.wrapS = maps.stone.wrapT = T.RepeatWrapping
  app.paving.uniforms.tex.value = maps.stone
  const batches = {},
    instances = {}
  const mats = { ground: app.paving }
  // A moving assembly gets its own batch per material. Move each mesh
  // once before rendering so the mirrored cameras see the same transform.
  const motion = new Map()
  const updates = []
  function moveBatch(key, kind, update) {
    mats[key] = app.material(kind)
    motion.set(key, update)
  }
  function update(t) {
    for (const step of updates) step(t)
  }
  const batch = (key) => (batches[key] ??= { pos: [], col: [], uv: [], ind: [] })
  function quad(points, c, type = 'solid', uv = full) {
    const b = batch(type),
      start = b.pos.length / 3,
      col = rgb(c)
    for (let i = 0; i < 4; i++) {
      b.pos.push(...points[i])
      b.col.push(...col)
      b.uv.push(uv[i * 2], 1 - uv[i * 2 + 1])
    }
    b.ind.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  function box(x, y, z, w, h, d, c, type = 'solid') {
    const b = batch(type),
      base = b.pos.length / 3,
      a = unitBox.attributes.position.array,
      col = rgb(c)
    for (let i = 0; i < a.length; i += 3) {
      b.pos.push(x + a[i] * w, y + a[i + 1] * h, z + a[i + 2] * d)
      b.col.push(...col)
    }
    for (const i of unitBox.index.array) b.ind.push(base + i)
  }
  function pole(a, b, r, c, type = 'steel', segments = 6) {
    const dir = V(...b)
      .sub(V(...a))
      .normalize()
    const u = V(0, 0, 1)
    if (Math.abs(dir.z) > 0.93) u.set(1, 0, 0)
    u.cross(dir).normalize()
    const v = V().crossVectors(dir, u),
      buf = batch(type),
      col = rgb(c)
    for (let i = 0; i <= segments; i++) {
      let t = (i * 2 * Math.PI) / segments,
        o = u
          .clone()
          .multiplyScalar(Math.cos(t) * r)
          .addScaledVector(v, Math.sin(t) * r)
      let s = buf.pos.length / 3
      for (const p of [a, b]) {
        buf.pos.push(o.x + p[0], o.y + p[1], o.z + p[2])
        buf.col.push(...col)
      }
      if (i) buf.ind.push(s - 2, s - 1, s, s, s - 1, s + 1)
    }
  }
  // Plane faces the viewer standing in the canal. Turn positive around y.
  function panel(x, y, z, w, h, angle, key, source, c = 0xffffff) {
    const { width, height } = artSize(maps, key)
    const uv = rectifier(source ?? rect(0, 0, width, height))
    const a = Math.cos(angle) * w,
      b = -Math.sin(angle) * w
    const n = source?.[0] !== source?.[6] || source?.[1] !== source?.[3] ? 12 : 1
    const buf = batch(key),
      color = rgb(c)
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / n,
          [s, t] = uv(u, v)
        const idx = buf.pos.length / 3
        buf.pos.push(x + (u - 0.5) * a, y + (0.5 - v) * h, z + (u - 0.5) * b)
        buf.col.push(...color)
        buf.uv.push(s / width, 1 - t / height)
        if (i && j) buf.ind.push(idx - n - 2, idx - n - 1, idx, idx - n - 2, idx, idx - 1)
      }
  }
  function model(name, x, y, z, scale = 1, rot = 0) {
    const m = new T.Matrix4()
      .makeRotationY(rot)
      .scale(V(scale, scale, scale))
      .setPosition(x, y, z)
    ;(instances[name] ??= []).push(m)
  }
  function finish() {
    for (const [key, b] of Object.entries(batches)) {
      const g = new T.BufferGeometry()
      for (const [attr, a, dim] of [
        ['position', b.pos, 3],
        ['color', b.col, 3],
        ['uv', b.uv, 2],
      ]) {
        if (a.length === (b.pos.length / 3) * dim) g.setAttribute(attr, new T.Float32BufferAttribute(a, dim))
      }
      g.setIndex(b.ind)
      const mat =
        mats[key] ??
        app.material(
          displays.includes(key) ? 'display' : ['type', 'street'].includes(key) ? 'sign' : key,
          maps[key]
        )
      const mesh = new T.Mesh(g, mat)
      mesh.name = key
      const animate = motion.get(key)
      if (animate) updates.push((t) => animate(mesh, t))
      app.scene.add(mesh)
    }
    const modelMat = app.material('model')
    for (const [name, matrices] of Object.entries(instances)) {
      const geo = library.scene.getObjectByName(name).geometry
      const mesh = new T.InstancedMesh(
        geo,
        name === 'Lantern' ? app.material('paper') : modelMat,
        matrices.length
      )
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
      app.scene.add(mesh)
    }
    const boat = library.scene.getObjectByName('Cruiser')
    boat.material = modelMat
    const plate = new T.PlaneGeometry(1.44, 0.37)
    const [x, y, , , r, bt] = rect(1028, 1794, 1016, 124)
    const uv = plate.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (x + uv.getX(i) * (r - x)) / 2048, 1 - (bt - uv.getY(i) * (bt - y)) / 2048)
    plate.setAttribute('color', new T.Float32BufferAttribute(Array(4).fill([0.83, 0.71, 0.57]).flat(), 3))
    const boatName = new T.Mesh(plate, app.material('map', maps.type))
    boatName.position.set(0, 1.38, 4.935)
    boat.add(boatName)
    app.scene.add(boat)
    return boat
  }
  return { box, pole, quad, panel, model, moveBatch, update, finish, maps, mats, app }
}
