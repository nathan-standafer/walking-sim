import { ascendingCar, gondolaPose } from './ebisu.js'
import { clamp, move, views, shopViews, tour, modAngle } from './route.js'
import { soundscape } from './audio.js'

const el = (q) => document.querySelector(q)
export function player(canvas, camera, shopfronts, occupiedCars) {
  const keys = new Set(),
    dialog = el('dialog'),
    stick = el('#stick')
  const p = { ...views[0] }
  const firstShop = views.indexOf(shopViews[0])
  let nextShop = 0
  let lean = 0
  let tracking = null,
    joystick = null,
    vx = 0,
    vz = 0,
    walked = 0,
    walkSpeed = 0,
    eye = 3.03
  let following,
    clock = 0
  let guide = null,
    audio,
    audible = false,
    hiding,
    notification
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  function tell(text) {
    el('#notice').textContent = text
    el('#notice').classList.add('show')
    clearTimeout(notification)
    notification = setTimeout(() => el('#notice').classList.remove('show'), 2000)
  }
  function reveal(delay = 3500) {
    document.body.classList.remove('gone')
    clearTimeout(hiding)
    hiding = setTimeout(() => {
      if (!el('nav').matches(':hover,:focus-within')) document.body.classList.add('gone')
    }, delay)
  }
  function hide() {
    document.body.classList.add('gone')
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
  }
  function setView(index, quiet = false) {
    stop()
    nextShop = !shopViews.includes(views[index]) ? 0 : (index - firstShop + 1) % shopViews.length
    const { follow, fov, ...view } = views[index]
    camera.userData.fov = fov
    camera.fov = fov ?? (camera.aspect < 1 ? 78 : 65)
    camera.updateProjectionMatrix()
    Object.assign(p, view)
    if (follow) following = ascendingCar(clock, occupiedCars)
    if (index === 0 && camera.aspect < 0.8) {
      p.yaw = 0.647
      p.pitch = 0.223
    }
    lean = 0
    eye = p.h + 1.68
    walkSpeed = 0
    if (dialog.open) dialog.close()
    if (!quiet)
      tell(
        following !== undefined
          ? 'Following gondola ' + String(following + 1).padStart(2, '0') + ' · Move to return to the river'
          : p.name
      )
    place()
  }
  function stop() {
    if (following !== undefined) {
      following = undefined
      el('#notice').classList.remove('show')
    }
    if (!guide) return
    guide = null
    el('#tour').setAttribute('aria-pressed', false)
    el('#tour path').setAttribute('d', 'M6 4 20 12 6 20Z')
  }
  function guided() {
    if (guide) {
      stop()
      tell('Free walk')
      return
    }
    setView(0, true)
    guide = { index: 1, firstYaw: p.yaw, firstPitch: p.pitch }
    el('#tour').setAttribute('aria-pressed', true)
    el('#tour path').setAttribute('d', 'M8 5V19M16 5V19')
    hide()
    tell('Guided walk · Move to take over')
  }
  function toggleSound() {
    audio ??= soundscape(shopfronts)
    audible = !audible
    audio.enable(audible)
    el('#sound').setAttribute('aria-pressed', audible)
    tell(audible ? 'Sound on' : 'Sound off')
  }
  function help() {
    if (dialog.open) {
      dialog.close()
      return
    }
    if (document.pointerLockElement) document.exitPointerLock()
    release()
    dialog.showModal()
  }
  async function full() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      tell('Fullscreen is unavailable')
    }
  }
  for (const [i, v] of views.entries()) {
    let button = document.createElement('button')
    button.textContent = v.name
    if (i < firstShop) {
      const key = document.createElement('small')
      key.textContent = i + 1
      button.append(key)
    }
    button.onclick = () => setView(i)
    el(shopViews.includes(v) ? '#windows' : '#places').append(button)
  }
  if (!document.fullscreenEnabled) el('#full').hidden = true
  for (const [name, fn] of Object.entries({
    tour: guided,
    help,
    close: help,
    resume: help,
    full,
    sound: toggleSound,
  })) {
    el('#' + name).onclick = (e) => {
      e.currentTarget.blur()
      fn()
    }
  }
  const shortcuts = {
    KeyT: guided,
    KeyF: full,
    KeyM: toggleSound,
    KeyH: help,
    KeyR: () => setView(0),
    KeyB: () => setView(firstShop + nextShop),
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const jump = /^Digit[1-9]$/.test(e.code) ? +e.code.slice(5) - 1 : -1
    if (dialog.open && e.code !== 'KeyH' && e.code !== 'KeyB' && !views[jump]) return
    if (shortcuts[e.code] && !e.repeat) shortcuts[e.code]()
    if (views[jump] && !e.repeat) setView(jump)
    if (/^Key[WASD]$|^Arrow|^Shift/.test(e.code)) {
      keys.add(e.code)
      e.preventDefault()
      stop()
      hide()
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  function release() {
    keys.clear()
    tracking = joystick = null
    vx = vz = 0
    stick.style.display = 'none'
  }
  window.addEventListener('blur', release)
  window.addEventListener('pointermove', (e) => {
    if (document.pointerLockElement || tracking || joystick) return
    if (e.pointerType === 'mouse') reveal()
  })
  canvas.addEventListener('dblclick', async () => {
    if (!canvas.requestPointerLock || matchMedia('(pointer:coarse)').matches) return
    try {
      await canvas.requestPointerLock()
    } catch {
      tell('Drag to look around')
    }
  })
  canvas.onpointerdown = (e) => {
    if (dialog.open) return
    if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 && !joystick) {
      joystick = { id: e.pointerId, x: e.clientX, y: e.clientY }
      Object.assign(stick.style, { left: e.clientX + 'px', top: e.clientY + 'px', display: 'block' })
      stick.firstElementChild.style.transform = 'none'
    } else if (!tracking) {
      tracking = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }
    if (!document.pointerLockElement) canvas.setPointerCapture(e.pointerId)
    stop()
    hide()
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId === joystick?.id) {
      const dx = e.clientX - joystick.x,
        dy = e.clientY - joystick.y,
        k = Math.max(45, Math.hypot(dx, dy))
      vx = dx / k
      vz = -dy / k
      stick.firstElementChild.style.transform = 'translate(' + vx * 32 + 'px,' + -vz * 32 + 'px)'
    } else if (e.pointerId === tracking?.id || document.pointerLockElement) {
      const locked = !!document.pointerLockElement
      let dx = locked ? e.movementX : e.clientX - tracking.x,
        dy = locked ? e.movementY : e.clientY - tracking.y
      if (!locked) {
        tracking.x = e.clientX
        tracking.y = e.clientY
      }
      const rate = locked ? 0.0021 : 2.72 / Math.max(560, innerWidth)
      if (Math.abs(dx) + Math.abs(dy) > 0) stop()
      p.yaw += dx * rate
      p.pitch = clamp(p.pitch - dy * rate, -1.36, 1.47)
    }
  }
  canvas.onpointercancel = canvas.onpointerup = (e) => {
    if (e.pointerId === joystick?.id) {
      joystick = null
      vx = vz = 0
      stick.style.display = 'none'
    }
    if (e.pointerId === tracking?.id) {
      tracking = null
      if (e.pointerType === 'touch') reveal()
    }
  }
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) hide()
    else reveal()
    release()
  })
  function followCar(t) {
    clock = t
    if (following !== undefined) {
      const { x, y, z } = gondolaPose(following, clock)
      const distance = camera.aspect < 1 ? 4.75 / camera.aspect ** 0.74 : 4.25
      camera.position.set(x + distance, y + 0.39, z + 1.35)
      camera.lookAt(x + 0.46, y, z)
    }
  }
  function place() {
    const bob = reduced ? 0 : 0.013 * walkSpeed
    camera.position.set(p.x + lean, eye + Math.sin(walked * 8.05) * bob, p.z)
    camera.rotation.set(p.pitch, -p.yaw, Math.sin(walked * 4.025) * bob * 0.17, 'YXZ')
  }
  function update(dt, t, boat) {
    if (following !== undefined) {
      if (audible) audio.update(t, p, boat.position, 0)
      return
    }
    if (dialog.open) return
    const x = p.x,
      z = p.z
    if (guide) {
      const [a, b, yaw, pitch] = tour[guide.index]
      let [ax, az, ayaw, apitch] = tour[guide.index - 1]
      if (guide.index === 1) {
        ayaw = guide.firstYaw
        apitch = guide.firstPitch
      }
      const d = Math.hypot(a - x, b - z),
        u = clamp(1 - d / Math.hypot(a - ax, b - az), 0, 1)
      const f = u * u * (3 - 2 * u)
      p.yaw = ayaw + modAngle(yaw - ayaw) * f
      p.pitch = apitch + (pitch - apitch) * f
      const k = Math.min(1, (dt * 1.68) / Math.max(0.0001, d))
      move(p, (a - x) * k, (b - z) * k)
      if (d < 0.07 && ++guide.index === tour.length) {
        stop()
        reveal()
        tell('Free walk')
      }
    } else {
      const down = (...codes) => +codes.some((k) => keys.has(k))
      p.yaw += (down('ArrowRight') - down('ArrowLeft')) * dt * 1.66
      const f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + vz
      const r = down('KeyD') - down('KeyA') + vx
      const speed = down('ShiftLeft', 'ShiftRight') ? 3.68 : 1.76,
        k = (speed * dt) / Math.max(1, Math.hypot(f, r))
      const c = Math.cos(p.yaw),
        s = Math.sin(p.yaw)
      move(p, (s * f + c * r) * k, (-c * f + s * r) * k)
    }
    if (Math.abs(x) < 7.81 && p.h === 1.35 && Math.abs(p.x) >= 7.81) lean = x - p.x
    lean *= Math.exp(-dt * 4)
    const d = Math.hypot(p.x - x, p.z - z)
    walkSpeed += (Math.min(1, d / Math.max(dt, 0.001)) - walkSpeed) * (1 - Math.exp(-dt * 12))
    walked += d
    eye += (p.h + 1.68 - eye) * (1 - Math.exp(-dt * 18))
    place()
    if (audible) audio.update(t, p, boat.position, d)
  }
  const requested = Number(new URLSearchParams(location.search).get('view')) - 1
  setView(views[requested] ? requested : 0, true)
  reveal(8500)
  return { update, setView, p, followCar, stop }
}
