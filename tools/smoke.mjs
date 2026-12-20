// Browser checks against the running app. Use CHROME to point at another
// Chromium installation and BASE_URL to check a preview server or a build.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--enable-gpu'],
})
const errors = []
const url = process.env.BASE_URL || 'http://localhost:5173/'
async function openPage(settings) {
  const page = await browser.newPage(settings)
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(url)
  await page.waitForSelector('body.ready', { timeout: 30000 })
  return page
}
try {
  const page = await openPage({ viewport: { width: 1180, height: 766 } })
  console.log(
    'renderer',
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    })
  )
  await page.waitForTimeout(700)
  await page.screenshot({ path: 'progress/controls.jpg', quality: 92 })
  await page.keyboard.press('h')
  assert.equal(await page.locator('dialog').isVisible(), true)
  await page.getByText('Lantern walk', { exact: false }).first().click()
  assert.equal(await page.locator('dialog').isVisible(), false)
  await page.keyboard.press('t')
  assert.equal(await page.locator('#tour').getAttribute('aria-pressed'), 'true')
  await page.keyboard.down('w')
  await page.waitForTimeout(440)
  await page.keyboard.up('w')
  assert.equal(await page.locator('#tour').getAttribute('aria-pressed'), 'false')
  await page.keyboard.press('m')
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'true')
  await page.keyboard.press('6')
  assert.equal(await page.locator('#notice').textContent(), 'Tonbori Mart')
  await page.keyboard.down('w')
  await page.waitForTimeout(3050)
  await page.keyboard.up('w')
  await page.keyboard.press('7')
  assert.equal(await page.locator('#notice').textContent(), 'Inside the shop')
  await page.keyboard.press('8')
  assert.equal(await page.locator('#notice').textContent(), 'Drinks aisle')
  await page.keyboard.press('9')
  assert.equal(await page.locator('#notice').textContent(), 'By the railing')
  await page.keyboard.press('b')
  assert.equal(await page.locator('#notice').textContent(), 'Takoyaki stand')
  await page.keyboard.press('b')
  assert.equal(await page.locator('#notice').textContent(), 'Sushi counter')
  await page.mouse.move(420, 300)
  await page.mouse.down()
  await page.mouse.move(617, 430, { steps: 4 })
  await page.mouse.up()
  await page.keyboard.press('m')
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false')
  await page.keyboard.press('4')
  await page.waitForTimeout(200)
  await page.close()
  const mobile = await openPage({ viewport: { width: 390, height: 846 }, isMobile: true, hasTouch: true })
  await mobile.waitForTimeout(640)
  await mobile.screenshot({ path: 'progress/mobile.jpg', quality: 92 })
  await mobile.locator('#help').tap()
  assert.equal(await mobile.locator('dialog').isVisible(), true)
  await mobile.screenshot({ path: 'progress/mobile-places.jpg', quality: 90 })
  await mobile.getByRole('button', { name: 'Ramen bar' }).tap()
  assert.equal(await mobile.locator('#notice').textContent(), 'Ramen bar')
  await mobile.locator('#help').tap()
  await mobile.getByRole('button', { name: /Tonbori Mart/ }).tap()
  assert.equal(await mobile.locator('dialog').isVisible(), false)
  await mobile.waitForTimeout(250)
  await mobile.screenshot({ path: 'progress/mobile-store.jpg', quality: 92 })
  await mobile.locator('#help').tap()
  await mobile.locator('#resume').tap()
  const cdp = await mobile.context().newCDPSession(mobile)
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  await touch('touchStart', [{ x: 80, y: 550, id: 1 }])
  await touch('touchMove', [{ x: 90, y: 470, id: 1 }])
  assert.equal(await mobile.locator('#stick').isVisible(), true)
  await touch('touchEnd', [])
  assert.equal(await mobile.locator('#stick').isVisible(), false)
  assert.deepEqual(errors, [])
  console.log('Desktop, keyboard, sound, guided mode and mobile checks passed.')
} finally {
  await browser.close()
}
