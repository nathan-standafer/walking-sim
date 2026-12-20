import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--enable-gpu'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await page.goto(process.env.BASE_URL || 'http://localhost:5173/')
  await page.waitForSelector('body.ready')
  const views = (process.env.VIEWS || 't').split(',')
  for (const view of views) {
    await page.keyboard.press(view)
    for (let i = 0; i < (views.length === 1 ? 3 : 1); i++) {
      const info = await page.evaluate(async () => {
        let last = performance.now(),
          times = []
        for (let i = 0; i < 100; i++) {
          await new Promise((r) => requestAnimationFrame(r))
          times.push(performance.now() - last)
          last = performance.now()
        }
        times.sort((a, b) => a - b)
        return {
          meanFps: Math.round(100000 / times.reduce((a, b) => a + b)),
          medianFrame: Math.round(times[50]),
          p95Frame: Math.round(times[95]),
          width: document.querySelector('canvas').width,
        }
      })
      console.log(view, info)
    }
  }
} finally {
  await browser.close()
}
