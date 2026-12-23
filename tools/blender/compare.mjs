// Matched camera sequences. The browser renders its own scene, independent of Cycles.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile, access } from 'node:fs/promises'

const dir = 'progress/flight'
const frames = [
  [1, 'Waterline'],
  [66, 'River cruise'],
  [119, 'Glico'],
  [214, 'Ebisubashi'],
  [283, 'Beyond the bridge'],
  [330, 'Lanterns'],
  [412, 'Gondolas'],
  [475, 'Ebisu Tower'],
]
const shots = Array.from({ length: 480 }, (_, i) => [i + 1, String(i + 1).padStart(4, '0')])
const ref = dir + '/reference'
await mkdir(ref, { recursive: true })
if (!process.argv.includes('--reuse')) {
  const views = JSON.parse(
    execFileSync('python3', ['tools/blender/flight.py', ...shots.map(([f]) => String(f))])
  )
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--enable-gpu', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
    page.on('pageerror', console.error)
    await page.goto('http://localhost:5173/?capture=1')
    await page.waitForFunction(() => window.test)
    for (const [i, [frame, id]] of shots.entries()) {
      const jpeg = await page.evaluate(
        ([frame, [x, h, z, yaw, tilt, lens, bank]]) => {
          const { camera, setView, draw } = window.test
          const r = Math.PI / 180
          setView([x, h, z, yaw * r, tilt * r, (Math.atan((36 * 9) / 16 / (2 * lens)) * 2) / r])
          // Blender's XYZ angles include a quarter turn between Y-up and Z-up.
          camera.rotation.set(tilt * r, -yaw * r, -bank * r, 'YZX')
          draw((frame - 1) / 24)
          return document.querySelector('canvas').toDataURL('image/jpeg', 0.963).split(',')[1]
        },
        [frame, views[i]]
      )
      await writeFile(ref + '/' + id + '.jpg', Buffer.from(jpeg, 'base64'))
      if (frame % 24 === 0) console.log('Three.js', frame, '/ 480')
    }
  } finally {
    await browser.close()
  }
}

// Both halves share the same compressed video frame, so they stay aligned
// during scrubbing, playback and slow browser repaints.
if (!process.argv.includes('--capture-only')) {
  const count = Number(process.env.COUNT || 480)
  if (!Number.isInteger(count) || count < 1 || count > 480) throw Error('Invalid COUNT')
  const combined = dir + '/compare.webm'
  if (!process.argv.includes('--repack')) {
    const branch = (index, folder, ext, format) => [
      'multifilesrc',
      'location=' + folder + '/%04d.' + ext,
      'index=1',
      'start-index=1',
      'stop-index=' + count,
      'caps=image/' + format + ',framerate=24/1',
      '!',
      format + 'dec',
      '!',
      'videoscale',
      'method=lanczos',
      '!',
      'videoconvert',
      '!',
      'video/x-raw,width=1280,height=720,format=RGB',
      '!',
      'queue',
      '!',
      'join.sink_' + index,
    ]
    const source = process.env.CYCLES_FRAMES || dir + '/finished'
    for (const [, id] of shots.slice(0, count)) {
      await access(ref + '/' + id + '.jpg')
      await access(source + '/' + id + '.png')
    }
    execFileSync('gst-launch-1.0', [
      '-q',
      'compositor',
      'name=join',
      'sink_0::xpos=0',
      'sink_1::xpos=1280',
      '!',
      'video/x-raw,width=2560,height=720,format=RGB,framerate=24/1',
      '!',
      'videoconvert',
      '!',
      'video/x-raw,format=I420,colorimetry=bt709',
      '!',
      'vp9enc',
      'end-usage=cq',
      'cq-level=21',
      'target-bitrate=17600000',
      'deadline=1000000',
      'cpu-used=4',
      'threads=5',
      'tile-columns=2',
      'row-mt=true',
      'keyframe-max-dist=24',
      '!',
      'webmmux',
      '!',
      'filesink',
      'location=' + combined,
      ...branch(0, ref, 'jpg', 'jpeg'),
      ...branch(1, source, 'png', 'png'),
    ])
  }
  const template = await readFile('tools/blender/compare.html', 'utf8')
  const movie = await readFile(combined)
  const output = count === 480 ? 'progress/Blender-Comparison.html' : dir + '/test-compare.html'
  const markers = frames.filter(([f]) => f <= count)
  await writeFile(
    output,
    template
      .replace(/['"]__CHAPTERS__['"]/, JSON.stringify(markers))
      .replace('__MOVIE__', movie.toString('base64'))
  )
  console.log('Wrote', output)
}
