// Capture reviewed examples in a clean, offline browser. Never run arbitrary submissions.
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
await mkdir('site/previews', { recursive: true })
try {
  for (const item of catalog.items) {
    if (
      !item.official &&
      (item.id !== 'scene-notes' ||
        item.sha256 !== 'e70478d592a4b9f580df2ee117cb75ae7f0920acba0e473f82309dec61a897dc')
    )
      continue
    const html = await readFile('dist/' + item.file, 'utf8')
    assert.equal(createHash('sha256').update(html).digest('hex'), item.sha256)
    const page = await context.newPage()
    await page.setContent(html)
    const file = 'site/previews/' + item.sha256
    if (!item.official) {
      await page
        .locator('#memo')
        .fill(
          '第 03 场　车站 · 清晨\n\n天刚放晴，玻璃上还有水汽。\n从女孩握着车票的手开始，缓慢拉远。\n\n接戏提醒　手表始终戴在左腕。',
        )
      await page.locator('#memo').blur()
      await page.locator('#day').evaluate((n) => (n.hidden = true))
    }
    await page.screenshot({ path: file + '.jpg', quality: 88 })
    const target = page
      .locator('.stage, .frame, .paper, .ad, .sheet, .compare, .story-map, .kanban, .ranges, canvas, #memo')
      .first()
    await target.screenshot({ path: file + '-cover.jpg', quality: 86 })
    await page.close()
  }
} finally {
  await browser.close()
}
