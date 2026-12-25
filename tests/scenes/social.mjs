import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

export default async function (page) {
  const frame = page.locator('.frame')
  const x = page.getByLabel('焦点 X %')
  const cards = page.locator('.people button')
  const box = await frame.boundingBox()
  assert.ok(Math.abs(box.width / box.height - 16 / 9) < 0.01)
  assert.match(await page.locator('pre').textContent(), /608×1080　左 656/)
  await frame.click({ position: { x: 60, y: 100 } })
  assert.ok(+(await x.inputValue()) < 25)
  await cards.nth(1).click()
  assert.equal(await page.getByLabel('渠道').inputValue(), '方形封面')
  await frame.press('Home')
  await frame.press('Shift+ArrowRight')
  assert.equal(await x.inputValue(), '55')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2, { steps: 4 })
  assert.equal(await cards.filter({ hasText: '焦点靠边' }).count(), 3)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await x.inputValue(), '55')
  await page.getByLabel('目标宽度').fill('0')
  assert.equal(await page.locator('.result.invalid').count(), 1)
  await page.getByRole('button', { name: '1:1', exact: true }).click()
  assert.equal(await page.locator('.result.invalid').count(), 0)
  const image = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 120
    c.height = 60
    const draw = c.getContext('2d')
    draw.fillStyle = 'red'
    draw.fillRect(0, 0, 60, 60)
    draw.fillStyle = 'blue'
    draw.fillRect(60, 0, 60, 60)
    return c.toDataURL().split(',')[1]
  })
  await page
    .locator('.references input')
    .setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') })
  await page.getByText('匹配原片尺寸').click()
  assert.equal(await page.getByLabel('原片宽度').inputValue(), '120')
  await x.fill('100')
  assert.match(await page.locator('pre').textContent(), /60×60　左 60/)
  const downloading = page.waitForEvent('download')
  await page.getByText('下载当前 PNG').click()
  const file = await readFile(await (await downloading).path())
  assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1080, 1080])
  const pixel = await page.evaluate(async (data) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + data
    await img.decode()
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.drawImage(img, 0, 0, 1, 1)
    return [...ctx.getImageData(0, 0, 1, 1).data]
  }, file.toString('base64'))
  assert.deepEqual(pixel, [0, 0, 255, 255])
}
