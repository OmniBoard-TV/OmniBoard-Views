import { canDownload, download, handoff } from '../src/handoff.ts'
import type { StudioContext } from '../src/types'
import type { Schedule } from './storyboard.ts'
import { button, el, icon, pad } from '../src/studio.ts'
import { num, time } from '../src/tools.ts'

function exportList({ app, rows, values }: StudioContext, { rate, cuts }: Schedule) {
  const table = [
    ['场次', '镜号', '动作 / 台词', '景别', '运镜', '时长（秒）', 'FPS', '首帧', '末帧'],
    ...rows.map(([action, scale, move], i) => {
      const { start, end, duration } = cuts[i]
      return [values[0], pad(i + 1), action, scale, move, duration, rate, start, end - 1]
    }),
  ]
  const csv = table
    .map((row) =>
      row
        .map((value) => {
          const s = String(value)
          const safe = /^[\s]*[=+@-]/.test(s) ? "'" + s : s
          return '"' + safe.replaceAll('"', '""') + '"'
        })
        .join(','),
    )
    .join('\r\n')
  const file = (values[0].trim() || '分镜表') + '.csv'
  if (canDownload()) download(file, '\ufeff' + csv)
  else
    handoff(
      app,
      '分镜表 CSV',
      { output: csv, stats: [{ label: '镜头', value: String(rows.length) }] },
      file,
      false,
    )
}

function batch({ app, rows, selected, change, status, signal }: StudioContext, { rate, cuts }: Schedule) {
  const dialog = el('dialog', '', 'sb-batch')
  dialog.setAttribute('aria-label', '批量调时')
  const form = el('form')
  function field(name: string, initial: number, max: number, step: string) {
    const label = el('label', name)
    const input = el('input')
    input.type = 'number'
    input.required = true
    input.min = step
    input.step = step
    input.max = String(max)
    input.value = String(initial)
    label.append(input)
    form.append(label)
    return input
  }
  const first = field('起始镜号', 1, rows.length, '1')
  const last = field('结束镜号', rows.length, rows.length, '1')
  const seconds = field('每镜时长（秒）', cuts[selected].duration, 1e6, String(1 / rate))
  seconds.step = 'any'
  const summary = el('p')
  function preview() {
    last.min = String(Math.max(1, +first.value))
    const count = +last.value - +first.value + 1
    const before = cuts.slice(+first.value - 1, +last.value).reduce((sum, cut) => sum + cut.duration, 0)
    summary.textContent = form.matches(':valid')
      ? count + ' 镜合计　' + time(before) + ' → ' + time(count * +seconds.value)
      : '请检查镜号范围和时长'
  }
  form.oninput = preview
  const actions = el('nav')
  const cancel = button('取消', () => dialog.close())
  cancel.type = 'button'
  actions.append(cancel, el('button', '应用时长'))
  form.append(summary, actions)
  form.onsubmit = (event) => {
    event.preventDefault()
    const targets = rows.slice(+first.value - 1, +last.value)
    targets.forEach((row) => (row[3] = seconds.value))
    dialog.close()
    change()
    status('已将 ' + targets.length + ' 镜设为每镜 ' + time(+seconds.value))
  }
  dialog.append(el('h2', '批量调时'), form)
  const remove = () => dialog.remove()
  dialog.onclose = () => {
    signal.removeEventListener('abort', remove)
    remove()
  }
  signal.addEventListener('abort', remove, { once: true })
  app.append(dialog)
  preview()
  dialog.showModal()
  seconds.select()
}

