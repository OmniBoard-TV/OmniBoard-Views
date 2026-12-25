import assert from 'node:assert/strict'

export default async function (page) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const camera = page.locator('.cells').getByLabel('机位与光线')
  const stage = page.locator('.stage')
  const output = () => page.locator('.result pre').textContent()
  assert.equal(await page.locator('.tape').isVisible(), false)
  await button('构图线').click()
  await button('原图对比').click()
  await page.getByLabel('原图对比分界线').fill('33')
  await page.getByLabel('预览亮度', { exact: true }).fill('78')
  assert.equal(await page.locator('#state').textContent(), '示例数据')
  await button('柔光').click()
  assert.equal(await camera.inputValue(), '柔光，微距')
  assert.equal(await stage.evaluate((el) => el.style.getPropertyValue('--split')), '33%')
  assert.ok(await page.locator('.guides .product-before').isVisible())
  assert.equal(
    await page.locator('.product-before .illustration').evaluate((e) => getComputedStyle(e).filter),
    'none',
  )
  assert.match(
    await page.locator('.composition .illustration').evaluate((e) => getComputedStyle(e).filter),
    /brightness\(0\.78\).*contrast\(0\.82\)/,
  )
  await page.screenshot({ path: 'test-results/product-compare.png' })
  await button('复用布景').click()
  await page.getByLabel('全选可更改的镜头').check()
  await page.screenshot({ path: 'test-results/product-reuse.png' })
  await button('应用到 2 个镜头').click()
  assert.match(await output(), /微距，柔光/)
  assert.match(await output(), /中景跟拍，柔光/)
  await button('撤销').click()
  assert.match(await output(), /微距，硬光/)
  assert.doesNotMatch(await output(), /中景跟拍，柔光/)
  await page.getByLabel('预演进度').fill('5')
  assert.equal(await page.locator('.product-before .illustration').getAttribute('data-frame'), '1')
  await button('编辑镜头 02').click()
  await button('原图对比').click()
  await button('细节放大').click()
  await page.keyboard.press('ArrowRight')
  assert.equal(await stage.evaluate((el) => el.style.getPropertyValue('--mx')), '55%')
  await button('清空').click()
  await button('继续').click()
  assert.ok(await button('选择商品图').isVisible())
  await camera.fill('俯拍，保留轮廓')
  await button('硬光').click()
  assert.equal(await camera.inputValue(), '俯拍，保留轮廓，硬光')
  await page.locator('.references input').setInputFiles('test-results/product-390.png')
  await page.locator('img.reference').waitFor()
  assert.equal(await button('选择商品图').isVisible(), false)
}
