// Original lettering for the two shopping street gateways and the riverside.
// Bake once so Japanese type works even on machines without the fonts.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const art = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = 1792
    const c = canvas.getContext('2d')
    const fill = (x, y, w, h, color) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const text = (str, x, y, size, color, width, serif = false, weight = 800) => {
      c.font = weight + ' ' + size + 'px "Noto ' + (serif ? 'Serif' : 'Sans') + ' CJK JP", sans-serif'
      c.fillStyle = color
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(str, x, y - size * 0.049, width)
    }
    const ink = '#151423',
      ivory = '#fff2cc',
      orange = '#ef4a21',
      gold = '#edbc70'
    // Portal medallion and lettering, each 1024 by 384.
    for (let i = 0; i < 2; i++) {
      c.save()
      c.translate(i * 1024, 0)
      fill(0, 0, 1024, 384, i ? '#391817' : '#161523')
      for (const y of [11, 365]) fill(24, y, 976, 5, gold)
      c.translate(512, 79)
      for (let k = 0; k < 8; k++) {
        c.rotate(Math.PI / 4)
        fill(-9, -49, 18, 34, k % 2 === 0 ? orange : ivory)
      }
      c.translate(-512, -79)
      text(i ? '戎 橋 筋' : '心 斎 橋 筋', 512, 211, 139, ivory, 884, true)
      text(
        i ? 'E B I S U B A S H I   S U J I' : 'S H I N S A I B A S H I   S U J I',
        512,
        321,
        44,
        gold,
        960,
        false,
        600
      )
      c.restore()
    }
    const stores = [
      ['銀の時計', 'GIN • TOKEI', ink, ivory],
      ['大阪みやげ', 'OSAKA GIFTS', '#a42815', ivory],
      ['薬 と 化粧品', 'DRUG STORE', '#f7f2d8', '#116990'],
      ['心斎堂', 'BOOKS & MUSIC', '#f2c18c', '#281c1c'],
      ['喫茶 みどり', 'COFFEE', '#143f34', '#f4eac9'],
      ['靴と鞄', 'KUTSU & KABAN', '#5c2816', '#f9c058'],
      ['お菓子の森', 'SWEETS', '#f4ccdc', '#6c123c'],
      ['うどん 山水', 'SAN SUI', '#132340', '#fff8d8'],
      ['カラオケ', 'OPEN 24H', '#211541', '#ec7af9'],
      ['カメラ', 'PHOTO', '#d63118', '#fff4ea'],
      ['串かつ 真田', 'KUSHIKATSU', '#fff0bd', '#b91c04'],
      ['花のれん', 'HANANOREN', '#501127', '#ffdb9e'],
      ['焼肉 まるや', 'YAKINIKU', '#9e1912', '#fffde1'],
      ['道頓堀劇場', 'THEATER', '#391527', '#f39957'],
      ['河畔食堂', 'RESTAURANT', '#212327', '#f7e8cd'],
      ['大阪横丁', 'OSAKA YOKOCHO', '#faf6d4', '#db3614'],
    ]
    stores.forEach(([jp, en, bg, fg], i) => {
      const x = (i % 4) * 512,
        y = 384 + (i >> 2) * 128
      fill(x, y, 512, 128, bg)
      text(jp, x + 256, y + 48, 74, fg, 462, i % 3 === 0)
      text(en, x + 256, y + 105, 20, fg, 456)
    })
    for (let i = 0; i < 2; i++) {
      const x = i * 1024
      fill(x, 896, 1024, 256, i ? '#99212a' : '#174573')
      for (let j = 0; j < 14; j++)
        for (let k = 0; k < 3; k++) {
          c.beginPath()
          c.arc(x + 40 + j * 76, 1150, 36 - k * 8, Math.PI, Math.PI * 2)
          c.lineWidth = 3
          c.strokeStyle = '#ffffff88'
          c.stroke()
        }
      text(i ? '水の都　大阪' : 'とんぼりリバーウォーク', x + 512, 995, 86, ivory, 931, true)
      text(
        i ? 'O S A K A   •   D O T O N B O R I' : 'T O M B O R I   R I V E R   W A L K',
        x + 512,
        1080,
        34,
        ivory,
        944
      )
    }
    for (let k = 0; k < 4; k++) {
      const x = k * 512
      for (let i = 0; i < 6; i++) {
        const [jp, , bg, fg] = stores[(i * 3 + 2 * k) % 16]
        const y = 1152 + i * 64
        fill(x, y, 512, 64, bg)
        text(6 - i + 'F', x + 49, y + 31, 35, fg, 82)
        text(jp, x + 294, y + 30, 44, fg, 364, i % 2 === 1)
        fill(x, y + 60, 512, 4, ink)
        fill(x + 92, y, 3, 64, ink)
      }
    }
    // Backlit destination board over the boarding platform.
    c.save()
    c.translate(0, 1536)
    fill(0, 0, 2048, 256, '#ffce42')
    for (const y of [9, 242]) fill(8, y, 2032, 5, '#c03715')
    for (const x of [147, 1901]) {
      c.save()
      c.translate(x, 128)
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6)
        fill(-2, -77, 4, 77, ink)
        c.beginPath()
        c.arc(0, -82, 16, 0, 2 * Math.PI)
        c.fillStyle = ink
        c.fill()
        c.beginPath()
        c.arc(0, -82, 10, 0, 2 * Math.PI)
        c.fillStyle = orange
        c.fill()
      }
      c.restore()
    }
    text('道頓堀大観覧車', 534, 94, 82, '#9c2721', 518, true)
    text('D O T O N B O R I', 534, 177, 49, ink, 465)
    fill(846, 43, 5, 170, '#af471e')
    text('えびすタワー', 1310, 122, 165, ink, 821)
    c.restore()
    return canvas.toDataURL('image/png')
  })
  await writeFile('public/textures/street.png', Buffer.from(art.split(',')[1], 'base64'))
} finally {
  await browser.close()
}
