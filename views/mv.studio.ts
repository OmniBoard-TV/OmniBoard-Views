import type { Row, StudioContext } from '../src/types.ts'
import { button, el, icon, pad } from '../src/studio.ts'
import { clock, time } from '../src/tools.ts'

const fields = {
  bpm: '.fields label:nth-child(2) input',
  meter: '.fields label:last-child input',
  bars: '.cells label:last-child input',
  name: '.cells input',
  add: '#add',
}
type Issue = { message: string; field: keyof typeof fields; row?: number }

export function sequence(rows: Row[], values: string[]) {
  const issues: Issue[] = []
  const bpm = Number(values[1])
  const meter = Number(values[2])
  if (!(bpm >= 30 && bpm <= 300)) issues.push({ message: 'BPM 需为 30–300，可连续点按测速。', field: 'bpm' })
  if (!Number.isInteger(meter) || meter < 1 || meter > 32)
    issues.push({ message: '每小节拍数需为 1–32 的整数。', field: 'meter' })
  let count = 0
  const parts = rows.map(([name, scene, , bars], index) => {
    const start = count
    const n = Number(bars)
    if (!Number.isInteger(n) || n < 1 || n > 9999) {
      issues.push({
        message: '乐段 ' + pad(index + 1) + ' 请填 1–9999 的整数小节数。',
        row: index,
        field: 'bars',
      })
    } else count += n
    if (!name.trim() && !scene.trim())
      issues.push({
        message: '乐段 ' + pad(index + 1) + ' 请填写段落名或表演与叙事。',
        row: index,
        field: 'name',
      })
    return { start, end: count, index }
  })
  if (!rows.length) issues.push({ message: '请先添加乐段。', field: 'add' })
  const valid = issues.every((issue) => issue.field === 'name')
  return { parts, count, issues, beat: valid ? 60 / bpm : 0, meter: valid ? meter : 0 }
}

function tapTempo({ controls, app, signal, status }: StudioContext) {
  const label = controls.querySelector('b')!
  const bpm = app.querySelector<HTMLInputElement>(fields.bpm)!
  if (bpm.getAttribute('aria-invalid') === 'true') label.textContent = '— BPM'
  const [tap, apply] = controls.querySelectorAll('button')
  label.setAttribute('role', 'status')
  tap.prepend(icon('M2 12h5l3-8 4 16 3-8h5'))
  tap.title = '跟随节奏连续点按或按 T 键，停顿超过 2 秒后重测'
  tap.setAttribute('aria-keyshortcuts', 'T')
  tap.className = 'mv-tap'
  let last = -Infinity
  tap.addEventListener('click', () => {
    const now = performance.now()
    const gap = now - last
    last = now
    if (gap > 2000) status('再敲一次估算 BPM，连续敲击可取平均值。')
    else if (gap < 200) {
      label.textContent = '请放慢'
      apply.disabled = true
    } else status('点击「采用」重新计算所有段落，停顿超过 2 秒可重测。')
  })
  document.addEventListener(
    'keydown',
    (e) => {
      if (
        e.key.toLowerCase() !== 't' ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.isComposing ||
        document.querySelector('dialog[open]') ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable || e.target.matches('input,textarea,select')))
      )
        return
      e.preventDefault()
      tap.click()
    },
    { signal },
  )
}

function repair(ctx: StudioContext, issues: Issue[]) {
  const { app, root, rows, selected } = ctx
  const first = issues[0]
  const field = (issue: Issue) => app.querySelector<HTMLInputElement>(fields[issue.field])!
  for (const issue of issues) {
    if (issue.row === undefined || issue.row === selected) field(issue).setAttribute('aria-invalid', 'true')
  }
  const hint = el('div', '', 'mv-fix')
  const blank = !rows[selected].some((v) => v.trim())
  if (blank && first.row === selected) {
    hint.classList.add('mv-start')
    hint.append(el('span', '选择乐段长度，再填写表演与叙事。'))
    for (const size of [4, 8, 16])
      hint.append(
        button(size + ' 小节', () => {
          rows[selected][0] = selected === 0 ? '开场' : '新乐段'
          rows[selected][3] = String(size)
          ctx.change()
          if (app.classList.contains('focus')) app.querySelector<HTMLButtonElement>('#focus')!.click()
          app.querySelector<HTMLTextAreaElement>('.cells textarea')!.focus()
        }),
      )
  } else {
    hint.append(
      el('span', first.message),
      button('去修正', () => {
        if (first.row !== undefined) ctx.select(first.row)
        if (app.classList.contains('focus')) app.querySelector<HTMLButtonElement>('#focus')!.click()
        field(first).focus()
        field(first).select()
      }),
    )
  }
  root.prepend(hint)
}

