import assert from 'node:assert/strict'
import retake from '../../views/retake.ts'

export default async function (page) {
  const fields = page.locator('.record input')
  const values = () => fields.evaluateAll((list) => list.map((input) => input.value))
  const stats = page.locator('.stats b').first()
  assert.equal(await stats.innerText(), '7.45s')
  await page.locator('#controls button').first().click()
  assert.deepEqual(await values(), ['1.15', '4.7'])
  await page.keyboard.press('Control+z')
  assert.deepEqual(await values(), ['1.25', '4.8'])
  await page.locator('.rt-feedback button').click()
  assert.deepEqual(await values(), ['4.3', '6.7'])
  await page.getByLabel('定位区间 01').click()
  for (const part of ['move', 'start', 'end']) {
    const hit = page.locator('[data-part="' + part + '"]')
    const { x, y, width } = await hit.boundingBox()
    await page.mouse.move(x + width / 2, y + 15)
    await page.mouse.down()
    await page.mouse.move(x + width / 2 + 30, y + 15, { steps: 4 })
    await page.mouse.up()
    const [a, b] = (await values()).map(Number)
    assert.equal(a > 1.25, part !== 'end')
    assert.equal(b > 4.8, part !== 'start')
    if (part === 'move') assert.equal(Math.round((b - a) * 1000), 3550)
    await page.keyboard.press('Control+z')
    assert.deepEqual(await values(), ['1.25', '4.8'])
  }
  await page.locator('[data-part=start]').press('Alt+ArrowRight')
  assert.equal(await stats.innerText(), '7.449s')
  await fields.first().fill('00:00:01.250')
  await page.locator('#report').click()
  assert.match(
    await page.getByLabel('输出全文').inputValue(),
    /净替换 7\.45s[\s\S]*00:00:01\.250 → 00:00:06\.700[\s\S]*片名下移/,
  )
  await page.getByLabel('关闭交付预览').click()
  await fields.last().fill('61')
  assert.ok(await page.locator('.result.invalid').count())
  await page.getByText(/^修正为/).click()
  assert.deepEqual(await values(), ['1.25', '60'])
  await page.locator('#blank').click()
  await page.locator('dialog[open] button').last().click()
  await page.getByText(/^标记 0/).click()
  assert.deepEqual(await values(), ['0', '2'])
  const triple = [
    ['1', '4'],
    ['0', '5'],
    ['2', '5.001'],
  ].map((row) => [...row, '问题', '调整'])
  const result = retake.calculate(triple, ['', '6'])
  assert.equal(result.stats[0].value, '5.001s')
  assert.match(result.output, /扣除重复 6s/)
}
