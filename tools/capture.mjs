import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-gpu', '--enable-unsafe-swiftshader'],
})
try {
  const width = Number(process.env.W || 1280),
    height = Number(process.env.H || 800)
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('console', (m) => console.log(m.text()))
  page.on('pageerror', (m) => console.error(m))
  await page.goto('http://localhost:5173/?capture=1')
  await page.waitForFunction(() => window.test, undefined, { timeout: 45000 })
  for (const v of process.argv.slice(2)) {
    console.time(v)
    const view = v.includes(',') ? v.split(',').map(Number) : Number(v)
    await page.evaluate(
      ([v, t]) => {
        window.test.setView(v)
        window.test.draw(t)
      },
      [view, Number(process.env.T || 0)]
    )
    await page.screenshot({
      path: 'progress/' + (process.env.TAG || 'mart') + '-' + v + '.jpg',
      quality: 94,
      timeout: 60000,
    })
    console.timeEnd(v)
  }
} finally {
  await browser.close()
}
