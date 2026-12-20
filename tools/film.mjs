// Silent in-engine preview. Requires Chromium and GStreamer with x264.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
})
const store = process.argv.includes('--store')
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
    store ? 'location=progress/Tonbori-Mart.mp4' : 'location=progress/Dotonbori.mp4',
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
  await page.goto('http://localhost:5173/?capture=1')
  await page.waitForFunction(() => window.test)
  const shots = store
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
  for (const [duration, start, a, b] of shots) {
    for (let i = 0; i < duration * rate; i++) {
      let u = i / (duration * rate - 1)
      const v = a.map((x, j) => x + (b[j] - x) * (j === 0 || j > 2 ? u * u * (3 - 2 * u) : u))
      v[1] += 0.008 * Math.sin((i / rate) * 9.55)
      const src = await page.evaluate(
        ([v, t]) => {
          window.test.setView(v)
          window.test.draw(t)
          return document.querySelector('canvas').toDataURL('image/jpeg', 0.96).split(',')[1]
        },
        [v, start + i / rate]
      )
      if (!encoder.stdin.write(Buffer.from(src, 'base64')))
        await Promise.race([once(encoder.stdin, 'drain'), finishedEarly])
    }
    console.log('Completed shot', a)
  }
} finally {
  encoder.stdin.end()
  await browser.close()
}
const [code] = await result
if (code !== 0) process.exitCode = 1
