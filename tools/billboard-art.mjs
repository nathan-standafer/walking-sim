// Bake secondary ad faces at print scale. Font rendering happens once, off-line.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 3584
    const c = canvas.getContext('2d')
    let seed = 74
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const tau = Math.PI * 2
    function rect(x, y, w, h, color) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    function fade(y, h, ...colors) {
      const g = c.createLinearGradient(0, y, 0, y + h)
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
      return g
    }
    function shape(color, ...path) {
      c.fillStyle = color
      c.beginPath()
      for (const [x, y] of path) c.lineTo(x, y)
      c.closePath()
      c.fill()
    }
    function circle(x, y, r, color) {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      c.fill()
    }
    function print(str, x, y, w, h, color, font = '"Noto Sans CJK JP"', stroke, weight = 900) {
      c.save()
      c.translate(x, y)
      c.font = weight + ' 256px ' + font
      c.textAlign = 'center'
      const a = c.measureText(str)
      c.scale(w / a.width, h / (a.actualBoundingBoxAscent + a.actualBoundingBoxDescent))
      const offset = (a.actualBoundingBoxAscent - a.actualBoundingBoxDescent) / 2
      c.lineJoin = 'round'
      if (stroke) {
        c.strokeStyle = stroke
        c.lineWidth = 9
        c.strokeText(str, 0, offset)
      }
      c.fillStyle = color
      c.fillText(str, 0, offset)
      c.restore()
    }
    function face(x, y, w, h, color, draw) {
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      rect(0, 0, w, h, color)
      draw()
      c.restore()
    }
    const white = '#fffdf6',
      blue = '#031677',
      red = '#e5112b',
      gold = '#ffde13'
    face(0, 0, 1536, 1024, fade(0, 1024, '#001267', '#019bee', '#001da4'), () => {
      for (let x = 1; x < 1536; x += 9) rect(x, 0, 3, 1024, '#88f3ff77')
      print('お部屋探しは', 768, 91, 720, 89, white)
      for (let j = 36; j >= 0; j -= 6)
        print('CHINTAI', 746 + j, 492 + j, 1430, 568, j ? blue : white, 'Arial', j ? blue : white)
      rect(55, 848, 890, 132, blue)
      print('毎週水曜日発売', 500, 915, 809, 85, gold)
      rect(996, 837, 488, 155, red)
      print('賃貸', 1137, 913, 238, 108, white)
      print('住宅', 1365, 887, 150, 52, white)
      print('ニュース', 1365, 948, 181, 47, white)
    })
    face(0, 1024, 1536, 1200, fade(0, 1200, '#f8fcff', '#b6ddff'), () => {
      rect(188, 52, 1160, 892, '#0828a1')
      shape('#19c63b', [380, 190], [663, 190], [663, 660], [1154, 660], [1154, 844], [380, 844])
      shape('#ffcf00', [701, 182], [1160, 182], [1160, 401], [907, 401], [907, 588], [701, 588])
      shape(white, [788, 241], [1093, 239], [937, 522], [650, 585])
      shape('#0782cd', [808, 255], [1065, 255], [921, 502], [683, 555])
      rect(0, 978, 1536, 222, '#0229a4')
      print('日商エステム', 768, 1085, 1456, 167, white, undefined, null, 700)
    })
    face(0, 2224, 1536, 752, fade(0, 752, '#367ac0', '#ff746a', '#ffdf55'), () => {
      circle(1198, 488, 215, '#ffeb9b')
      for (let i = 0; i < 85; i++) {
        const h = random() * 290 + 26
        const x = 1536 * random()
        rect(x, 752 - h, 89, h, '#252852')
        for (let j = 1; j < h / 20; j++)
          for (let k = 0; k < 5; k++) if (random() < 0.33) rect(x + 15 * k, 752 - 20 * j, 8, 7, '#ffaf54')
      }
      print('おいしさと健康', 676, 285, 1162, 175, white, undefined, '#911737')
      print('江 崎 グ リ コ', 733, 565, 731, 115, white, undefined, '#562853')
    })
    face(1536, 0, 1024, 1280, '#151e8f', () => {
      c.save()
      c.translate(512, 494)
      for (let j = 0; j < 210; j++) {
        c.rotate(tau / 210)
        shape(
          [white, '#54f7ff', '#ff367b', '#ffe620', '#7c9dff'][Math.floor(random() * 5)],
          [-14, 130],
          [27, 164],
          [0, 362 + random() * 723]
        )
      }
      c.restore()
      circle(512, 494, 377, white)
      circle(512, 494, 355, '#00b74b')
      c.save()
      c.transform(1, 0, -0.18, 1, 95, 0)
      print('P!', 512, 476, 487, 426, white, 'Arial')
      c.restore()
      print('ピップ', 512, 1092, 929, 240, '#ffea22', undefined, red)
    })
    // Star field and a backlit Osaka skyline for the opposite bank.
    face(1536, 1280, 1024, 1424, fade(0, 1424, '#020717', '#03519f', '#65bffe', '#202e70'), () => {
      for (let i = 0; i < 800; i++) {
        circle(random() * 1024, random() * 907, 0.5 + random() * 2, '#cdf2ff')
      }
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.ellipse(601, 877, 985, 232, -0.46, 0, tau)
        c.strokeStyle = ['#62cdff', '#ecf9ff', '#829eff'][i]
        c.lineWidth = 9 - i * 2
        c.stroke()
        c.translate(0, 16)
      }
      for (let i = 0; i < 46; i++) {
        const x = random() * 1024,
          h = 100 + random() * 400
        const y = 1350 - h
        rect(x, y, 93, h + 60, '#061339')
        rect(x + 68, y, 25, h + 60, '#0e2162')
        rect(x + 9, y - 12, 61, 15, '#011235')
        for (let j = 0; j < h / 14; j++)
          for (let k = 0; k < 6; k++)
            if (random() < 0.43)
              rect(x + 4 + k * 14, y + 8 + j * 14, 7, 6, random() > 0.66 ? '#f8c483' : '#90c5ff')
      }
      print('R E G Z A', 512, 257, 934, 149, white, 'Arial', null, 400)
      print('光を、もっと。', 517, 465, 556, 57, white, undefined, null, 500)
      print('4K  ULTRA  HD', 504, 1253, 456, 43, white, 'Arial')
    })
    face(1536, 2704, 1024, 720, '#b8001f', () => {
      for (let i = 0; i < 54; i++) {
        const a = (i * tau) / 54
        shape(
          '#ef252d',
          [512, 290],
          [512 + Math.cos(a) * 922, 290 + Math.sin(a) * 922],
          [512 + Math.cos(a + 0.055) * 922, 290 + Math.sin(a + 0.055) * 922]
        )
      }
      print('大阪名物', 512, 142, 560, 114, white)
      print('串かつ', 512, 405, 962, 302, gold, '"Noto Serif CJK JP"', '#1e0e20')
      rect(0, 600, 1024, 120, '#13121e')
      print('一 本 入 魂', 512, 660, 675, 77, white)
    })
    // Printed bursts framing a tall calligraphic panel.
    face(2560, 0, 1024, 2880, fade(0, 2880, '#ee0552', '#fa870e', '#af0e52'), () => {
      for (let j = 0; j < 145; j++) {
        const x = random() * 1014,
          y = random() * 2880
        const r = 120 + random() * 350
        for (let k = 0; k < 3; k++) {
          const pts = []
          for (let i = 0; i < 30; i++) {
            const a = (i / 30) * tau + j
            const d = r * (i % 2 ? 0.41 : 0.99) * (1 - 0.135 * k)
            pts.push([x + d * Math.cos(a), y + d * Math.sin(a)])
          }
          shape([white, '#ff4260', j % 3 ? '#fc9f9e' : '#ffb853'][k], ...pts)
        }
      }
      rect(540, 84, 430, 2712, '#fffbef')
      Array.from('力を合わせよう日本').forEach((ch, i) =>
        print(ch, 755, 288 + 272 * i, 281, 245, '#201427', '"Noto Serif CJK JP"', null, 700)
      )
      print('道頓堀', 755, 2660, 303, 70, red)
    })
    face(0, 2976, 1536, 416, fade(0, 416, '#facf7e', '#fbecd1', '#fc9989'), () => {
      // Rotated to hang vertically across the runner's right edge.
      c.save()
      c.translate(1536, 0)
      c.rotate(Math.PI / 2)
      Array.from('みんなに笑顔を届けたい').forEach((ch, i) =>
        print(ch, 208, 105 + 116 * i, 323, 101, '#101132', '"Noto Serif CJK JP"')
      )
      circle(115, 1452, 33, '#101132')
      circle(115, 1452, 18, '#fc9989')
      c.restore()
    })
    return canvas.toDataURL('image/png')
  })
  await writeFile('public/textures/boards.png', Buffer.from(image.split(',')[1], 'base64'))
} finally {
  await browser.close()
}
