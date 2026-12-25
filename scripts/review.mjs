import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { reviewed } from './reviewed.mjs'
const data = async (path, type) =>
  'data:image/' + type + ';base64,' + (await readFile(path)).toString('base64')
const read = (p) => readFile(p, 'utf8')
const { items } = JSON.parse(await read('dist/catalog.json'))
const views = []
for (const item of items.filter(reviewed)) {
  const html = await read('dist/' + item.file)
  assert.equal(createHash('sha256').update(html).digest('hex'), item.sha256)
  const cover = await data('dist/previews/' + item.sha256 + '-cover.jpg', 'jpeg')
  views.push({ ...item, html, cover })
}
const css = await read('review/studio.css')
const js = await read('review/studio.js')
const page = (await read('review/index.html'))
  .replace('mark.svg', await data('site/mark.svg', 'svg+xml'))
  .replace('/* style */', () => css)
  .replace('/* script */', () => js)
  .replace(
    /(<script id="archive" type="application\/json">)\s*<\/script>/,
    (_, tag) => tag + JSON.stringify(views).replaceAll('<', '\\u003c') + '</script>',
  )
assert.ok(page.includes(views[0].sha256))
await writeFile('release/OmniBoard-Studio.html', page)
console.log('Offline review', views.length, 'audited views')
