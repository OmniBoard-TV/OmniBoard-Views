import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
const { items } = JSON.parse(await readFile('dist/catalog.json', 'utf8'))
const browser = await chromium.launch({ headless: true, channel: process.env.BROWSER_CHANNEL || undefined })
const server = spawn(process.execPath, ['scripts/preview.mjs'], {
  env: { ...process.env, PORT: '43819' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
try {
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve)
    server.once('exit', () => reject(new Error('preview failed')))
  })
  await mkdir('test-results', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:43819/')
  await page.locator('article').first().waitFor()
  assert.equal(await page.locator('article').count(), items.length)
  await page.screenshot({ path: 'test-results/desktop.png' })
  await page.locator('#switches button').nth(1).click()
  assert.equal(await page.locator('.feature').getAttribute('href'), '#product')
  await page.locator('#art img').evaluate((img) => img.decode())
  assert.equal(await page.locator('article img').count(), items.length)
  const quick = page.waitForEvent('download')
  await page.locator('.card-tools button').first().click()
  assert.equal(
    createHash('sha256')
      .update(await readFile(await (await quick).path()))
      .digest('hex'),
    items[0].sha256,
  )
  await page.locator('.get-app').click()
  await page
    .locator('#desktop')
    .getByText(/安装包未签名/)
    .waitFor()
  const installer = await page.locator('#desktop a').getAttribute('href')
  await page.locator('#desktop summary').click()
  const digest = await page.locator('#desktop code').textContent()
  assert.match(digest, /^[A-F0-9]{64}$/)
  assert.ok(
    installer.startsWith(
      'https://cdn.omniboard.tv/webcanvas/web/desktop/' + digest.slice(0, 16).toLowerCase() + '/',
    ),
  )
  await page.locator('.nav-tab').click()
  await page.locator('.publish').click()
  await page.locator('input[type=file]').setInputFiles('community/scene-notes/index.html')
  for (const [name, value] of Object.entries({
    id: 'test-submit',
    author: 'Example',
    category: '场记',
    description: '视图测试',
    tags: '剧本，笔记',
  })) {
    await page.locator('#submit-view input[name="' + name + '"]').fill(value)
  }
  const submit = page.waitForEvent('download')
  await page.locator('#submit-view form button').click()
  const meta = JSON.parse(await readFile(await (await submit).path(), 'utf8'))
  assert.deepEqual(meta.tags, ['剧本', '笔记'])
  assert.equal(meta.name, '场景速记')
  await page.locator('.dismiss').click()
  await page.locator('#query').fill('电商')
  assert.equal(await page.locator('article').count(), items.filter((i) => i.category === '电商广告').length)
  await page.locator('#query').fill('')
  await page.locator('.heart').first().click()
  await page.reload()
  await page.locator('#saved').click()
  assert.equal(await page.locator('article').count(), 1)
  await page.locator('#saved').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: 'test-results/mobile.png' })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  await page.setViewportSize({ width: 1280, height: 820 })
  for (const item of items.filter((x) => x.official)) {
    await page.locator('article > a[href="#' + item.id + '"]').click()
    await page.locator('dialog[open]').waitFor()
    await page.locator('#detail-art img').evaluate((img) => img.decode())
    assert.equal(await page.locator('#title').textContent(), item.name)
    if (item.id === 'code-film') {
      await page.locator('#demo').click()
      await page.frameLocator('#stage iframe').locator('#sample').waitFor()
      await page.locator('#demo').click()
      await page.locator('#source summary').click()
      await page.locator('#code').filter({ hasText: '<title>代码成片</title>' }).waitFor()
    }
    const wait = page.waitForEvent('download')
    await page.locator('#download').click()
    const download = await wait
    assert.equal(download.suggestedFilename(), item.name + '.html')
    const html = await readFile(await download.path(), 'utf8')
    assert.equal(createHash('sha256').update(html).digest('hex'), item.sha256)
    await page.keyboard.press('Escape')
    const v = await browser.newPage({ viewport: { width: 1280, height: 820 } })
    v.on('pageerror', (e) => errors.push(item.id + ': ' + e.message))
    await v.setContent(html)
    const drawer = (await v.locator('main.drawer').count()) > 0
    await v.locator('.record').first().waitFor({ timeout: 3000, state: 'attached' })
    if (item.id === 'code-film') await v.screenshot({ path: 'test-results/code-film.png' })
    if (item.id === 'code-film') {
      await v.getByText('播放预演').click()
      await v.locator('.preview input').fill('5')
      assert.match(await v.locator('.stage').innerText(), /曲线/)
      await v.getByLabel('画幅').selectOption('9:16')
      await v.locator('.result summary').click()
      assert.match(await v.locator('pre').innerText(), /9:16/)
    }
    assert.equal(await v.locator('#list [aria-current=true]').count(), 1)
    await v.locator('#focus').click()
    assert.equal(await v.locator('.inspector').isVisible(), false)
    await v.keyboard.press('Escape')
    if (drawer) await v.locator('#edit').click()
    assert.equal(await v.locator('.inspector').isVisible(), true)
    if (drawer) await v.locator('#close-edit').click()
    if (item.id === 'social') {
      await v.locator('.frame').click({ position: { x: 60, y: 100 } })
      assert.ok(Number(await v.getByLabel('焦点 X %').inputValue()) < 25)
      await v.locator('.people button').nth(1).click()
      assert.equal(await v.getByLabel('渠道').inputValue(), '方形封面')
    }
    if (item.id === 'assets') {
      await v.getByText('紧凑列表').click()
      assert.ok(await v.locator('.kanban.dense').isVisible())
      await v.getByText('缩略图', { exact: true }).click()
      await v.getByLabel('移动素材 01').selectOption('补拍')
      assert.equal(await v.locator('.column').last().locator('.asset').count(), 2)
    }
    if (item.id === 'campaign') {
      await v.locator('.options').first().locator('button').nth(1).click()
      assert.match(await v.locator('.copy strong').innerText(), /一只包/)
    }
    if (item.id === 'continuity') {
      assert.equal(await v.locator('.changed').count(), 2)
      await v.getByText('滑动对照', { exact: true }).click()
      await v.getByLabel('对照分界线').fill('65')
      assert.equal(await v.locator('.compare').evaluate((e) => e.style.getPropertyValue('--split')), '65%')
      await v.getByText('并排', { exact: true }).click()
      const marks = v.locator('input.changed')
      await marks.last().fill(await marks.first().inputValue())
      await marks.last().press('Enter')
      assert.equal(await v.locator('.changed').count(), 0)
    }
    if (item.id === 'campaign') {
      await v.getByText('应用此组合').click()
      assert.match(await v.locator('.record textarea').first().inputValue(), /一只包/)
    }
    if (item.id === 'cast') {
      await v.getByText('角色对照', { exact: true }).click()
      assert.ok(await v.locator('.lineup').isVisible())
    }
    if (item.id === 'series') {
      await v.getByText('未回收', { exact: true }).first().click()
      assert.equal(await v.locator('.episode:visible:not([data-open])').count(), 0)
    }
    if (item.id === 'trailer' || item.id === 'retake') {
      const before = await v
        .locator('.record input,.record textarea')
        .evaluateAll((n) => n.map((v) => v.value))
      await v.locator('#controls button').first().click()
      assert.notDeepEqual(
        await v.locator('.record input,.record textarea').evaluateAll((n) => n.map((v) => v.value)),
        before,
      )
    }
    if (item.id === 'mv') {
      const tap = v.getByText('点按测速', { exact: true })
      await tap.click()
      await v.waitForTimeout(320)
      await tap.click()
      await v.getByText('采用', { exact: true }).click()
      assert.equal(await v.locator('#state').innerText(), '未保存')
    }
    const toggles = {
      ugc: '镜像',
      storyboard: '构图线',
      product: '细节放大',
      subtitle: '译文',

      comic: '对白',
    }
    if (toggles[item.id]) {
      const toggle = v.locator('#controls').getByText(toggles[item.id], { exact: true })
      const before = await toggle.getAttribute('aria-pressed')
      await toggle.click()
      assert.notEqual(await toggle.getAttribute('aria-pressed'), before)
    }
    await v.setViewportSize({ width: 1132, height: 515 })
    assert.equal(await v.evaluate(() => document.documentElement.scrollWidth), 1132, item.id)
    await v.setViewportSize({ width: 1280, height: 820 })
    if (item.id === 'lesson') {
      await v.getByText('查看验收问题').click()
      assert.ok(await v.getByText('支点在哪里？', { exact: true }).first().isVisible())
    }
    if (item.id === 'comic') {
      await v.locator('.people button').nth(1).click()
      assert.equal(await v.getByLabel('页码').inputValue(), '2')
    }
    if (item.id === 'product') {
      await v.locator('.references input').setInputFiles('test-results/code-film.png')
      await v.locator('img.reference').waitFor({ timeout: 3000 })
      await v.locator('#list button').nth(1).click()
      assert.equal(await v.locator('img.reference').count(), 0)
      await v.locator('#list button').first().click()
      await v.locator('.references').getByText('移除').click()
      assert.equal(await v.locator('img.reference').count(), 0)
    }
    if (item.id === 'blocking') {
      const board = v.locator('canvas')
      // Let the responsive stage settle after resizing before measuring drag coordinates.
      await board.click({ trial: true })
      const { x, y, width, height } = await board.boundingBox()
      await v.mouse.move(x + width * 0.25, y + height * 0.34)
      await v.mouse.down()
      await v.mouse.move(x + width * 0.6, y + height * 0.5, { steps: 5 })
      await v.mouse.up()
      assert.equal(await v.locator('.record').first().getByLabel('X %').inputValue(), '60')
    }
    if (item.id === 'subtitle') {
      const srt = v.waitForEvent('download')
      await v.getByText('下载 subtitles.srt').click()
      assert.match(await readFile(await (await srt).path(), 'utf8'), /00:00:02,100 --> 00:00:05,500/)
    }
    if (item.id === 'title-motion') {
      await v.getByText('播放字效').click()
      await v.getByText('停止预演').click()
    }
    await v.locator('#blank').click()
    await v.locator('dialog[open] button').last().click()
    assert.equal(await v.locator('#list button').count(), 1)
    await v.locator('#add').click()
    await v.locator('.record').last().locator('textarea,input').first().fill('新内容')
    await v.locator('.record').last().getByText('上移').click()
    assert.equal(await v.locator('#state').innerText(), '未保存')
    await v.setViewportSize({ width: 390, height: 844 })
    assert.equal(await v.evaluate(() => document.documentElement.scrollWidth), 390, item.id)
    await v.close()
    console.log('PASS', item.id)
  }
  const notes = await browser.newPage({ viewport: { width: 390, height: 760 } })
  await notes.evaluate(() => {
    window.omni = {
      canvas: {
        addText: async (input) => {
          window.written = input
          throw new Error('cancel')
        },
      },
    }
  })
  await notes.setContent(await readFile('community/scene-notes/index.html', 'utf8'))
  await notes.locator('#scene').fill('03')
  await notes.locator('#place').fill('清晨')
  await notes.locator('#memo').fill('车站')
  await notes.locator('[data-mark="接戏"]').click()
  await notes.locator('#memo').press('Control+Enter')
  await notes.getByText('未添加，内容已保留。').waitFor()
  assert.equal(await notes.locator('#memo').inputValue(), '车站\n【接戏】')
  assert.equal(await notes.evaluate(() => window.written.text), '03　清晨\n\n车站\n【接戏】')
  assert.equal(await notes.evaluate(() => document.documentElement.scrollWidth), 390)
  await notes.close()
  console.log('PASS scene-notes')
  await page.goto(new URL('../release/OmniBoard-Views.html', import.meta.url).href)
  await page.locator('#art img').evaluate((img) => img.decode())
  await page.locator('.feature').click()
  await page.locator('#demo').click()
  await page.frameLocator('#stage iframe').locator('#sample').waitFor()
  const offline = page.waitForEvent('download')
  await page.locator('#download').click()
  assert.equal((await offline).suggestedFilename(), '代码成片.html')
  assert.deepEqual(errors, [])
} finally {
  server.kill()
  await browser.close()
}
