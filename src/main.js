import { restaurant } from './corner.js'
import { cruisePose } from './route.js'
import { buildCrowd, loadCrowd } from './crowd.js'
import { buildRiverShops } from './river-shops.js'
import { buildStore } from './store.js'
import { visitors } from './visitors.js'
import { createRenderer } from './renderer.js'
import { builder } from './builder.js'
import { label } from './signage.js'
import { shoppingStreets } from './arcades.js'
import { buildCity } from './city.js'
import { promenade } from './walk.js'
import { life } from './life.js'
import { detail } from './details.js'
import { gondolas } from './gondolas.js'
import { bankTexture } from './rail-material.js'
import { player } from './player.js'

async function start() {
  const canvas = document.querySelector('canvas')
  const app = createRenderer(canvas)
  const [b, library] = await Promise.all([builder(app), loadCrowd()])
  const upstairs = []
  const shopfronts = buildCity(b, label, upstairs)
  const rails = promenade(b, label)
  shoppingStreets(b, label)
  const street = life(b)
  detail(b, street, label)
  const updateVisitors = await visitors(app, street)
  const shop = buildStore(b)
  const occupants = []
  const updateShops = buildRiverShops(b, shopfronts, occupants)
  restaurant(b, occupants)
  const boat = b.finish()
  street.finish(boat)
  const eastBank = bankTexture(app, 1)
  rails.finish(eastBank)
  const wheel = gondolas(app, eastBank)
  const crowd = buildCrowd(app, library, occupants, wheel.seats, upstairs)
  const { camera } = app
  const riders = new Set(crowd.actors.filter((a) => a.gondola !== undefined).map((a) => a.gondola))
  const sim = player(canvas, camera, shopfronts, riders)
  function draw(t = 0) {
    b.update(t)
    wheel.update(t)
    sim.animateCamera(t)
    updateVisitors(camera, t)
    shop(camera)
    updateShops(camera)
    const cruise = cruisePose(t)
    boat.position.set(cruise.x, 0.016 * Math.cos(t * 1.92), cruise.z)
    boat.rotation.y = cruise.yaw
    boat.rotation.z = 0.007 * Math.sin(t * 1.63)
    crowd.update(camera, t, boat)
    app.draw(t, boat)
  }
  let scale = 1
  window.addEventListener('resize', () => app.resize(scale))
  if (new URLSearchParams(location.search).has('capture')) {
    document.body.classList.add('ready', 'gone')
    document.querySelector('#loading').remove()
    window.test = {
      crowd,
      camera,
      setView(v) {
        if (Array.isArray(v)) {
          sim.stop()
          camera.fov = v[5] ?? (camera.aspect < 1 ? 78 : 65)
          camera.updateProjectionMatrix()
          camera.position.set(...v.slice(0, 3))
          camera.rotation.set(v[4], -v[3], 0, 'YXZ')
        } else sim.setView(v, true)
      },
      draw,
      sim,
      boat,
    }
    return
  }
  draw()
  document.body.classList.add('ready')
  let clock = 0,
    last = performance.now(),
    frames = 0,
    seconds = 0
  function frame(t) {
    const elapsed = (t - last) / 1000
    last = t
    const dt = Math.min(0.1, Math.max(elapsed, 0))
    clock += dt
    sim.update(dt, clock, boat)
    draw(clock)
    if (elapsed < 1 && elapsed > 0) {
      seconds += elapsed
      frames++
    }
    if (frames >= 48 || seconds > 2.2) {
      const fps = frames / seconds
      const next = Math.max(0.56, Math.min(1, scale + (fps < 32 ? -0.12 : fps > 56 ? 0.06 : 0)))
      if (Math.abs(scale - next) > 0.02) {
        scale = next
        app.resize(scale)
      }
      seconds = frames = 0
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
start().catch((err) => {
  console.error(err)
  document.querySelector('#loading').textContent =
    'Could not load the night walk. Check WebGL 2 and reload the page.'
})
