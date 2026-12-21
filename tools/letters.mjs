import { venueAtlas } from './venue-art.mjs'
import { retailAtlas } from './store-art.mjs'
// Bake Japanese lettering so the in-game displays also work on systems
// without a Japanese font installed. Use a host with Noto CJK JP.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { makeSigns } from './sign-art.mjs'
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  if (!process.argv.includes('--type')) {
    const venues = await page.evaluate(venueAtlas)
    await writeFile('public/textures/venues.png', Buffer.from(venues.split(',')[1], 'base64'))
    if (!process.argv.includes('--venues')) {
      const retail = await page.evaluate(retailAtlas)
      await writeFile('public/textures/retail.png', Buffer.from(retail.split(',')[1], 'base64'))
    }
  }
  if (!process.argv.includes('--venues')) {
    const url = await page.evaluate(makeSigns)
    await writeFile('public/textures/type.png', Buffer.from(url.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}
