// Exercise public files exactly as downloaded. Native host checks run separately.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { official } from '../views/index.ts'
const ids = process.argv.slice(2)
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  for (const { id } of official.filter((v) => !ids.length || ids.includes(v.id))) {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 760 },
      offline: true,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(4000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const html = await readFile('test-results/' + id + '.html', 'utf8')
    await p.setContent(html)
    const text = () => p.locator('.result pre').textContent()
    const original = await text()
    const report = async () => {
      await p.locator('#report').click()
      assert.equal(
        await p.locator('dialog.handoff textarea').inputValue(),
        (await text()).replaceAll('\r\n', '\n'),
      )
      await p.keyboard.press('Escape')
    }
    await report()
    const send = async (selector) => p.locator(selector).dispatchEvent('click')
    const confirm = () => send('dialog[open] button:last-child')
    await send('#blank')
    await confirm()
    await send('#add')
    assert.equal(await p.locator('#list>button').count(), 2, id)
    await p.locator('.revisions button').first().click()
    assert.equal(await p.locator('#list>button').count(), 1, id)
    await p.locator('.revisions button').last().click()
    assert.equal(await p.locator('#list>button').count(), 2, id)
    await p.keyboard.press('Control+z')
    await p.keyboard.press('Control+z')
    assert.equal(await text(), original, id + ' restore after reset')
    await p.locator('#sample').focus()
    const saving = p.waitForEvent('download')
    await p.keyboard.press('Control+s')
    const saved = await saving
    assert.equal(saved.suggestedFilename(), id + '.json')
    const bytes = await readFile(await saved.path())
    const snapshot = JSON.parse(bytes.toString())
    assert.equal(snapshot.view, id)
    const open = (buffer) =>
      p
        .locator('header input[type=file]')
        .setInputFiles({ name: id + '.json', mimeType: 'application/json', buffer })
    await send('#blank')
    await confirm()
    const empty = await text()
    // Editing after deleting the last row must recover every studio, including drawers.
    await send('.record .row-tools button:last-child')
    if (await p.locator('dialog[open]').count()) await confirm()
    assert.equal(await p.locator('#list>button').count(), 0, id + ' delete all')
    await send('.empty-desk button:first-of-type')
    assert.equal(await p.locator('#list>button').count(), 1, id + ' restart')
    assert.equal(await text(), empty, id + ' restart defaults')
    await open(Buffer.from(JSON.stringify({ ...snapshot, view: 'unrelated' })))
    await p.locator('#status').filter({ hasText: '无法打开' }).waitFor()
    assert.equal(await text(), empty)
    await open(bytes)
    await confirm()
    assert.equal(await text(), original, id + ' workfile')
    assert.equal(await p.locator('#state').innerText(), '已打开')
    await report()
    if (id === 'storyboard') {
      await p.locator('.references input').setInputFiles('test-results/storyboard-390.png')
      await p.locator('.stage img.reference').waitFor()
      const action = (name) => p.locator('.record .row-tools').getByRole('button', { name, exact: true })
      await action('复制').click()
      await p.locator('.stage img.reference').waitFor()
      assert.equal(await p.locator('#list img.thumb').count(), 2)
      await action('删除').click()
      await confirm()
      assert.equal(await p.locator('#list img.thumb').count(), 1)
      await p.getByRole('button', { name: '撤销', exact: true }).click()
      assert.equal(await p.locator('#list img.thumb').count(), 2)
      await p.locator('.stage img.reference').evaluate((img) => img.decode())
      const field = p.locator('.record textarea').first()
      const before = await field.inputValue()
      await field.press('End')
      await field.pressSequentially('abc')
      await p.locator('#sample').focus()
      await p.keyboard.press('Control+z')
      assert.equal(await field.inputValue(), before)
    }
    for (const width of [320, 390, 760, 768, 941, 1120, 1360]) {
      await p.setViewportSize({ width, height: 740 })
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        id + ' overflows at ' + width,
      )
      assert.ok(
        await p
          .locator('header nav')
          .first()
          .evaluate((node) =>
            [...node.querySelectorAll('button:not([hidden])')].every(
              (el) =>
                el.getBoundingClientRect().right <= window.innerWidth && el.getBoundingClientRect().left >= 0,
            ),
          ),
        id + ' header at ' + width,
      )
    }
    assert.deepEqual(errors, [], id)
    console.log('PASS', id, 'review, clear, undo/redo, download, reject foreign draft, reopen, 7 widths')
    await p.close()
  }
} finally {
  await browser.close()
}