function sequence(ctx: StudioContext, { cuts }: Schedule, showLarge: () => void) {
  const { app, rows, change, select, selected, status } = ctx
  const list = app.querySelector<HTMLElement>('#list')!
  const cards = list.querySelectorAll<HTMLButtonElement>(':scope > button')
  const hint = el('small', '拖动排序 · Alt + ↑ / ↓', 'sb-hint')
  hint.prepend(icon('M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1'))
  list.after(hint)
  ctx.signal.addEventListener('abort', () => hint.remove(), { once: true })
  let from = -1
  function focus(index: number) {
    app.querySelector<HTMLButtonElement>('#list > button:nth-child(' + (index + 1) + ')')?.focus()
  }
  function move(i: number, to: number) {
    if (i === to || i < 0 || to < 0 || to >= rows.length) return
    rows.splice(to, 0, ...rows.splice(i, 1))
    change(to)
    focus(to)
    status('镜头 ' + pad(i + 1) + ' 已移至 ' + pad(to + 1))
  }
  cards.forEach((card, i) => {
    const [action, scale, moveLabel, s] = rows[i]
    const detail = card.querySelector('.item-label small')!
    detail.textContent = [scale || '待定景别', moveLabel || '待定运镜'].join(' · ')
    const missing = !action.trim() || !scale.trim() || !moveLabel.trim() || !num(s)
    if (missing) card.dataset.incomplete = ''
    const { start, end, valid } = cuts[i]
    card.append(el('span', valid ? start + ' – ' + (end - 1) + ' 帧' : '待修正时长', 'sb-range'))
    if (!card.querySelector('.thumb')) {
      const empty = el('span', '待选参考图', 'thumb sb-empty')
      card.prepend(empty)
    }
    card.title += ' · 拖动排序，Alt + ↑ / ↓ 移动镜头'
    card.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown')
    card.draggable = true
    card.ondragstart = (e) => {
      from = i
      e.dataTransfer!.effectAllowed = 'move'
      e.dataTransfer!.setData('application/x-omniboard-shot', String(i + 1))
    }
    card.ondragover = (e) => {
      if (from === -1 || from === i) return
      e.preventDefault()
      card.dataset.drop = from < i ? 'after' : 'before'
    }
    card.ondragleave = () => delete card.dataset.drop
    card.ondrop = (e) => {
      e.preventDefault()
      delete card.dataset.drop
      move(from, i)
    }
    card.ondragend = () => {
      from = -1
      cards.forEach((b) => delete b.dataset.drop)
    }
    card.onkeydown = (e) => {
      const d = ['ArrowRight', 'ArrowDown'].includes(e.key)
        ? 1
        : ['ArrowLeft', 'ArrowUp'].includes(e.key)
          ? -1
          : 0
      if (!d) return
      e.preventDefault()
      if (e.altKey) move(i, i + d)
      else if (i + d >= 0 && i + d < rows.length) {
        select(i + d)
        focus(i + d)
      }
    }
    card.onclick = (event) => {
      if (i === selected && app.classList.contains('sb-sheet')) showLarge()
      else select(i)
      if (!event.detail) focus(i)
    }
  })
}

