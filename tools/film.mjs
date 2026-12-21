// Silent in-engine preview. Requires Chromium and GStreamer with x264.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { flightDuration } from '../src/drone.js'
import { gondolaPose } from '../src/ebisu.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
const drone = process.argv.includes('--drone')
const store = process.argv.includes('--store')
const crowd = process.argv.includes('--crowd')
const shops = process.argv.includes('--shops')
const streets = process.argv.includes('--streets')
const bridgeShots = process.argv.includes('--bridge')
  ? [
      [4.5, 1, [-7.52, 3.03, 51, 0.465, 0.257], [-8.13, 3.03, 45.7, 0.619, 0.291]],
      [4.5, 6, [-8.35, 3.03, 29.13, 1.39, 0.498], [-8.43, 3.03, 24.45, 1.71, 0.473]],
      [4, 7, [-6.72, 3.03, 35.98, 1.46, 0.31, 51], [-6.92, 3.03, 39.61, 1.58, 0.265, 42]],
      [4.5, 1, [-8.48, 3.03, 20.22, 0.43, 0.123], [-8.56, 3.03, 14.82, 0.894, 0.18]],
      [4.5, 9, [0.12, 26.45, 17.26, 0.001, -0.934], [0.37, 33.36, 9.22, -0.012, -1.31]],
      [4.5, 13, [-1.71, 6.657, 10.06, 1.8, 0.12], [1.66, 7.049, 10.03, 2.36, 0.461]],
      [4.5, 9, [-5.46, 7.39, 3.61, 2.2, 0.415], [-2.92, 7.39, 4.95, 2.035, 0.47]],
    ]
  : null
const stationShots = process.argv.includes('--station')
  ? [
      [5, 31.5, [7.49, 3.03, -71.23, -2.432, 0.59, 92], [7.52, 3.03, -70.1, -2.34, 0.49, 89]],
      [4.5, 31, [8.12, 3.03, -65.19, -1.68, 0.18], [8.24, 3.03, -60.16, -1.977, 0.158]],
      [4, 33, [8.36, 3.03, -55.69, -1.794, 0.109], [8.3, 3.03, -52.93, -1.634, 0.468]],
      [5, 29.6, [8.31, 3.03, -51.67, -1.534, 0.67], [8.39, 3.03, -47.79, -1.39, 0.89]],
      [5, 31, [8.42, 3.03, -65.84, -2.164, 0.459, 67], [8.13, 3.03, -68.76, -2.334, 0.572, 91]],
    ]
  : null
// A final car number makes shot positions relative to a moving gondola.
const wheelShots = process.argv.includes('--gondolas')
  ? [
      [4, 9.5, [8.51, 3.03, -95.8, -2.687, 0.542], [8.44, 3.03, -93.4, -2.665, 0.56]],
      [4, 0, [8.43, 3.03, -62.7, -2.043, 0.388], [8.54, 3.03, -58.46, -1.848, 0.343]],
      [6, 20.5, [5.57, 0.51, -1.25], [4.3, 0.161, -0.42], 0],
      [6, 13, [4.61, 0.35, 1.89], [4.15, 0.071, -0.54], 3],
      [4, 26, [8.35, 3.03, -54.58, -1.735, 0.343], [8.42, 3.03, -51.3, -1.49, 0.686]],
    ]
  : null
const railShots = process.argv.includes('--rails')
  ? [
      [4, 0, [-1.52, 7.39, -5.87, 1.12, -0.41], [1.42, 7.39, -5.91, 0.712, -0.537]],
      [3.5, 0, [0.89, 7.39, 5.96, 2.062, -0.581], [-1.16, 7.39, 6.12, 2.851, -0.07]],
      [3.5, 0, [11.91, 3.69, 16.63, -0.29, -0.147], [11.81, 3.69, 13.21, -0.268, 0.266]],
      [3.75, 0, [8.77, 3.03, 27.49, -2.45, -0.243], [8.45, 3.03, 31.5, -2.142, -0.42]],
      [3.75, 0, [-8.49, 3.03, 29.46, 0.41, 0.044], [-8.41, 3.03, 25.56, 0.794, 0.195]],
    ]
  : null
