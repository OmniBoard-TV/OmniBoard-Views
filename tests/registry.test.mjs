import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { official } from '../views/index.ts'

const { items } = JSON.parse(await readFile('dist/catalog.json', 'utf8'))
test('offline archive includes the stylesheet, UI, contribution form and verified packages', async () => {
  const page = await readFile('release/OmniBoard-Views.html', 'utf8')
  assert.doesNotMatch(page, /<link [^>]*href="(?:site.css|mark.svg)"|<script src="site.js"/)
  assert.ok(page.includes('id="submit-view"'))
  assert.ok(page.includes('window.viewArchive='))
  for (const item of items) assert.ok(page.includes(item.sha256))
})
test('catalog has a stable first view and unique IDs', () => {
  assert.equal(items[0].id, 'code-film')
  assert.equal(new Set(items.map((i) => i.id)).size, items.length)
  assert.equal(items.filter((i) => i.official).length, official.length)
})
for (const entry of items)
  test(entry.id + ' file is self-contained and verifiable', async () => {
    const html = await readFile('dist/' + entry.file, 'utf8')
    assert.ok(entry.bytes <= 2 * 1024 * 1024)
    assert.equal(Buffer.byteLength(html), entry.bytes)
    assert.equal(createHash('sha256').update(html).digest('hex'), entry.sha256)
    assert.equal(entry.file, 'packages/' + entry.id + '-' + entry.sha256 + '.txt')
    assert.ok(html.includes('<title>' + entry.name + '</title>'))
    assert.doesNotMatch(
      html,
      /<(?:iframe|object|embed|base)\b|<(?:script|img|link)\b[^>]*(?:src|href)\s*=\s*['"]https?:|\b(?:eval|fetch|XMLHttpRequest|WebSocket)\s*\(/i,
    )
  })
for (const { id } of official)
  test(id + ' handles blank rows, sample and removal', async () => {
    const { default: d } = await import('../views/' + id + '.ts')
    const fields = d.inputs.map((_, i) => d.defaults?.[i] || '')
    for (const rows of [[], [d.columns.map(() => '')], d.samples]) {
      const result = d.calculate(rows, fields)
      assert.doesNotMatch(JSON.stringify(result), /NaN|Infinity|undefined/)
      assert.ok(result.stats.length > 0)
      assert.ok(rows.every((r) => r.length === d.columns.length))
    }
    assert.ok(d.calculate(d.samples, fields).output.trim())
  })
test('timing, subtitles, continuity, variants, payoff and crop geometry', async () => {
  async function run(id, rows, inputs) {
    const { default: d } = await import('../views/' + id + '.ts')
    return d.calculate(rows || d.samples, inputs || d.defaults || d.inputs.map(() => ''))
  }
  assert.equal((await run('retake')).stats[0].value, '7.45s')
  assert.equal((await run('blocking')).stats[1].value, '1')
  assert.equal((await run('code-film')).stats[0].value, '13s')
  assert.equal((await run('campaign')).stats[2].value, '8')
  assert.equal((await run('series')).stats[1].value, '1')
  assert.equal((await run('continuity')).stats[2].value, '1')
  assert.equal((await run('mv')).stats[2].value, '32s')
  assert.match((await run('social')).output, /608×1080/)
  assert.match((await run('subtitle')).output, /00:00:02,100 --> 00:00:05,500/)
  assert.equal(
    (
      await run('subtitle', [
        ['0', '2', 'hi', ''],
        ['1', '4', '您好', ''],
      ])
    ).invalid,
    true,
  )
})