function inspector({ app, rows, selected, change, signal }: StudioContext, { rate, cuts }: Schedule) {
  const cells = app.querySelector<HTMLElement>('.cells')!
  const [scale, move, seconds] = cells.querySelectorAll('input')
  const fps = app.querySelectorAll<HTMLInputElement>('.fields input')[1]
  fps.placeholder = '默认 24'
  const presets = el('div', '', 'sb-scales')
  const sizes = ['远景', '全景', '中景', '近景', '特写']
  sizes.forEach((name, i) => {
    const choose = button(name, () => {
      rows[selected][1] = name
      change()
      app.querySelectorAll<HTMLButtonElement>('.sb-scales button')[i]?.focus()
    })
    choose.setAttribute('aria-pressed', String(scale.value === name))
    const size = [0.31, 0.5, 0.77, 1.12, 1.7][i]
    const frame = icon('M2 4h20v16H2z')
    const figure = icon('M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M3 29v-4q0-7 9-7t9 7v4')
    const body = figure.firstElementChild!
    body.setAttribute(
      'transform',
      'translate(12 ' + (i === 4 ? 12 : 10) + ') scale(' + size + ') translate(-12 -12)',
    )
    body.setAttribute('fill', 'currentColor')
    frame.append(body)
    choose.prepend(frame)
    presets.append(choose)
  })
  cells.children[0].after(presets)
  seconds.placeholder = '默认 3 秒'
  const stepper = el('div', '', 'sb-trim')
  const { start, end, duration } = cuts[selected]
  function step(dir: number) {
    const adjust = button(
      '',
      () => {
        const next = duration + dir / rate
        rows[selected][3] = String(+next.toFixed(9))
        change()
        app
          .querySelector<HTMLButtonElement>(
            dir < 0 ? '.sb-trim button:first-child' : '.sb-trim button:last-child',
          )
          ?.focus()
      },
      dir < 0 ? 'M5 12h14' : 'M5 12h14M12 5v14',
    )
    adjust.title = dir < 0 ? '缩短一帧' : '延长一帧'
    adjust.setAttribute('aria-label', adjust.title)
    adjust.disabled = dir < 0 ? end - start <= 1 : duration + 1 / rate > 1e6
    return adjust
  }
  stepper.append(step(-1), el('span', String(end - start) + ' 帧'), step(1))
  cells.append(stepper)
  const motions = el('datalist')
  motions.id = 'sb-motion'
  for (const name of ['固定', '缓推', '拉远', '跟随', '横移', '摇摄', '环绕', '升降'])
    motions.append(new Option(name))
  move.setAttribute('list', motions.id)
  cells.append(motions)
  signal.addEventListener(
    'abort',
    () => {
      stepper.remove()
      presets.remove()
      motions.remove()
    },
    { once: true },
  )
}

export function storyboard(ctx: StudioContext, plan: Schedule) {
  const { app, root, controls, signal } = ctx
  const focus = app.querySelector<HTMLButtonElement>('#focus')!
  const [guides, clean] = controls.querySelectorAll('button')
  for (const [toggle, key, path] of [
    [guides, 'guides', 'M8 3v18m8-18v18M3 8h18M3 16h18'],
    [clean, 'clean', 'M3 4l18 16M9 6q7-3 13 6l-3 4M5 8l-3 4q6 9 14 6'],
  ] as const) {
    toggle.prepend(icon(path))
    if (root.dataset[key] === 'true') toggle.click()
    toggle.addEventListener('click', () => {
      root.dataset[key] = String(root.classList.contains(key))
    })
  }
  const mode = el('div', '', 'sb-mode')
  const large = button('大图', () => setMode(false), 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6')
  const contact = button('联系表', () => setMode(true), 'M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z')
  mode.append(large, contact)
  const play = root.querySelector<HTMLButtonElement>('.transport button')!
  function setMode(sheet: boolean) {
    if (sheet && play.textContent === '暂停预演') play.click()
    if (sheet && app.classList.contains('focus')) focus.click()
    app.classList.toggle('sb-sheet', sheet)
    large.setAttribute('aria-pressed', String(!sheet))
    contact.setAttribute('aria-pressed', String(sheet))
    guides.hidden = clean.hidden = sheet
  }
  controls.prepend(mode)
  setMode(app.classList.contains('sb-sheet'))
  const toLarge = () => setMode(false)
  play.addEventListener('click', toLarge)
  focus.addEventListener('click', toLarge, { signal })
  const batchButton = button('批量调时', () => batch(ctx, plan), 'M12 6a8 8 0 1 0 .01 0M10 2h4M12 10v4l3 1')
  const download = button(
    canDownload() ? '导出 CSV' : '查看 CSV',
    () => exportList(ctx, plan),
    'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  )
  root.querySelector('.timebar')!.append(batchButton, download)
  sequence(ctx, plan, toLarge)
  inspector(ctx, plan)
  if (plan.issue) {
    download.disabled = true
    const error = el('p', plan.issue, 'sb-warning')
    error.setAttribute('role', 'alert')
    root.querySelector('.timebar')!.after(error)
    root.querySelector('.plate span')?.replaceChildren('请检查帧率和时长')
  }
}
