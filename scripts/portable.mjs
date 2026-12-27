import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const file = (path) => readFileSync(join('dist', path), 'utf8')
let html = file('index.html')
html = html.replace(/<script [^>]*src="([^"]+)"[^>]*><\/script>/, (_, p) => {
  const js = file(p)
  if (js.includes('</script>')) throw Error('Unsafe embedded closing tag')
  return '<script type="module">' + js + '</script>'
})
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/, (_, p) => {
  const css = file(p).replace(/url\(([^)]+\.woff2)\)/g, (_, font) => {
    const data = readFileSync(join('dist', 'assets', font)).toString('base64')
    return 'url(data:font/woff2;base64,' + data + ')'
  })
  return '<style>' + css + '</style>'
})
html = html.replace(
  /href="[^"]*sprout.svg"/,
  'href="data:image/svg+xml;base64,' + Buffer.from(file('sprout.svg')).toString('base64') + '"',
)
const notices = ['noto', 'nunito'].map((k) => file('fonts/' + k + '-LICENSE.txt')).join('\n')
html = html.replace(
  '</body>',
  () =>
    '<template id="font-licenses">' +
    notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
    '</template></body>',
)
if (/(href|src)="(\.\/)?assets\//.test(html)) throw Error('Missing inline asset')
writeFileSync('dist/snake-adventure.html', html)
console.log('dist/snake-adventure.html · ' + Buffer.byteLength(html) + ' bytes')
