import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { reviewed } from '../scripts/reviewed.mjs'

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1440, height: 880 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(4000)
  const { items } = JSON.parse(await readFile('dist/catalog.json', 'utf8'))
  const source = items.filter(reviewed)
  await page.goto(new URL('../release/OmniBoard-Studio.html', import.meta.url).href)
  const active = page.frameLocator('iframe:not([hidden])')
  await active.locator('#sample').waitFor()
  await page.locator('#choose').click()
  assert.equal(await page.locator('.card').count(), source.length)
  await page.locator('.card img').evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())))
  await page.screenshot({ path: 'test-results/experience.png' })
  await page.getByRole('searchbox').fill('分镜导演台')
  await page.getByRole('searchbox').press('Enter')
  await active.locator('h1').filter({ hasText: '分镜导演台' }).waitFor()
  await active.locator('.record textarea').first().fill('雨声响起 · 保留测试')
  await page.locator('#next').click()
  await page.waitForURL((url) => url.hash !== '#storyboard')
  await page.locator('#prev').click()
  await active.locator('h1').filter({ hasText: '分镜导演台' }).waitFor()
  assert.equal(await active.locator('.record textarea').first().inputValue(), '雨声响起 · 保留测试')
  for (const item of source) {
    await page.locator('#choose').click()
    await page.locator('.card[aria-label="' + item.name + '"]').click()
    await page.waitForFunction(
      (name) => document.querySelector('iframe:not([hidden])')?.title === name,
      item.name,
    )
    await active.locator(item.official ? '#sample' : '#memo').waitFor({ state: 'attached' })
    if (item.official) await active.locator('#export-draft').waitFor()
    if (item.id === 'cast') {
      await page.screenshot({ path: 'test-results/experience-cast.png' })
      const saving = page.waitForEvent('download')
      await active.locator('#export-draft').click()
      assert.equal((await saving).suggestedFilename(), 'cast.json')
    }
    const saving = page.waitForEvent('download')
    await page.locator('#file').click()
    const file = await saving
    assert.equal(file.suggestedFilename(), item.name + '.html')
    assert.equal(
      createHash('sha256')
        .update(await readFile(await file.path()))
        .digest('hex'),
      item.sha256,
    )
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#choose').click()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  await page.screenshot({ path: 'test-results/experience-mobile.png' })
  assert.deepEqual(errors, [])
  console.log(
    'PASS offline gallery',
    source.length,
    'individual import files verified, retained edits, draft download',
  )
} finally {
  await browser.close()
}
