// Convert Vite's production build into an offline, double-clickable document.
import { readFile, writeFile, readdir } from 'node:fs/promises'
const read = (file, format = 'utf8') => readFile('dist/' + file, format)
const media = { png: 'image/png', jpg: 'image/jpeg', glb: 'model/gltf-binary' }
let html = await read('index.html')
const files = {}
for (const folder of ['assets', 'textures', 'models']) {
  for (const filename of await readdir('dist/' + folder)) {
    if (folder === 'textures' && ['people.png', 'staff.png'].includes(filename)) continue
    const type = media[filename.split('.').at(-1)]
    if (!type) continue
    const path = folder + '/' + filename
    files['/' + path] = 'data:' + type + ';base64,' + (await read(path, 'base64'))
  }
}
const jsPath = html.match(/src="\/(assets\/[^"]+\.js)"/)[1]
const cssPath = html.match(/href="\/(assets\/[^"]+\.css)"/)[1]
const js = (await read(jsPath)).replace(/<\/script/gi, '<\\/script')
const css = await read(cssPath)
html = html.replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
html = html.replace(
  /<script type="module"[^>]+><\/script>/,
  () => '<script type="module">\nwindow.embedded=' + JSON.stringify(files) + ';\n' + js + '\n</script>'
)
await writeFile('Dotonbori.html', html)
console.log('Wrote Dotonbori.html with ' + Object.keys(files).length + ' embedded assets.')
