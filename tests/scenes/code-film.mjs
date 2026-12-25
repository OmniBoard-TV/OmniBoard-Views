import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

export default async function (page) {
  const $ = (s) => page.locator(s)
  const lengths = () => $('#list .length').allTextContents()
  const first = $('.cf-cut').first()
  const scrub = $('.preview input')
  const seek = async (n) => scrub.fill(String(n))
  const sample = async () => {
    await $('#sample').click()
    await $('dialog[open] button').last().click()
  }
  assert.deepEqual(await lengths(), ['3s', '6s', '4s'])
  await page.getByText('播放预演').click()
  await seek(5)
  assert.match(await $('.stage').innerText(), /曲线/)
  await page.screenshot({ path: 'test-results/code-film-wave.png' })
  await seek(13)
  assert.equal(await $('.stage .cf-ring').count(), 1)
  await page.screenshot({ path: 'test-results/code-film-end.png' })
  await seek(5)
  await page.getByText('安全框').click()
  await scrub.press('Enter')
  assert.equal(await $('#list [aria-current=true] .length').innerText(), '6s')
  assert.equal(await $('.preview.guides').count(), 0)
  await page.getByLabel('画幅').selectOption('9:16')
  const rect = await $('.composition').boundingBox()
  assert.ok(Math.abs(rect.width / rect.height - 9 / 16) < 0.002)
  await page.screenshot({ path: 'test-results/code-film-tall.png' })
  await $('.result summary').click()
  assert.match(await $('pre').innerText(), /9:16/)
  await $('.result summary').click()
  await page.getByLabel('画幅').selectOption('16:9')
  await first.press('Shift+ArrowRight')
  assert.deepEqual(await lengths(), ['4s', '5s', '4s'])
  assert.ok(await first.evaluate((e) => document.activeElement === e))
  await first.press('ArrowLeft')
  assert.deepEqual(await lengths(), ['3.9s', '5.1s', '4s'])
  const grip = await first.boundingBox()
  const track = await $('.tape').boundingBox()
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await page.mouse.down()
  await page.mouse.move(grip.x + grip.width / 2 + track.width / 13, grip.y + grip.height / 2, { steps: 6 })
  await page.mouse.up()
  assert.equal(await $('.stats b').first().innerText(), '13s')
  const drag = parseFloat((await lengths())[0])
  assert.ok(Math.abs(drag - 4.9) < 0.05)
  await page.getByLabel('镜头加长 0.5 秒').click()
  assert.equal(await $('.stats b').first().innerText(), '13.5s')
  await $('.cf-length').click()
  await $('.cf-fit input').fill('30')
  await $('.cf-fit input').press('Enter')
  assert.equal(await $('.stats b').first().innerText(), '30s')
  assert.ok((await $('pre').textContent()).includes('→ 30s'))
  await page.getByLabel('撤销').click()
  assert.equal(await page.locator('.stats b').first().innerText(), '13.5s')
  await page.getByLabel('重做').click()
  assert.equal(await page.locator('.stats b').first().innerText(), '30s')
  await $('.cf-length').click()
  await $('.cf-fit input').fill('2')
  await $('.cf-fit input').press('Enter')
  assert.ok(await $('.cf-fit').isVisible())
  await page.keyboard.press('Escape')
  await $('.record .compact input').fill('-1')
  assert.equal(await $('.cf-check.pass').count(), 0)
  assert.ok(await $('.cf-length').isDisabled())
  await $('#list button').last().click()
  await $('.cf-check button').click()
  assert.equal(await $('.record input').inputValue(), '-1')
  await $('.record input').fill('4')
  assert.ok(await $('.cf-check.pass').isVisible())
  const download = page.waitForEvent('download')
  await page.getByText('下载 成片脚本.txt').click()
  assert.equal(await readFile(await (await download).path(), 'utf8'), await $('pre').textContent())
  await sample()
  await $('.references input').setInputFiles('test-results/code-film-390.png')
  await $('.composition > img').waitFor()
  await seek(4)
  assert.ok(await $('.composition > .cf-wave').isVisible())
  await seek(0)
  assert.ok(await $('.composition > img').isVisible())
  await page.setViewportSize({ width: 390, height: 844 })
  await $('#add').click()
  await $('.record textarea').first().fill('手机镜头')
  assert.equal(await $('.cf-trim').count(), 1)
  await $('.cf-trim .less').click()
  assert.equal(await $('.record input').inputValue(), '3.5')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  const host = await page.context().browser().newPage({ offline: true })
  host.setDefaultTimeout(4000)
  try {
    await host.evaluate(() => {
      window.omni = {
        project: { get: async () => ({ name: '项目预演' }) },
        state: {
          get: async () => null,
          set: async (data) => {
            window.saved = JSON.parse(data)
          },
        },
        canvas: {
          list: async () => ({ nodes: [], total: 0 }),
          addCodeFilm: async (input) => {
            window.sent = input
            return { id: 'demo' }
          },
          focus: async (id) => {
            window.focused = id
          },
        },
      }
    })
    await host.setContent(await readFile('test-results/code-film.html', 'utf8'))
    await host.getByLabel('画幅').selectOption('4:5')
    await host.getByLabel('影片标题').fill('光轨')
    await host.locator('.cf-length').click()
    await host.locator('.cf-fit input').fill('15')
    await host.locator('.cf-fit input').press('Enter')
    await host.locator('#save').click()
    const draft = await host.evaluate(() => window.saved)
    assert.deepEqual(draft.values, ['光轨', '4:5', ''])
    assert.deepEqual(
      draft.rows.map((row) => row[2]),
      ['3.46', '6.92', '4.62'],
    )
    await host.locator('#send').click()
    assert.deepEqual(await host.evaluate(() => window.sent), {
      title: '光轨',
      aspect: '4:5',
      seconds: 15,
      brief: await host.locator('pre').textContent(),
    })
    await host.locator('.jump').click()
    assert.equal(await host.evaluate(() => window.focused), 'demo')
  } finally {
    await host.close()
  }
}
