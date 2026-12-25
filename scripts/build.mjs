import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdir, writeFile, readFile, readdir, copyFile, unlink } from 'node:fs/promises'
import { sheetFor } from '../src/media.ts'
import { official } from '../views/index.ts'
const read = (path) => readFile(path, 'utf8')
const version = JSON.parse(await read('package.json')).version
const items = []
await mkdir('dist/packages', { recursive: true })
const template = (await read('site/index.html')).replace(
  '</body>',
  (await read('site/submit.html')) + '</body>',
)
await writeFile('dist/index.html', template)
for (const name of ['site.css', 'mark.svg']) await copyFile('site/' + name, 'dist/' + name)
await writeFile('dist/.nojekyll', '')
const settings = {
  bundle: true,
  platform: 'browser',
  target: 'es2022',
  charset: 'utf8',
  legalComments: 'none',
}
await build({ ...settings, entryPoints: ['site/main.ts'], outfile: 'dist/site.js' })
const css = (
  await Promise.all(['desk', 'monitor', 'boards', 'layout'].map((name) => read('src/' + name + '.css')))
).join('\n')
function safeString(s, max) {
  return typeof s === 'string' && s.trim() && s.length <= max && !/[<>\x00-\x1F]/.test(s)
}
async function add(meta, html, official) {
  const { id, name, category, description, tags, author, version, license } = meta
  const bytes = Buffer.byteLength(html)
  if (
    !/^[a-z][a-z0-9-]{1,47}$/.test(id) ||
    items.some((x) => x.id === id) ||
    ![name, author, category].every((s) => safeString(s, 32)) ||
    !safeString(description, 140) ||
    !Array.isArray(tags) ||
    !tags.length ||
    tags.length > 6 ||
    !tags.every((t) => safeString(t, 24)) ||
    !/^\d+\.\d+\.\d+$/.test(version) ||
    !['MIT', 'Apache-2.0', 'BSD-3-Clause'].includes(license) ||
    !html.includes('<title>' + name + '</title>') ||
    bytes > 2097152
  )
    throw Error('无效或重复的视图 ' + id)
  const sha256 = createHash('sha256').update(html).digest('hex')
  const file = 'packages/' + id + '-' + sha256 + '.txt'
  await writeFile('dist/' + file, html)
  items.push({
    id,
    name,
    category,
    description,
    tags,
    author,
    version,
    license,
    official,
    bytes,
    sha256,
    file,
  })
}
for (const info of official) {
  const contents =
    'import { mount } from "./src/desk.ts"; import desk from "./views/' +
    info.id +
    '.ts"; mount(' +
    JSON.stringify(info) +
    ',desk)'
  const { outputFiles } = await build({
    ...settings,
    stdin: { contents, resolveDir: process.cwd(), loader: 'ts' },
    write: false,
  })
  const sheet = sheetFor(info.id)
  const mediaCss = sheet
    ? 'body{--sheet:url(data:image/webp;base64,' +
      (await readFile('media/' + sheet + '.webp')).toString('base64') +
      ')}'
    : ''
  const html =
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    info.name +
    '</title><style>' +
    css +
    mediaCss +
    '</style></head><body><main id="app"></main><script>' +
    outputFiles[0].text +
    '</script></body></html>'
  await add({ ...info, version, author: 'OmniBoard', license: 'MIT' }, html, true)
}
for (const folder of (await readdir('community', { withFileTypes: true }))
  .filter((d) => d.isDirectory())
  .sort((a, b) => a.name.localeCompare(b.name))) {
  const dir = 'community/' + folder.name + '/'
  const meta = JSON.parse(await read(dir + 'view.json'))
  if (folder.name !== meta.id || /^omniboard$/i.test(meta.author)) throw Error('请核对投稿 ID 和作者')
  await add(meta, await read(dir + 'index.html'), false)
}
await writeFile('dist/catalog.json', JSON.stringify({ schemaVersion: 1, items }, null, 2) + '\n')
for (const f of await readdir('dist/packages')) {
  if (/^[a-z][a-z0-9-]+-[a-f0-9]{64}\.txt$/.test(f) && !items.some((item) => item.file === 'packages/' + f))
    await unlink('dist/packages/' + f)
}
const data = { catalog: { schemaVersion: 1, items }, files: {}, previews: {} }
await mkdir('dist/previews', { recursive: true })
const available = new Set(await readdir('site/previews'))
for (const item of items) {
  for (const suffix of ['.jpg', '-cover.jpg']) {
    const name = item.sha256 + suffix
    if (!available.has(name)) continue
    const bytes = await readFile('site/previews/' + name)
    await writeFile('dist/previews/' + name, bytes)
    data.previews[name] = 'data:image/jpeg;base64,' + bytes.toString('base64')
  }
}
for (const item of items) data.files[item.file] = await read('dist/' + item.file)
const mark = 'data:image/svg+xml;base64,' + Buffer.from(await read('site/mark.svg')).toString('base64')
const style = await read('site/site.css')
const bundle = (await read('dist/site.js')).replaceAll('</script', '<\\/script')
const inline = template
  .replaceAll('mark.svg', mark)
  .replace('class="brand" href="./"', 'class="brand" href="#library"')
  .replace(/<link rel="stylesheet" href="site.css"\s*\/?\s*>/, () => '<style>' + style + '</style>')
  .replace('<script src="site.js" defer></script>', '')
  .replace(
    '</body>',
    () =>
      '<script>window.viewArchive=' +
      JSON.stringify(data).replaceAll('<', '\\u003c') +
      '</script><script>' +
      bundle +
      '</script></body>',
  )
await mkdir('release', { recursive: true })
await writeFile('release/OmniBoard-Views.html', inline)
console.log('已构建 ' + items.length + ' 个视图')
