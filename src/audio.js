// A small, entirely local soundscape. Noise is filtered into water, distant
// traffic, shoe scuffs and overlapping speech-like formants along the banks.
export function soundscape(shopfronts) {
  const grills = shopfronts.filter((shop) => shop.style === 'Takoyaki' || shop.style === 'Teppanyaki')
  const ctx = new AudioContext(),
    out = ctx.createGain()
  out.gain.value = 0
  out.connect(ctx.destination)
  const outside = ctx.createGain()
  outside.connect(out)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  function layer(freq, level, pan = 0, type = 'noise', q = 0.8, destination = outside) {
    const g = ctx.createGain(),
      filter = ctx.createBiquadFilter(),
      p = ctx.createStereoPanner()
    let s
    if (type === 'noise') {
      s = ctx.createBufferSource()
      s.loop = true
      s.buffer = noise
      s.playbackRate.value = 0.88 + Math.random() * 0.31
    } else {
      s = ctx.createOscillator()
      s.type = type
      s.frequency.value = freq
    }
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    s.connect(filter).connect(g).connect(p).connect(destination)
    g.gain.value = level
    p.pan.value = pan
    s.start()
    return { s, g: g.gain, pan: p.pan, f: filter.frequency }
  }
  const water = layer(1090, 0.06),
    sizzle = layer(4930, 0, 0, 'noise', 0.75),
    wash = layer(2890, 0.014),
    hull = layer(69, 0, 0, 'triangle'),
    motor = layer(104, 0),
    step = layer(196, 0, 0, 'noise', 0.8, out),
    shoe = layer(1840, 0, 0, 'noise', 0.8, out),
    cooler = layer(121, 0, 0, 'sine', 1, out),
    fan = layer(624, 0, 0, 'noise', 0.52, out)
  layer(116, 0.125, -0.46)
  layer(318, 0.048, 0.37)
  const hubbub = Array.from({ length: 13 }, (_, i) =>
    layer(239 + Math.random() * 554, 0.03, i % 2 ? 0.58 : -0.58, 'noise', 8)
  )
  const smooth = (a, v, t = 0.13) => a.setTargetAtTime(v, ctx.currentTime, t)
  let atDoor = false
  function chime() {
    for (const [delay, freq] of [
      [0, 987.77],
      [0.145, 1318.51],
      [0.36, 1174.66],
      [0.555, 783.99],
    ]) {
      const t = ctx.currentTime + delay
      for (const overtone of [1, 2.018]) {
        const tone = ctx.createOscillator(),
          level = ctx.createGain()
        tone.frequency.value = freq * overtone
        tone.connect(level).connect(out)
        level.gain.setValueAtTime(0, t)
        level.gain.linearRampToValueAtTime(0.032 / overtone ** 2, t + 0.01)
        level.gain.exponentialRampToValueAtTime(0.00005, t + 0.81 / overtone)
        tone.start(t)
        tone.stop(t + 0.86)
      }
    }
  }
  let since = 0,
    last = 0
  return {
    enable(v) {
      if (v) ctx.resume()
      smooth(out.gain, v ? 0.81 : 0, 0.12)
    },
    update(t, player, b, walked) {
      const shop = Math.max(0, Math.min(1, (player.x - 14.6) / 1.8))
      const proximity = Math.hypot(player.x - 15, player.z - 30.5)
      if (proximity < 1.24 && !atDoor && walked > 0.001) {
        chime()
        atDoor = true
      }
      if (proximity > 2.38) atDoor = false
      const height = player.altitude ?? 0
      smooth(outside.gain, (1 - shop * 0.93) / (1 + height * 0.032))
      smooth(cooler.g, shop * 0.014)
      smooth(fan.g, shop * 0.057)
      smooth(shoe.f, 1840 + shop * 880)
      const d = Math.hypot(player.x - b.x, player.z - b.z, height),
        m = 1 / (1 + d * d * 0.009)
      const under = player.h < 2 && Math.abs(player.z) < 6
      // In flight the boat can cross directly underneath the listener.
      const side = height
        ? ((b.x - player.x) * Math.cos(player.yaw) + (b.z - player.z) * Math.sin(player.yaw)) / d
        : -Math.sign(player.x) * Math.cos(player.yaw)
      // Pan the hotplate hiss towards the nearest kitchen. Glass attenuates
      // the grills inside restaurants more than the open takeaway windows.
      let loudest = 0,
        pan = 0
      for (const grill of grills) {
        const dx = grill.side * 15 - player.x,
          dz = grill.z - player.z
        const dist = Math.hypot(dx, dz, player.h - 2.01)
        if (dist >= 8) continue
        const gain = (1 - dist / 8) ** 2 * (grill.style === 'Takoyaki' ? 0.076 : 0.026)
        if (gain > loudest) {
          loudest = gain
          pan = (dx * Math.cos(player.yaw) + dz * Math.sin(player.yaw)) / dist
        }
      }
      smooth(sizzle.pan, pan)
      smooth(sizzle.g, loudest * (0.88 + 0.084 * Math.sin(t * 9.4) + 0.148 * Math.cos(t * 4.2)), 0.055)
      smooth(hull.s.frequency, 63 + Math.sin(t * 1.6) * 0.86)
      smooth(hull.g, m * 0.044)
      smooth(motor.g, m * 0.61)
      smooth(motor.pan, side * 0.76)
      smooth(hull.pan, side * 0.63)
      smooth(water.pan, side * 0.73)
      smooth(wash.pan, side * 0.57)
      smooth(water.g, 0.048 + 0.013 * Math.sin(t * 1.4) + 0.13 * m)
      smooth(wash.g, 0.011 + 0.006 * Math.cos(2 * t) + 0.052 * m)
      if (t - last > 0.16) {
        last = t
        for (const v of hubbub) {
          smooth(v.f, 190 + Math.random() * 708, 0.06)
          smooth(v.g, (0.009 + 0.128 * Math.random()) * (under ? 0.25 : 1), 0.083)
        }
      }
      since += walked
      if (since > 0.78) {
        since = 0
        smooth(step.f, 150 + Math.random() * 55)
        for (const [g, level] of [
          [step.g, under ? 0.59 : 0.42],
          [shoe.g, 0.065],
        ]) {
          g.cancelScheduledValues(ctx.currentTime)
          g.setValueAtTime(0.0001, ctx.currentTime)
          g.linearRampToValueAtTime(level, ctx.currentTime + 0.018)
          g.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (under ? 0.33 : 0.21))
        }
      }
    },
  }
}
