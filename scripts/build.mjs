import { archive } from './archive.mjs'
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdir, writeFile, readFile, readdir, copyFile, unlink } from 'node:fs/promises'
import { buildScene, settings } from './scene.mjs'
import { official } from '../views/index.ts'
const read = (path) => readFile(path, 'utf8')
const version = JSON.parse(await read('package.json')).version
const items = []
await mkdir('dist/packages', { recursive: true })
const desktop = JSON.parse(await read('site/desktop.json'))
const { version: appVersion, url, bytes, sha256 } = desktop
const filename = 'OmniBoardDesktop-' + appVersion + '-x64-setup.exe'
if (
  typeof appVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(appVersion) ||
  typeof sha256 !== 'string' || !/^[A-F0-9]{64}$/.test(sha256) ||
  !Number.isSafeInteger(bytes) || bytes < 1 ||
  url !== 'https://cdn.omniboard.tv/webcanvas/web/desktop/' + sha256.slice(0, 16).toLowerCase() + '/' + filename
) throw new Error('Invalid Windows release metadata')
const fields = { version: appVersion, url, filename, bytes, sha256, size: Math.round(bytes / 2 ** 20) }
const template = (await read('site/index.html')).replace(/{{(\w+)}}/g, (_, key) => {
  if (!Object.hasOwn(fields, key)) throw new Error('Unknown desktop field ' + key)
  return String(fields[key])
}).replace(
  '</body>',
  (await read('site/submit.html')) + '</body>',
)
await writeFile('dist/index.html', template)
await writeFile('dist/desktop.json', JSON.stringify({ version: appVersion, url, bytes, sha256 }, null, 2) + '\n')
for (const name of ['site.css', 'mark.svg']) await copyFile('site/' + name, 'dist/' + name)
await writeFile('dist/.nojekyll', '')
await build({ ...settings, entryPoints: ['site/main.ts'], outfile: 'dist/site.js' })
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
  await add({ ...info, version, author: 'OmniBoard', license: 'MIT' }, await buildScene(info), true)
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
await archive(items)
console.log('已构建 ' + items.length + ' 个视图')
