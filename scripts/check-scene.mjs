import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { reviewed } from './reviewed.mjs'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { official } from '../views/index.ts'
import { buildScene } from './scene.mjs'

const ids = process.argv.slice(2)
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
await mkdir('test-results', { recursive: true })
try {
  for (const id of ids.length ? ids : [...official.map((v) => v.id), 'scene-notes']) {
    const meta = official.find((v) => v.id === id)
    assert.ok(meta || id === 'scene-notes', id)
    const html = meta ? await buildScene(meta) : await readFile('community/scene-notes/index.html', 'utf8')
    if (!meta && !ids.length)
      assert.ok(
        reviewed({ id, sha256: createHash('sha256').update(html).digest('hex') }),
        'Review the changed submission before running the full suite',
      )
    const base = 'test-results/' + id
    await writeFile(base + '.html', html)
    const page = await browser.newPage({ reducedMotion: 'reduce', offline: true })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.stack))
    page.setDefaultTimeout(4500)
    await page.setContent(html)
    let overflow = []
    for (const [width, height] of [
      [1360, 840],
      [1120, 560],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: base + '-' + width + '.png', animations: 'disabled' })
      if ((await page.evaluate(() => document.documentElement.scrollWidth)) > width) overflow.push(width)
    }
    await page.setViewportSize({ width: 1360, height: 840 })
    const file = 'tests/scenes/' + id + '.mjs'
    if (!ids.length) assert.ok(existsSync(file), 'Missing workflow test for ' + id)
    if (existsSync(file)) await (await import('../' + file)).default(page)
    assert.deepEqual(errors, [], id)
    assert.deepEqual(overflow, [], id + ' overflow')
    console.log('PASS', id, existsSync(file) ? 'interaction + screenshots' : 'screenshots')
    await page.close()
  }
} finally {
  await browser.close()
}
