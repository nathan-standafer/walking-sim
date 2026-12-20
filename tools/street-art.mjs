// Original lettering for the two shopping street gateways and the riverside.
// Bake once so Japanese type works even on machines without the fonts.
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const poster = await readFile(new URL('./art/sakura.png', import.meta.url), 'base64')
  const art = await page.evaluate(async (poster) => {
    const canvas = document.createElement('canvas')
    canvas.width = 2048
    canvas.height = 3072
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
    text('動かへんて思てた？', 1024, 130, 175, ink, 1456)
    c.restore()

    // Station fascia, with a separate small sign mounted on the silver bow.
    fill(0, 1792, 2048, 256, '#0c0c12')
    for (const x of [33, 1618]) for (let i = 0; i < 3; i++) fill(x, 1848 + 55 * i, 397, 33, '#ffdc1a')
    c.lineJoin = 'round'
    text('ドン・キホーテ', 1024, 1922, 208, '#ffdb13', 1092)
    c.lineWidth = 10
    c.strokeStyle = '#ffdb13'
    c.strokeText('ドン・キホーテ', 1024, 1912, 1092)
    fill(0, 2048, 768, 176, '#16151a')
    text('驚安の殿堂', 384, 2137, 149, '#fff7e9', 741)

    // Individually framed shop lanterns and an illustrated sushi chef.
    const paper = '#fff0ce'
    for (const [i, ch] of [...'がんこ寿司'].entries()) {
      const x = 768 + i * 256
      fill(x, 2048, 256, 256, paper)
      c.save()
      c.translate(x + 128, 2178)
      c.rotate([-0.12, 0.13, -0.06, 0.08, -0.04][i])
      text(ch, 0, 0, 217, '#321d16', 220, true, 900)
      c.strokeStyle = '#321d16'
      c.lineWidth = 6
      c.strokeText(ch, 0, -11, 220)
      c.restore()
    }
    fill(768, 2304, 256, 256, paper)
    function oval(x, y, rx, ry, col, stroke = true) {
      c.beginPath()
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
      c.fillStyle = col
      c.fill()
      if (stroke) c.stroke()
    }
    c.lineWidth = 6
    c.strokeStyle = ink
    for (const side of [-1, 1]) oval(896 + side * 99, 2449, 15, 25, '#ffbc84')
    oval(896, 2441, 91, 95, '#ffca93')
    oval(896, 2369, 86, 39, ink)
    fill(805, 2369, 182, 27, 'white')
    fill(804, 2389, 184, 5, '#c41212')
    oval(896, 2380, 11, 11, '#be1711', false)
    for (const side of [-1, 1]) {
      c.save()
      c.translate(896 + side * 41, 2426)
      c.rotate(-0.24 * side)
      fill(-29, -16, 58, 11, ink)
      oval(0, 7, 29, 20, '#fff9ed')
      oval(-side * 5, 6, 6, 9, ink, false)
      fill(-31, 1, 62, 3, ink)
      c.restore()
    }
    oval(896, 2457, 16, 11, '#e89868')
    c.beginPath()
    c.moveTo(858, 2480)
    c.quadraticCurveTo(896, 2518, 934, 2480)
    c.stroke()
    const vertical = (s, x, y, w, h, bg, fg, serif) => {
      fill(x, y, w, h, bg)
      const step = (h - 28) / s.length
      for (const [i, ch] of [...s].entries())
        text(ch, x + w / 2, y + 14 + step * (i + 0.5), step * 0.97, fg, w * 0.92, serif)
    }
    vertical('旨くて安い', 0, 2240, 186, 832, paper, '#41241a', true)
    vertical('運行再開‼', 192, 2240, 174, 832, '#ffda4c', ink)
    vertical('道頓堀大観覧車', 372, 2240, 174, 832, '#ffdc4a', ink)
    vertical('がんばり', 552, 2240, 178, 832, '#e65a27', paper, true)
    fill(768, 2560, 512, 512, '#ffe59e')
    for (let i = 0; i < 3; i++) {
      c.save()
      c.translate(1024, 2815)
      c.rotate((i * Math.PI) / 3)
      fill(-2, -255, 4, 510, '#cf9a59')
      c.restore()
    }
    oval(1024, 2828, 138, 142, '#be2518', false)
    text('M', 1024, 2824, 238, ivory, 265, true)
    text('Yakiniku', 1024, 2626, 54, '#662817', 416, true)
    text('焼', 823, 2800, 76, ink, 82, true)
    text('肉', 823, 2892, 76, ink, 82, true)
    text('松', 1226, 2788, 70, ink, 81, true)
    text('阪', 1226, 2872, 70, ink, 81, true)
    text('牛', 1226, 2956, 70, ink, 81, true)

    // Upright illuminated advertisement and opposite bank pharmacy.
    fill(1280, 2304, 544, 768, '#f92482')
    const ad = new Image()
    ad.src = 'data:image/png;base64,' + poster
    await ad.decode()
    c.drawImage(ad, 1302, 2322, 500, 730)
    fill(1824, 2304, 224, 384, '#d22918')
    text('ツル', 1936, 2371, 85, 'white', 210)
    text('ハ', 1936, 2462, 93, 'white', 168)
    text('ドラッグ', 1936, 2557, 55, 'white', 209)
    text('薬', 1936, 2642, 74, '#ffdd36', 152)
    c.save()
    c.translate(1824, 2688)
    c.scale(224 / 900, 1)
    fill(0, 0, 900, 384, '#b12320')
    text('大阪名物', 450, 108, 187, paper, 835, true)
    text('た こ 焼 き', 450, 260, 115, paper, 788)
    fill(0, 323, 900, 61, '#1925a8')
    text('T A K O Y A K I    •    O S A K A', 450, 354, 41, 'white', 781)
    c.restore()
    fill(1024, 2304, 256, 256, '#e85419')
    text('免税', 1152, 2393, 103, '#ffffcc', 230)
    text('TAX FREE', 1152, 2504, 48, 'white', 229)
    return canvas.toDataURL('image/png')
  }, poster)
  await writeFile('public/textures/street.png', Buffer.from(art.split(',')[1], 'base64'))
} finally {
  await browser.close()
}
