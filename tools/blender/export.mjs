// Capture the sim's actual mesh buffers and evaluated joint transforms, without
// running WebGL shader code in Blender or using any screen captures as scenery.
import { chromium } from 'playwright'
import { mkdir, open, writeFile } from 'node:fs/promises'
import { gondolaPose } from '../../src/ebisu.js'
import { cruisePose } from '../../src/route.js'
import { liftFloor } from '../../src/quayside.js'

const dir = 'progress/flight/source'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
const data = await open(dir + '/city.bin', 'w')
const hz = 8,
  duration = 26,
  start = 0
const manifest = { hz, duration, start, meshes: [], poses: [], heads: [], actors: [] }
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
  page.on('pageerror', console.error)
  page.on('console', (m) => console.log(m.text()))
  await page.goto('http://localhost:5173/?capture=1')
  await page.waitForFunction(() => window.test)
  let size = 0
  await page.exposeFunction('writeBuffer', async (chunk) => {
    const bytes = Buffer.from(chunk, 'base64')
    const offset = size
    await data.writeFile(bytes)
    size += bytes.length
    return offset
  })
  const fields = await page.evaluate(
    async ({ hz, duration, start }) => {
      const { boat, crowd, setView, draw } = window.test,
        scene = boat.parent
      const { updateStreet } = await import('/src/crowd-paths.js')
      const { pose } = await import('/src/crowd-motion.js')
      setView([0, 8, 24, 0, 0])
      draw(start)
      scene.updateMatrixWorld(true)
      const meshes = [],
        heads = [],
        rows = []
      const push = async (ar) => {
        const u = new Uint8Array(ar.buffer, ar.byteOffset, ar.byteLength)
        let offset
        for (let j = 0; j < u.byteLength; j += 1048576) {
          const part = u.subarray(j, j + 1048576)
          let s = ''
          for (let i = 0; i < part.length; i += 16384)
            s += String.fromCharCode(...part.subarray(i, i + 16384))
          const pos = await window.writeBuffer(btoa(s))
          if (!j) offset = pos
        }
        return [offset, ar.length]
      }
      const attr = async (a) => {
        if (!a) return
        if (!a.isInterleavedBufferAttribute && !a.normalized) return push(Float32Array.from(a.array))
        const f = new Float32Array(a.count * a.itemSize)
        for (let j = 0; j < a.count; j++)
          for (let k = 0; k < a.itemSize; k++) f[j * a.itemSize + k] = a.getComponent(j, k)
        return push(f)
      }
      for (const o of scene.children.concat(boat.children)) {
        const g = o.geometry
        if (!g || o.isSkinnedMesh) continue
        const m = o.material,
          a = g.attributes,
          defs = m.defines || {}
        let id = o.name
        if (a.actor) {
          if (!id.endsWith('LOD 2') && !id.endsWith('LOD 1')) continue
          if (id.endsWith('LOD 2')) {
            const image = m.uniforms.albedo.value.image
            const c = document.createElement('canvas')
            c.width = image.width
            c.height = image.height
            c.getContext('2d').drawImage(image, 0, 0)
            heads.push([id.split(' ')[0], c.toDataURL('image/png').split(',')[1]])
          }
        } else if (o.userData.shop) id = 'shop'
        else if (o.parent === boat) id = 'boatSign'
        else if (defs.MODEL) id = defs.PAPER ? 'paper' : o === boat ? 'Cruiser' : 'model'
        else if (
          !id ||
          ['Crowd contact shadows', 'Camera phones', 'Paper bags', 'Chopsticks', 'steam'].includes(id) ||
          /Camilo|Juliette|Vivian/.test(id)
        )
          continue
        const rec = {
          id,
          matrix: o === boat ? null : o.parent === boat ? o.matrix.toArray() : o.matrixWorld.toArray(),
          p: await attr(a.position),
        }
        for (const k of ['color', 'uv', 'layer', 'kind', 'finish', 'skinIndex', 'skinWeight'])
          if (a[k]) rec[k] = await attr(a[k])
        if (g.index) rec.tri = await push(Uint32Array.from(g.index.array))
        if (o.isInstancedMesh && !a.actor)
          rec.instances = await push(o.instanceMatrix.array.slice(0, o.count * 16))
        if (o.userData.shop) rec.simple = o.userData.shop.simpleCount
        meshes.push(rec)
      }
      const cast = crowd.actors.filter(
        (a) => !a.mart && (a.aboard || a.gondola !== undefined || a.track || Math.abs(a.z) < 117)
      )
      const street = cast.filter((a) => !a.aboard && a.room === undefined && a.gondola === undefined)
      const actors = cast.map((a) => ({
        name: a.name,
        id: a.id,
        coat: a.coat,
        pants: a.pants,
        width: a.width,
        scale: a.scale,
        aboard: a.aboard,
        gondola: a.gondola,
        action: a.action,
        track: !!a.track,
        inside: a.room !== undefined,
      }))
      const motion = cast.filter((a) => a.track)
      for (let i = 0; i <= duration * hz; i++) {
        const t = start + i / hz
        updateStreet(street, t, { x: 0, y: 8, z: 0 })
        const current = i ? motion : cast
        const out = new Float32Array(current.length * 244)
        current.forEach((a, j) => {
          const offset = j * 244
          out.set([a.x, a.y, a.z, a.yaw], offset)
          const skin = pose(a, t)
          for (let k = 0; k < 15; k++) skin[k].toArray(out, offset + 4 + k * 16)
        })
        rows.push(out)
      }
      console.log(
        'Writing',
        meshes.length,
        'batches,',
        actors.length,
        'people including',
        motion.length,
        'walking paths'
      )
      const packed = new Float32Array(rows.reduce((n, x) => n + x.length, 0))
      let off = 0
      for (const x of rows) {
        packed.set(x, off)
        off += x.length
      }
      const poses = await push(packed)
      return { meshes, heads, actors, poses }
    },
    { hz, duration, start }
  )
  for (const [name, png] of fields.heads) {
    if (!/^[a-z]+$/i.test(name)) throw Error('Unexpected figure name')
    await writeFile(dir + '/' + name + '.png', Buffer.from(png, 'base64'))
  }
  delete fields.heads
  Object.assign(manifest, fields)
  manifest.tracks = Array.from({ length: duration * 2 + 1 }, (_, i) => {
    const t = start + i / 2
    return {
      boat: cruisePose(t),
      lift: liftFloor(t, 7),
      pods: Array.from({ length: 32 }, (_, j) => gondolaPose(j, t)),
    }
  })
  await writeFile(dir + '/scene.json', JSON.stringify(manifest))
  console.log(Math.round(size / 1048576), 'MiB of geometry and animation data')
} finally {
  await data.close()
  await browser.close()
}
