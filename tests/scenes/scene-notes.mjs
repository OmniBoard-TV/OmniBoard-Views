import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

export default async function (page) {
  const $ = (s) => page.locator(s)
  const memo = $('#memo')
  const save = async (id) => {
    const download = page.waitForEvent('download')
    await $(id).click()
    return readFile(await (await download).path(), 'utf8')
  }
  await $('#filter').getByText('镜头').click()
  assert.equal(await $('#index button').count(), 2)
  await $('#index button').last().click()
  assert.match(await memo.evaluate((n) => n.value.slice(n.selectionStart, n.selectionEnd)), /^【镜头】列车/)
  await $('#send').click()
  assert.match(await $('#proof').textContent(), /【接戏】/)
  await $('#select-all').click()
  assert.equal(await page.evaluate(() => String(window.getSelection())), await $('#proof').textContent())
  await $('#back').click()
  await $('#blank').click()
  assert.equal(await memo.inputValue(), '')
  await $('#scene').fill('03')
  await $('#place').fill('清晨')
  await $('#kind').selectOption('接戏提醒')
  await memo.fill('<车站>')
  await $('[data-mark="接戏"]').click()
  await memo.press('Control+z')
  assert.equal(await memo.inputValue(), '<车站>')
  await $('#redo').click()
  const body = '<车站>\n【接戏】'
  assert.equal(await memo.inputValue(), body)
  const json = await save('#export-draft')
  await $('#blank').click()
  const file = (buffer) =>
    $('#file').setInputFiles({
      name: 'scene-notes.json',
      mimeType: 'application/json',
      buffer: Buffer.from(buffer),
    })
  await file(json)
  await page.waitForFunction(() => document.querySelector('#kind').value === '接戏提醒')
  assert.equal(await memo.inputValue(), body)
  await file('{}')
  await $('#status').filter({ hasText: '无法打开' }).waitFor()
  await $('#send').click()
  assert.equal(await save('#deliver'), '03　清晨\n\n' + body)

  const desktop = await page.context().browser().newPage({ offline: true })
  try {
    await desktop.setViewportSize({ width: 390, height: 760 })
    await desktop.evaluate(() => {
      window.omni = {
        canvas: {
          addText: async (input) => {
            window.written = input
            throw Error('cancel')
          },
        },
      }
    })
    await desktop.setContent(await readFile('community/scene-notes/index.html', 'utf8'))
    assert.equal(await desktop.locator('textarea').count(), 1)
    await desktop.fill('#scene', '03')
    await desktop.fill('#place', '清晨')
    await desktop.fill('#memo', '车站')
    await desktop.click('[data-mark="接戏"]')
    await desktop.press('#memo', 'Control+Enter')
    await desktop.getByText('未添加，内容已保留。').waitFor()
    assert.deepEqual(await desktop.evaluate(() => window.written), {
      title: '场景速记',
      text: '03　清晨\n\n车站\n【接戏】',
    })
    assert.equal(await desktop.inputValue('#memo'), '车站\n【接戏】')
    await desktop.evaluate(() => {
      window.omni.canvas.addText = async (input) => {
        window.sent = input
      }
    })
    await desktop.click('#send')
    await desktop.getByText('已添加到画布，原稿仍在本页。').waitFor()
    assert.deepEqual(await desktop.evaluate(() => window.sent), await desktop.evaluate(() => window.written))
    assert.equal(await desktop.evaluate(() => document.documentElement.scrollWidth), 390)
  } finally {
    await desktop.close()
  }
}
