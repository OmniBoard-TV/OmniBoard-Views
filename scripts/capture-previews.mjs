import { archive } from './archive.mjs'
// Capture reviewed examples in a clean, offline browser. Never run arbitrary submissions.
import { reviewed } from './reviewed.mjs'
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const catalog = JSON.parse(await readFile('dist/catalog.json', 'utf8'))
const browser = await chromium.launch({ headless: true, channel: process.env.BROWSER_CHANNEL || undefined })
const context = await browser.newContext({
  viewport: { width: 1360, height: 840 },
  reducedMotion: 'reduce',
  offline: true,
})
const folder = process.argv.includes('--staging') ? 'dist/previews' : 'site/previews'
await mkdir(folder, { recursive: true })
try {
  for (const item of catalog.items) {
    if (!reviewed(item)) continue
    const html = await readFile('dist/' + item.file, 'utf8')
    assert.equal(createHash('sha256').update(html).digest('hex'), item.sha256)
    const page = await context.newPage()
    await page.setContent(html)
    const file = folder + '/' + item.sha256
    page.setDefaultTimeout(3000)
    await page.evaluate(() => document.fonts.ready)
    if (!item.official) {
      // Keep the bundled example, without a volatile local date in the gallery.
      await page.locator('#day').evaluate((n) => (n.hidden = true))
    }
    await page.screenshot({ path: file + '.jpg', quality: 88 })
    const target = page
      .locator(
        '.stage, .frame, .paper, .ad, .sheet, .compare, .story-map, .kanban, .retake-frame, canvas, .page:has(#memo)',
      )
      .filter({ visible: true })
      .first()
    console.log('Capturing', item.id)
    await target.screenshot({ path: file + '-cover.jpg', quality: 86 })
    await page.close()
  }
} finally {
  await browser.close()
}

await archive(catalog.items, folder)
