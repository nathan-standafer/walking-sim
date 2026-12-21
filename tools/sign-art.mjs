// Backlit tenant signs. Draw once, then share a single mipmapped atlas.
export function makeSigns() {
  const art = document.createElement('canvas')
  art.width = 4096
  art.height = 4096
  const ctx = art.getContext('2d')
  ctx.scale(2, 2)
  const labels = [
    ['つぼらや', '#061838', '#a4faff'],
    ['かに道楽', '#fff4d8', '#242339'],
    ['道頓堀', '#bc0519', '#fff1b4'],
    ['大阪王将', '#ff3b0c', '#fffac5'],
    ['海鮮居酒屋', '#11101d', '#ffdb76'],
    ['串かつ', '#ffde53', '#171521'],
    ['カラオケ', '#071268', '#fefcff'],
    ['焼肉一番', '#0e0b11', '#ff2234'],
    ['旨い安い', '#fffaea', '#531d22'],
    ['がんこすし', '#fff9e5', '#121321'],
    ['たこ焼', '#fffaff', '#fb1700'],
    ['ラーメン', '#c30e17', '#ffe584'],
    ['大阪名物', '#382436', '#fff9da'],
    ['千日前', '#121627', '#ff77e4'],
    ['とんぼり', '#05207b', '#7feaff'],
    ['日本料理', '#f8eee3', '#210903'],
    ['道頓堀川', '#113f87', '#fcfcff'],
    ['薬 化粧品', '#008759', '#efffaf'],
    ['激安の殿堂', '#c02913', '#fffe9e'],
    ['新世界', '#150f22', '#4effdd'],
    ['餃 子', '#fff2dc', '#fb2a21'],
    ['立呑み', '#dd3015', '#fff1ce'],
    ['難 波', '#1c1f4a', '#ffaaff'],
    ['お好み焼', '#fdab13', '#110f1c'],
  ]
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  const font = (size, serif = false) =>
    `900 ${size}px "Noto ${serif ? 'Serif' : 'Sans'} CJK JP","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif`
  for (const [i, [text, bg, fg]] of labels.entries()) {
    ctx.save()
    ctx.translate((i % 16) * 128, Math.floor(i / 16) * 768)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 128, 768)
    ctx.strokeStyle = fg
    ctx.lineWidth = 3
    ctx.strokeRect(6, 6, 116, 756)
    ctx.fillStyle = fg
    ctx.font = font(100, i % 3 === 1)
    ctx.shadowBlur = bg.startsWith('#0') ? 9 : 2
    ctx.shadowColor = fg
    Array.from(text).forEach((letter, j) =>
      ctx.fillText(letter, 64, 34 + ((j + 0.5) * 700) / text.length, 112)
    )
    ctx.restore()
  }
  // Four independent transparent inlays on the river-facing apron.
  ctx.font = font(177, true)
  ctx.fillStyle = '#121321'
  Array.from('えびす橋').forEach((ch, i) => ctx.fillText(ch, 1152 + 256 * i, 897))
  const wide = [
    ['え び す 橋', '#9392b3', '#15192e'],
    ['ドン・キホーテ', '#13131b', '#ffdf04'],
    ['川の駅　道頓堀', '#151524', '#fffdee'],
    ['大阪 食いだおれ', '#b21613', '#ffefc5'],
    ['とんぼりリバーウォーク', '#082449', '#faf4e3'],
    ['え ち ぜ ん', '#ffb125', '#15233a'],
    ['すし・炉ばた', '#eee9cd', '#1f1423'],
    ['なんば横丁', '#27375e', '#dff7ff'],
  ]
  wide.forEach(([s, bg, fg], i) => {
    let x = (i % 2) * 1024,
      y = 1536 + Math.floor(i / 2) * 128
    ctx.fillStyle = bg
    ctx.fillRect(x, y, 1024, 128)
    ctx.fillStyle = fg
    ctx.font = font(103, i % 3 === 0)
    ctx.fillText(s, x + 512, y + 63, 990)
  })
  return art.toDataURL('image/png')
}
