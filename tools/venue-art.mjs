// Baked at print resolution for the shops along the promenade.
// Two fascia designs and a menu for each kind of business, then small fittings.
export function venueAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')
  const navy = '#112336',
    ink = '#231819',
    cream = '#ffe8bc',
    red = '#af1710',
    gold = '#db9f52'
  const fill = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function label(text, x, y, h, color, w = 1900, serif = false) {
    c.font = '900 ' + h + 'px "Noto ' + (serif ? 'Serif' : 'Sans') + ' CJK JP",serif'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillStyle = color
    c.fillText(text, x, y - h * 0.04, w)
  }
  function frame(x, y, w, h, color, line = 2) {
    c.strokeStyle = color
    c.lineWidth = line
    c.strokeRect(x, y, w, h)
  }
  const rows = [
    [
      '炉端焼き　はなび',
      '大衆酒場　かもめ',
      '炭火焼',
      'さしみ',
      '本日のおすすめ',
      '鯛のお造り  980',
      'だし巻き玉子  580',
      '串焼き盛り  880',
      '枝 豆  380',
    ],
    [
      'まるいちマート',
      'なにわストア',
      '24 H',
      'OPEN',
      '本日のお買得',
      'おにぎり  158',
      '緑茶  120',
      '大阪サイダー  240',
      '珈琲  150',
    ],
    [
      'たこやき　千鳥',
      'たこ焼処　まる福',
      '大阪名物',
      '焼きたて',
      'たこ焼き',
      '特製ソース',
      '８個   600',
      '12 個   880',
      'ねぎ塩 +100',
    ],
    [
      '江戸前鮨　澪',
      '鮨処　しおさい',
      'にぎり',
      '旬の魚',
      'おまかせ',
      '松   12,000',
      '竹    8,000',
      '梅    5,000',
      '握り十貫   3,800',
    ],
    [
      '中華そば　灯',
      'らぁめん　一心',
      '自家製麺',
      '濃厚豚骨',
      'とんこつ',
      'ラーメン   850',
      '味 玉   120',
      '替え玉   150',
      '焼餃子   450',
    ],
    [
      '洋 食　こはる',
      'ビストロ　灯台',
      'BISTRO',
      'VIN',
      '本日のおすすめ',
      '鴨のコンフィ  1,480',
      '鮮魚のマリネ  1,280',
      '牛ハラミ  1,680',
      'グラスワイン  680',
    ],
    [
      '道頓堀　味の小路',
      'なにわ横丁',
      '飲食街',
      '大阪',
      '館内ご案内',
      '４階　すき焼き',
      '３階　焼肉',
      '２階　居酒屋',
      '１階　鮨',
    ],
    [
      '鉄板焼　こてつ',
      'お好み焼き　道楽',
      '粉もん',
      '大阪名物',
      '鉄板料理',
      '豚 玉   980',
      '焼そば   880',
      'とん平焼   780',
      'いか焼   680',
    ],
  ]
  rows.forEach((a, i) => {
    for (let j = 0; j < 2; j++) {
      const x = j * 1024,
        y = i * 128
      const bg = [
        navy,
        cream,
        '#04616d',
        '#193160',
        red,
        '#30201e',
        cream,
        navy,
        '#310c0a',
        red,
        '#1f2c27',
        '#561523',
        ink,
        navy,
        red,
        cream,
      ][2 * i + j]
      const fg = bg === cream ? ink : cream
      fill(x, y, 1024, 128, bg)
      frame(x + 7, y + 8, 1010, 112, i === 1 ? '#8be2ba' : gold, 3)
      for (const k of [-1, 1]) {
        const m = x + 512 + k * 393
        fill(m - 83, y + 24, 166, 80, bg === red ? ink : i === 1 ? '#eee3bf' : red)
        label(a[2 + (k > 0 ? 1 : 0)], m, y + 62, 36, i === 1 ? navy : cream, 148, i !== 1)
      }
      label(a[j], x + 512, y + 61, 82, fg, 564, i !== 1)
      const shade = c.createLinearGradient(0, y, 0, y + 128)
      shade.addColorStop(0, '#0006')
      shade.addColorStop(0.2, '#fff1')
      shade.addColorStop(0.7, '#0000')
      shade.addColorStop(1, '#0003')
      fill(x, y, 1024, 128, shade)
    }
    const x = 256 * i,
      y = 1024,
      dark = i === 0 || i === 5 || i === 6
    fill(x, y, 256, 384, dark ? '#231e1c' : i === 2 ? red : '#fde6bf')
    frame(x + 8, y + 8, 240, 368, gold, 3)
    frame(x + 13, y + 13, 230, 358, gold, 1)
    label(a[4], x + 128, y + 49, 36, dark ? gold : i === 2 ? cream : red, 209, true)
    fill(x + 27, y + 82, 202, 2, gold)
    for (let j = 0; j < 4; j++)
      label(a[j + 5], x + 128, y + 119 + j * 59, i === 3 ? 31 : 27, dark || i === 2 ? cream : ink, 210, true)
    label(
      i === 6 ? '道 頓 堀' : '価 格 は 税 込 ・ 円',
      x + 128,
      y + 347,
      14,
      dark || i === 2 ? gold : red,
      180
    )
  })
  // The mini marts use aisle labels, leaving their menu slot for the arcade.
  fill(256, 1024, 256, 384, cream)
  frame(267, 1034, 234, 364, gold, 4)
  for (const [i, char] of [...'飲食街'].entries()) label(char, 384, 1105 + 110 * i, 101, ink, 165, true)
  // Vending machine. The buttons and coin slot stand proud of this face.
  fill(0, 1408, 384, 640, '#dbd6c7')
  frame(7, 1414, 370, 625, '#736a65', 5)
  fill(21, 1427, 342, 81, '#fff1c6')
  label('食 券', 193, 1461, 50, ink, 200, true)
  label('MEAL TICKETS', 192, 1494, 13, ink)
  fill(21, 1520, 342, 358, '#272425')
  const dishes = [
    '豚骨',
    '味玉',
    '醤油',
    '塩',
    '味噌',
    '辛麺',
    '焼餃子',
    '唐揚げ',
    '炒飯',
    'ねぎ',
    '海苔',
    '高菜',
    '生ビール',
    'ウーロン茶',
    'ラムネ',
    '替え玉',
  ]
  for (let i = 0; i < 36; i++) {
    const x = 29 + (i % 6) * 55,
      y = 1531 + Math.floor(i / 6) * 57
    fill(x, y, 50, 42, i < 6 ? '#ffb740' : i < 18 ? '#fff4db' : '#bee1fe')
    label(dishes[i % 16], x + 25, y + 11, 13, ink, 48)
    label(
      [850, 950, 820, 780, 900, 980, 450, 400, 500, 100, 120, 180, 480, 250, 320, 150][i % 16] + '円',
      x + 25,
      y + 29,
      12,
      red
    )
    fill(x + 16, y + 44, 18, 4, '#86ff69')
  }
  fill(31, 1894, 129, 59, '#2c3434')
  label('1,000 円', 96, 1922, 23, '#7ee591')
  fill(205, 1897, 134, 51, '#664d3e')
  label('おつり', 270, 1922, 22, cream)
  fill(49, 1975, 289, 39, ink)
  for (let i = 0; i < 3; i++) {
    const x = 384 + i * 336
    fill(x, 1408, 336, 144, cream)
    frame(x + 4, 1412, 328, 136, red, 5)
    label(['ねぎたこ', 'チーズたこ', '明太マヨ'][i], x + 168, 1449, 51, ink, 312, true)
    label(['700', '750', '750'][i] + ' 円', x + 168, 1510, 44, red, 225)
    fill(x, 1552, 336, 146, [navy, red, '#315345'][i])
    frame(x + 6, 1558, 324, 134, gold)
    label(['大阪みやげ', '免 税', '抹茶菓子'][i], x + 168, 1603, 49, cream, 303, true)
    label(['OSAKA GIFTS', 'TAX FREE', 'MATCHA'][i], x + 168, 1660, 25, gold)
  }
  // Painted characters wrapped around the paper lantern meshes.
  for (let i = 0; i < 5; i++) {
    const x = 1408 + i * 128
    const kanji = ['居酒屋', 'たこ焼', '鮨', '拉麺', '鉄板焼'][i]
    for (let j = 0; j < kanji.length; j++)
      label(kanji[j], x + 64, 1415 + (318 * (j + 0.5)) / kanji.length, 97, ink, 122, true)
  }
  for (let i = 0; i < 8; i++) {
    const x = 384 + i * 208
    fill(x, 1740, 208, 308, [red, navy, ink, '#873217'][i % 4])
    frame(x + 9, 1749, 190, 290, gold, 2)
    label(['串焼', '酒処', '名物', '鮨', '麺', '葡萄', '旬', '鉄板'][i], x + 104, 1862, 105, cream, 171, true)
    label('道 頓 堀', x + 104, 1984, 29, gold, 146)
  }
  return canvas.toDataURL()
}