const rate = 24
const viewport = { width: 1600, height: 900 }
const encoder = spawn(
  'gst-launch-1.0',
  [
    '-q',
    'fdsrc',
    '!',
    'image/jpeg,framerate=' + rate + '/1',
    '!',
    'jpegparse',
    '!',
    'jpegdec',
    '!',
    'videoconvert',
    '!',
    'video/x-raw,format=I420',
    '!',
    'x264enc',
    'speed-preset=fast',
    'pass=qual',
    'quantizer=17',
    'bitrate=13500',
    'threads=4',
    '!',
    'h264parse',
    '!',
    'mp4mux',
    'faststart=true',
    '!',
    'filesink',
    drone
      ? 'location=progress/Drone.mp4'
      : bridgeShots
        ? 'location=progress/Bridge.mp4'
        : stationShots
          ? 'location=progress/Tower.mp4'
          : wheelShots
            ? 'location=progress/Gondolas.mp4'
            : railShots
              ? 'location=progress/Railings.mp4'
              : streets
                ? 'location=progress/Streets.mp4'
                : crowd
                  ? 'location=progress/Crowd.mp4'
                  : shops
                    ? 'location=progress/River-Shops.mp4'
                    : store
                      ? 'location=progress/Tonbori-Mart.mp4'
                      : 'location=progress/Dotonbori.mp4',
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] }
)
const result = once(encoder, 'exit')
const finishedEarly = result.then(() => {
  throw new Error('Video encoder stopped')
})
finishedEarly.catch(() => {})
try {
  const page = await browser.newPage({ viewport })
  await page.goto((process.env.BASE_URL || 'http://localhost:5173/') + '?capture=1')
  await page.waitForFunction(() => window.test)
  const shots = streets
    ? [
        [3.75, 0, [-0.83, 7.39, -5.74, -0.066, -0.315], [0.93, 7.39, -6.21, 0.077, -0.116]],
        [3.5, 0, [-9.26, 3.03, -15.31, -0.145, -0.17], [-8.61, 3.03, -19.39, 0.104, 0.023]],
        [4.5, 3, [-7.16, 3.03, -52, 0.46, 0.091], [-7.69, 3.03, -57.76, 1.324, 0.337]],
        [3.5, 8, [12.57, 3.69, -27.01, -0.491, 0.015], [12.17, 3.69, -31.86, -0.77, 0.178]],
        [3.25, 0, [8.24, 3.03, 61, -1.045, 0.28], [8.22, 3.03, 57.06, -1.519, 0.343]],
        [3.5, 0, [6.74, 7.39, 0.221, 1.63, 0.007], [11.53, 7.39, 0.382, 1.537, 0.11]],
        [3.75, 2, [-10.35, 7.39, 0.14, -1.56, 0.105], [-15.68, 7.39, 0.17, -1.568, 0.221]],
        [3.75, 6, [-24.07, 7.39, -0.442, -1.67, 0.251], [-28.68, 7.39, -0.18, -1.39, 0.061]],
        [4, 0, [-7.48, 3.03, 50.31, 0.42, 0.172], [-8.38, 3.03, 45.38, 0.83, 0.329]],
      ]
    : crowd
      ? [
          [4, 0, [-8.22, 7.34, 0.04, 1.57, -0.156], [-4.245, 7.34, 0.09, 1.773, -0.12]],
          [3.25, 0, [-2.81, 6.97, 1.26, -0.205, -0.17], [-1.48, 7.03, 1.49, 0.37, -0.166]],
          [4.25, 0, [11.86, 3.66, 37.3, 2.84, -0.135], [11.94, 3.66, 41.15, 2.41, -0.092]],
          [3.25, 4, [13.37, 3.68, 39.16, 1.9, -0.116], [13.42, 3.68, 42.52, 1.284, -0.094]],
          [3.25, 0, [11.95, 3.69, 48.01, 1.97, -0.088], [11.66, 3.69, 51.29, 1.246, -0.065]],
          [3.5, 0, [16.39, 3.55, 46.95, 2.759, -0.17], [16.52, 3.51, 48.11, 2.93, -0.149]],
          [4.5, 0, [7.92, 3.12, 19.75, -1.922, -0.256], [7.96, 3.05, 16.34, -1.132, -0.171]],
        ]
      : shops
        ? [
            [4.5, 0, [13.83, 3.69, 14.26, 0.36, -0.064], [13.78, 3.69, 8.13, 0.51, -0.054]],
            [3.25, 0, [11.9, 3.69, 19.55, 2.5, 0.02], [11.37, 3.69, 23.02, 1.26, -0.03]],
            [4.5, 4, [11.55, 3.69, 37.9, 2.13, -0.057], [12.1, 3.69, 42.9, 1.17, -0.108]],
            [3.5, 9, [11.05, 3.69, 47.21, 2.03, -0.01], [11.24, 3.69, 51.61, 1.27, -0.059]],
            [3.25, 13, [-11.62, 3.69, 60.21, -1.24, -0.053], [-12.21, 3.69, 57.07, -1.9, -0.063]],
            [3.5, 17, [-11.45, 3.69, -24.14, -1.99, -0.01], [-11.84, 3.69, -21.02, -1.324, -0.081]],
            [3.5, 21, [-13.23, 3.69, -51.9, -1.845, -0.09], [-13.17, 3.69, -47.46, -1.39, -0.079]],
            [3.25, 25, [-11.87, 3.69, -32.95, -1.93, -0.062], [-11.49, 3.69, -29.5, -1.23, -0.042]],
            [3.75, 29, [-11.88, 3.69, 77.84, -1.27, -0.04], [-12.32, 3.69, 74.58, -1.994, -0.059]],
            [4, 33, [-11.81, 3.69, 65.02, -2.15, -0.035], [-12.27, 3.69, 69.14, -0.86, -0.01]],
          ]
        : store
          ? [
              [3.5, 0, [10.83, 3.69, 34.44, 0.037, -0.153], [10.76, 3.69, 33.89, 0.153, -0.137]],
              [5, 4, [11.05, 3.69, 30.5, 1.57, 0.055], [17.69, 3.7, 30.5, 1.55, -0.194]],
              [3.75, 10, [16.18, 3.69, 31.22, 0.571, -0.187], [17.41, 3.655, 28.33, 0.005, -0.211]],
              [3.5, 14, [22.48, 3.7, 30.92, 2.54, -0.155], [22.85, 3.65, 32.26, 3.16, -0.22]],
              [4.5, 18, [18.54, 3.695, 30.52, -1.54, -0.087], [12.52, 3.69, 30.52, -1.2, 0.1]],
              [3, 23, [12.95, 3.69, 34.15, -0.89, -0.204], [12.72, 3.69, 33.21, -1.14, -0.147]],
            ]
          : [
              [5, 0, [-7.47, 3.03, 51, 0.465, 0.268], [-8.22, 3.03, 44.5, 0.719, 0.225]],
              [4, 32, [-8.63, 3.03, -22, -0.33, 0.1], [-8.05, 3.03, -28.1, -0.051, 0.055]],
              [4, 61, [8.42, 3.03, -68, -2.31, 0.34], [8.38, 3.03, -62, -1.962, 0.64]],
              [4, 3, [0.9, 7.39, 6.38, 3.157, -0.035], [-0.8, 7.39, 6.38, 2.77, 0.145]],
              [4.5, 0, [-8.38, 3.03, 40, 0.919, 0.22], [-8.71, 3.03, 33.8, 1.33, 0.306]],
            ]
  async function writeFrame(t, v = null) {
    const src = await page.evaluate(
      ([v, t]) => {
        if (v) window.test.setView(v)
        window.test.draw(t)
        return document.querySelector('canvas').toDataURL('image/jpeg', 0.96).split(',')[1]
      },
      [v, t]
    )
    if (!encoder.stdin.write(Buffer.from(src, 'base64')))
      await Promise.race([once(encoder.stdin, 'drain'), finishedEarly])
  }
  if (drone) {
    await page.evaluate(() => window.test.setView('drone'))
    for (let i = 0; i < flightDuration * rate; i++) {
      await writeFrame(i / rate)
      if ((i + 1) % (4 * rate) === 0) console.log('Flight', (i + 1) / rate, '/', flightDuration, 'seconds')
    }
  } else {
    for (const [duration, start, a, b, car] of bridgeShots ??
      stationShots ??
      wheelShots ??
      railShots ??
      shots) {
      for (let i = 0; i < duration * rate; i++) {
        let u = i / (duration * rate - 1)
        const v = a.map((x, j) => x + (b[j] - x) * (j === 0 || j > 2 ? u * u * (3 - 2 * u) : u))
        if (car !== undefined) {
          const { x, y, z } = gondolaPose(car, start + i / rate)
          const [dx, dy, dz] = v
          v[0] += x
          v[1] += y
          v[2] += z
          v.push(Math.atan2(0.51 - dx, dz), Math.atan2(-dy, Math.hypot(dx - 0.51, dz)))
        } else v[1] += 0.008 * Math.sin((i / rate) * 9.55)
        await writeFrame(start + i / rate, v)
      }
      console.log('Completed shot', a)
    }
  }
} finally {
  encoder.stdin.end()
  await browser.close()
}
const [code] = await result
if (code !== 0) process.exitCode = 1
