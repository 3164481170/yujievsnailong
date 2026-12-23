import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'

const read = (file) => readFileSync('dist/' + file, 'utf8')
const mime = { '.webp': 'image/webp', '.png': 'image/png', '.wav': 'audio/wav', '.woff2': 'font/woff2' }
const url = (file) =>
  'data:' + mime[extname(file)] + ';base64,' + readFileSync('dist/' + file).toString('base64')
const assets = {}
for (const file of readdirSync('dist/assets', { recursive: true })) {
  if (/\.(png|wav|webp)$/.test(file)) assets[file.replaceAll('\\', '/')] = url('assets/' + file)
}
const licenses = ['anton', 'ma-shan-zheng'].map((id) => read('licenses/' + id + '.txt')).join('\n')
const html = read('index.html')
  .replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/, (_, file) => {
    const css = read(file)
      .replace(/,url\([^)]+\.woff\) format\("woff"\)/g, '')
      .replace(/url\(\/([^)]*\.woff2)\)/g, (_, path) => 'url(' + url(path) + ')')
    return '<style>/*' + licenses + '*/' + css + '</style>'
  })
  .replace(
    /<script type="module"[^>]*src="\/([^"]+)"[^>]*><\/script>/,
    (_, file) =>
      '<script type="module">window.embeddedAssets=' +
      JSON.stringify(assets) +
      ';\n' +
      read(file) +
      '</script>',
  )
writeFileSync('dist/offline.html', html)
