import assert from 'node:assert/strict'

export default async function (page) {
  const seek = page.getByLabel('预演进度')
  const title = page.locator('.tm-title')
  const output = page.locator('pre')
  const box = await seek.boundingBox()
  const y = box.y + box.height / 2
  await page.getByText('播放字效').click()
  await page.getByText('停止预演').click()
  await page.mouse.move(box.x + 20, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.8, y, { steps: 8 })
  assert.equal(await title.textContent(), '冬至 · 第三幕')
  await page.mouse.up()
  assert.equal(await page.getByLabel('标题文字').inputValue(), '冬至 · 第三幕')
  await seek.fill('4.9')
  assert.ok((await title.evaluate((e) => Number(e.style.opacity))) < 0.5)
  await page.getByText('安全线').click()
  await page.getByLabel('右对齐').click()
  await page.getByLabel('进退场节奏').selectOption('利落')
  await page.getByLabel('字距 px').fill('24')
  await page.getByText('墨拓').click()
  assert.match(await output.textContent(), /#252320[\s\S]+字距 24px \/ 右对齐[\s\S]+滑入 0.36s/)
  assert.ok(await page.locator('.tm-guide').isVisible())
  await page.getByLabel('标题文字').fill('第一行\n' + 'Moon光'.repeat(55))
  assert.ok(
    await title.evaluate(
      (e) => e.scrollWidth <= e.clientWidth && e.offsetHeight < e.parentElement.clientHeight * 0.36,
    ),
  )
  await page.getByLabel('时长（秒）').fill('0')
  assert.match(await output.textContent(), /时长应为/)
  await page.getByLabel('时长（秒）').fill('4')
  assert.equal(await seek.getAttribute('max'), '7')
  await page.getByLabel('回到片头').click()
  assert.equal(await seek.inputValue(), '0')
  assert.equal(await page.getByLabel('标题文字').inputValue(), '十二月的光')

  const draft = {
    view: 'title-motion',
    format: 1,
    draft: {
      values: ['片名', '#f5d9a2', '#15212a', '26'],
      rows: Array.from({ length: 120 }, (_, i) => [i + ' 原有标题', '逐字', '2']),
    },
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('header input[type=file]').setInputFiles({
    name: 'legacy.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(draft)),
  })
  await page.locator('dialog[open] button').last().click()
  assert.equal(await page.getByLabel('字距 px').inputValue(), '26')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  await seek.fill('239')
  assert.equal(await page.getByLabel('标题文字').inputValue(), '119 原有标题')
}
