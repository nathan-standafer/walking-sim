// Original shop identity, price tickets, aisle, till and refrigeration signage.
export function retailAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 2304
  const ctx = canvas.getContext('2d')
  const green = '#008873',
    navy = '#162746',
    yellow = '#ffb229',
    red = '#c82324',
    white = '#fffef8'
  const fill = (x, y, w, h, color) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function word(text, x, y, h, color, width = 1800, weight = 900) {
    ctx.font = weight + ' ' + h + 'px "Noto Sans CJK JP",sans-serif'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(text, x, y, width)
  }
  function stripes(x, y, w, h) {
    fill(x, y, w, h, green)
    fill(x, y + h * 0.53, w, h * 0.21, yellow)
    fill(x, y + h * 0.77, w, h * 0.23, navy)
  }
  fill(0, 0, 2048, 2048, white)
  stripes(0, 8, 2048, 174)
  fill(544, 0, 960, 194, white)
  fill(574, 25, 136, 141, green)
  word('T', 592, 76, 116, white, 90)
  word('24', 638, 125, 49, '#ffe63b')
  word('とんぼりマート', 735, 83, 110, navy, 730)
  word('T O N B O R I    M A R T', 744, 145, 29, green, 528)
  word('道頓堀店', 1312, 142, 31, green, 155)
  const sections = [
    ['お菓子', 'SNACKS'],
    ['カップ麺', 'INSTANT NOODLES'],
    ['お飲み物', 'COLD DRINKS'],
    ['お会計', 'CHECKOUT'],
    ['珈琲', 'COFFEE'],
    ['おにぎり', 'RICE BALLS'],
    ['お茶', 'TEA'],
    ['ジュース', 'JUICE'],
  ]
  sections.forEach(([name, en], i) => {
    const x = (i % 2) * 1024,
      y = 204 + Math.floor(i / 2) * 216
    fill(x, y, 1024, 206, navy)
    fill(x, y, 204, 206, [green, '#df6231', green, '#cc3728'][i % 4])
    word('0' + (i + 1), x + 32, y + 93, 98, white, 138)
    word(name, x + 252, y + 91, 94, white, 430)
    word(en, x + 698, y + 115, 34, '#fffaf0', 277)
    fill(x, y + 191, 1024, 15, yellow)
  })
  for (let i = 0; i < 16; i++) {
    const x = (i % 8) * 256,
      y = 1070 + Math.floor(i / 8) * 128
    fill(x + 4, y + 3, 248, 123, i % 4 === 0 ? '#ffe72e' : white)
    fill(x + 4, y + 3, 248, 32, i % 4 === 0 ? red : green)
    word(
      ['今だけお買得！', 'とんぼりマート', 'おすすめ商品', '人気商品'][i % 4],
      x + 18,
      y + 17,
      24,
      white,
      195
    )
    word(
      '¥' + [178, 118, 198, 158, 138, 148, 228, 188, 108, 162, 120, 155, 210, 228, 248, 218][i],
      x + 10,
      y + 72,
      71,
      i % 4 === 0 ? red : navy,
      155
    )
    word('税込', x + 176, y + 64, 24, navy)
    for (let k = 0; k < 39; k++) fill(x + 173 + k * 1.8, y + 84, ((k * k * 13) % 7) * 0.22, 26, '#222')
    fill(x + 4, y + 116, 248, 10, navy)
  }
  fill(0, 1340, 960, 320, green)
  word('ありがとうございました', 40, 1430, 102, white, 880)
  word('THANK YOU   •   TONBORI  MART', 52, 1550, 52, '#f8eacb', 850)
  stripes(0, 1618, 960, 42)
  fill(980, 1340, 520, 320, navy)
  word('とんぼりマート', 1005, 1390, 52, white, 440)
  word('お預り', 1005, 1490, 32, white)
  word('¥  0', 1262, 1478, 68, '#95eac8')
  fill(994, 1550, 490, 80, green)
  word('ポイントカードをお持ちですか？', 1011, 1588, 27, white, 451)
  fill(1520, 1340, 528, 320, '#f6ca22')
  word('揚げたて！', 1542, 1420, 86, red, 476)
  word('からあげ', 1542, 1554, 91, navy, 324)
  word('¥240', 1884, 1560, 49, red, 148)
  fill(0, 1670, 1024, 365, green)
  word('←  自動ドア  →', 45, 1800, 113, white, 910)
  word('A U T O M A T I C     D O O R', 64, 1930, 48, white, 880)
  fill(1040, 1670, 1008, 370, white)
  word('とんぼりマート', 1080, 1747, 64, green)
  word('24', 1714, 1854, 224, red, 295)
  word('年中無休', 1070, 1871, 125, navy, 592)
  stripes(1040, 1970, 1008, 66)
  for (let i = 0; i < 4; i++) {
    const x = i * 512
    const tone = ['#c34934', '#007376', '#a11946', '#182f49'][i]
    fill(x, 2048, 512, 256, '#fcf7e5')
    fill(x + 7, 2054, 498, 55, tone)
    word('手巻おにぎり', x + 40, 2082, 41, white, 430)
    word(['紅しゃけ', 'ツナマヨ', '紀州梅', '昆布'][i], x + 36, 2178, 98, navy, 404)
    word('国産米使用   138円', x + 38, 2254, 37, tone, 391)
    fill(x + 7, 2288, 498, 10, tone)
  }
  return canvas.toDataURL()
}
