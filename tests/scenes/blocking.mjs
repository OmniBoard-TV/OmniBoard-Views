import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import blocking from '../../views/blocking.ts'

export default async function (page) {
  const canvas = page.locator('.preview canvas')
  await canvas.click({ trial: true })
  const { x, y, width, height } = await canvas.boundingBox()
  const move = (a, b) => page.mouse.move(x + width * a, y + height * b, { steps: 4 })
  const field = (name) => page.locator('.record').getByLabel(name)
  const drag = async (a, b, c, d) => {
    await move(a, b)
    await page.mouse.down()
    await move(c, d)
    await page.mouse.up()
  }
  assert.ok(Math.abs(width / height - 1.25) < 0.01)
  assert.match(await page.locator('pre').textContent(), /4\.43 m/)
  await page.getByLabel('试算水平视角').fill('25')
  assert.match(await page.locator('.floor-trial').textContent(), /未覆盖/)
  await page.getByRole('button', { name: '自动', exact: true }).click()
  assert.match(await page.locator('.floor-trial').textContent(), /覆盖 2 位演员/)
  assert.equal(await page.locator('#state').textContent(), '示例数据')
  await drag(0.25, 0.34, 0.6, 0.5)
  assert.equal(await field('X %').inputValue(), '60')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  assert.equal(await field('X %').inputValue(), '62')
  await page.keyboard.press('Control+z')
  assert.equal(await field('X %').inputValue(), '61')
  await page.getByRole('button', { name: '吸附' }).click()
  await drag(0.7, 0.29, 0.538, 0.685)
  assert.equal(await field('名称').inputValue(), '店主')
  assert.equal(await field('X %').inputValue(), '55')
  assert.equal(await field('Y %').inputValue(), '68.75')
  await move(0.55, 0.6875)
  await page.mouse.down()
  await move(0.1, 0.1)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await field('X %').inputValue(), '55')
  await move(0.44, 0.84)
  await page.mouse.click(x + width * 0.44, y + height * 0.84)
  assert.equal(await field('名称').inputValue(), 'A')
  assert.equal(await page.locator('.floor-relations button').count(), 2)
  await field('名称').fill('机位甲')
  await field('名称').fill('A')
  assert.equal(await page.locator('.floor-relations').count(), 1)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '导出走位图' }).click(),
  ])
  assert.equal((await readFile(await download.path())).subarray(1, 4).toString(), 'PNG')
  const [sheet] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '下载 走位清单.txt' }).click(),
  ])
  assert.match(await readFile(await sheet.path(), 'utf8'), /视线估算/)
  await page.locator('#blank').click()
  await page.locator('dialog[open] button').last().click()
  assert.ok(await page.getByRole('button', { name: '导出走位图' }).isDisabled())
  await page.mouse.click(x + width * 0.5, y + height * 0.5)
  assert.equal(await field('X %').inputValue(), '50')
  assert.equal(await field('Y %').inputValue(), '50')
  const pair = blocking.calculate(
    [
      ['甲', '演员', '90', '45'],
      ['乙', '演员', '90', '55'],
      ['B', '机位', '10', '50'],
    ],
    ['场地', '10', '10'],
  )
  assert.match(pair.output, /朝向 90°/)
  assert.equal(blocking.calculate(blocking.samples, ['', '-5', '8']).invalid, true)
}
