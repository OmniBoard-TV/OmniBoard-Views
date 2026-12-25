import assert from 'node:assert/strict'

export default async function (page) {
  const audio = page.locator('.kanban .sound-tile')
  assert.ok(
    await audio.evaluate((el) => {
      const icon = el.querySelector('svg').getBoundingClientRect(),
        bounds = el.getBoundingClientRect()
      return Math.abs(icon.y + icon.height / 2 - bounds.y - bounds.height / 2) < 2
    }),
  )
  const action = (name) => page.getByRole('button', { name, exact: true })
  const status = (id) => page.getByLabel('移动素材 ' + id)
  const search = page.getByLabel('搜索素材名或备注')
  const undo = action('撤销')
  await action('紧凑列表').click()
  await search.fill('需要白天')
  assert.equal(await page.locator('.kanban.dense .asset').count(), 1)
  await page.getByLabel('全选筛选结果').check()
  await action('移至入选').click()
  assert.equal(await status('02').inputValue(), '入选')
  await action('重置筛选').click()
  assert.equal(await status('03').inputValue(), '待选')
  await undo.click()
  await action('缩略图').click()
  await page.getByLabel('勾选素材 01').check()
  await page.getByLabel('勾选素材 03').check()
  await page.locator('.column').first().locator('.card').dragTo(page.locator('.column').last())
  assert.equal(await page.locator('.column').last().locator('.asset').count(), 3)
  await undo.click()
  assert.equal(await status('01').inputValue(), '入选')
  assert.equal(await status('03').inputValue(), '待选')
  await status('01').selectOption('补拍')
  assert.equal(await page.locator('.column').last().locator('.asset').count(), 2)
  await page.getByLabel('筛选素材状态').selectOption('补拍')
  await action('逐项看片').click()
  await page.keyboard.press('2')
  assert.equal(await page.locator('.review-info h3').textContent(), '车站全景')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.asset').count(), 1)
  await action('编辑备注 02').click()
  await page.locator('.cells textarea').last().fill('补白天广角')
  await page.locator('#close-edit').click()
  await page.locator('#report').click()
  const output = await page.getByLabel('输出全文').inputValue()
  assert.match(output, /缺口 9/)
  assert.match(output, /【补拍清单 · 1】[^]*车站全景[^]*补白天广角/)
  assert.match(output, /雨夜街口/)
}