export function enhance(ctx: StudioContext) {
  const { root, app, rows, values, selected, signal } = ctx
  const { parts, count, beat, meter, issues } = sequence(rows, values)
  app.querySelectorAll('.inspector [aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'))
  if (issues.length) repair(ctx, issues)
  tapTempo(ctx)
  function describe(index: number) {
    const [, scene, cut] = rows[index]
    const description = root.querySelector('.composition p')
    if (description) description.textContent = [scene, cut].filter(Boolean).join('  ·  ')
  }
  const rhythm = root.querySelector<HTMLElement>('.rhythm')!
  const stage = root.querySelector<HTMLElement>('.stage')!
  const toolbar = root.querySelector<HTMLElement>('.timebar')!
  const scrub = () => root.querySelector<HTMLInputElement>('.transport input')!
  const colors = ['#b2b6ff', '#7ad4ca', '#eab586', '#daa6ef']
  const color = (i: number) => colors[i % colors.length]
  for (const key of ['#list button', '.track button'])
    app.querySelectorAll<HTMLElement>(key).forEach((node, i) => node.style.setProperty('--part', color(i)))
  if (!meter) {
    describe(selected)
    for (const node of app.querySelectorAll('.length,.stats b')) node.textContent = '—'
    stage.querySelector('small')?.remove()
    stage.querySelector('.beats')?.remove()
    root.replaceChildren(root.querySelector('.mv-fix')!, stage)
    return
  }
  const perRow = Math.max(1, Math.min(4, Math.ceil(count / 4), Math.floor(16 / meter)))
  const pageSize = perRow * 4
  const totalBeats = count * meter
  const at = (bar: number) => parts.find((p) => p.end > bar)!
  const band = el('div', '', 'mv-strip')
  const grid = el('div', '', 'mv-grid')
  const now = el('b')
  const heading = el('div', '', 'mv-heading')
  const barTime = el('small', '共 ' + count + ' 小节')
  const title = el('b')
  const length = el('span')
  let current = -1,
    page = -1
  const position = (n: number) =>
    '小节 ' + pad(Math.floor(n / meter) + 1) + ' · 第 ' + ((n % meter) + 1) + ' 拍'

  // Keep the shared transport as the sole playback clock, even across a section selection.
  function seek(n: number, focus = false) {
    const i = at(Math.floor(n / meter)).index
    if (i !== selected) ctx.select(i)
    const input = scrub()
    // Keep a boundary on the new beat when accumulated floating-point clip times differ.
    input.value = String(n * beat + (n ? 1e-8 : 0))
    input.dispatchEvent(new Event('input'))
    if (focus)
      queueMicrotask(() =>
        root.querySelector<HTMLElement>('.mv-grid [aria-current=true]')?.focus({ preventScroll: true }),
      )
  }
  const previous = button('', () => seek((page - 1) * pageSize * meter, true), 'M14 6l-6 6 6 6')
  const next = button('', () => seek((page + 1) * pageSize * meter, true), 'M10 6l6 6-6 6')
  previous.setAttribute('aria-label', '上一组小节')
  next.setAttribute('aria-label', '下一组小节')
  heading.append(now, barTime)
  if (count > pageSize) heading.append(previous, next)
  grid.style.setProperty('--cols', String(perRow))
  band.append(heading, rhythm)
  const duo = el('div', '', 'mv-duo')
  stage.before(duo)
  duo.append(stage, band)
  rhythm.replaceChildren(grid)
  grid.setAttribute('aria-label', '点击拍点定位，左右逐拍，上下逐小节')
  grid.setAttribute('role', 'group')

  function drawPage() {
    grid.replaceChildren()
    previous.disabled = !page
    next.disabled = (page + 1) * pageSize >= count
    const start = page * pageSize
    for (let bar = start; bar < Math.min(count, start + pageSize); bar++) {
      const { index } = at(bar)
      const cell = el('div', '', 'mv-bar')
      cell.style.setProperty('--part', color(index))
      const heading = el('span', pad(bar + 1))
      const hits = el('div', '', 'mv-hits')
      for (let i = 0; i < meter; i++) {
        const n = bar * meter + i
        const hit = button('', () => seek(n, true))
        hit.tabIndex = -1
        hit.classList.toggle('first', !i)
        hit.setAttribute('aria-label', '定位第 ' + (n + 1) + ' 拍')
        hit.title = [rows[index][0], position(n), time(n * beat)].join('　')
        hits.append(hit)
      }
      cell.append(heading, hits)
      grid.append(cell)
    }
  }
  grid.onkeydown = (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -meter, ArrowDown: meter }[e.key]
    if (!by) return
    e.preventDefault()
    seek(Math.min(totalBeats - 1, Math.max(0, current + by)), true)
  }

  const adjust = (by: number) => {
    const { index, start, end } = at(Math.floor(current / meter))
    rows[index][3] = String(end - start + by)
    ctx.change(index)
    root.querySelector<HTMLButtonElement>(by > 0 ? '.mv-plus' : '.mv-minus')!.focus({ preventScroll: true })
  }
  const minus = button('−', () => adjust(-1))
  minus.className = 'mv-minus'
  minus.setAttribute('aria-label', '缩短一小节')
  const plus = button('+', () => adjust(1))
  plus.className = 'mv-plus'
  plus.setAttribute('aria-label', '延长一小节')
  const split = button(
    '从本小节拆分',
    () => {
      const bar = Math.floor(current / meter)
      const { index, start, end } = at(bar)
      rows[index][3] = String(bar - start)
      rows.splice(index + 1, 0, ['新乐段', rows[index][1], '', String(end - bar)])
      ctx.change(index + 1)
      ctx.status('已从第 ' + (bar + 1) + ' 小节拆分，总时长不变。')
    },
    'M4 6h6m4 0h6M4 18h6m4 0h6M12 3v18',
  )
  const stepper = el('div', '', 'mv-stepper')
  stepper.append(minus, length, plus)
  toolbar.replaceChildren(title, el('small', '点击拍点定位 · 方向键微调', 'mv-help'), stepper, split)
  const input = scrub()
  const hours = +input.max >= 3600
  const output = root.querySelector('output')!
  if (hours) root.querySelector('.readout')!.textContent = clock(+input.max)
  function sync() {
    if (hours) output.textContent = clock(+input.value)
    const n = Math.min(totalBeats - 1, Math.floor(+input.value / beat + 1e-8))
    if (n === current) return
    current = n
    const bar = Math.floor(n / meter)
    const section = at(bar)
    if (page !== Math.floor(bar / pageSize)) {
      page = Math.floor(bar / pageSize)
      drawPage()
    }
    const prior = grid.querySelector<HTMLElement>('[aria-current=true]')
    if (prior) {
      prior.removeAttribute('aria-current')
      prior.tabIndex = -1
    }
    const active = grid.querySelectorAll('button')[n % (pageSize * meter)]
    active.setAttribute('aria-current', 'true')
    active.tabIndex = 0
    now.textContent = position(n)
    const { index, start, end: until } = section
    describe(index)
    const bars = until - start
    title.textContent =
      pad(index + 1) +
      '　' +
      (rows[index][0] || '未命名乐段') +
      '　' +
      time(start * meter * beat) +
      ' – ' +
      time(until * meter * beat)
    title.style.setProperty('--part', color(index))
    length.textContent = bars + ' 小节'
    split.disabled = bar === start || rows.length >= 120
    split.title =
      rows.length >= 120
        ? '已达到 120 段上限'
        : bar === start
          ? '先选择本段中间的小节'
          : '从第 ' + (bar + 1) + ' 小节开始新乐段'
    minus.disabled = bars <= 1
    plus.disabled = bars >= 9999
  }
  const observer = new MutationObserver(sync)
  observer.observe(root.querySelector('.needle')!, { attributes: true, attributeFilter: ['style'] })
  signal.addEventListener('abort', () => observer.disconnect())
  input.step = 'any'
  input.onchange = () => {
    const value = input.value
    const section = at(Math.min(count - 1, Math.floor(+value / (meter * beat))))
    if (section.index === selected) return
    ctx.select(section.index)
    const updated = scrub()
    updated.value = value
    updated.dispatchEvent(new Event('input'))
    updated.focus({ preventScroll: true })
  }
  input.onkeydown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      seek(Math.max(0, Math.min(totalBeats - 1, current + (e.key === 'ArrowRight' ? 1 : -1))))
      scrub().focus()
    }
  }
  seek(parts[selected].start * meter)
  sync()
}
