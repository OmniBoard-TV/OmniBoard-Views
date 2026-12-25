import type { Row, StudioContext } from '../src/types.ts'
import { el, button, icon, pad } from '../src/studio.ts'
import { motionArt } from '../src/scenery.ts'
import { round, time } from '../src/tools.ts'

// An omitted duration inherits the four-second import default. A malformed duration is preview-only.
function validDuration(raw: string) {
  return !raw.trim() || (/^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(raw.trim()) && +raw > 0 && +raw <= 600)
}
export const seconds = (row: Row) => (validDuration(row[2]) ? +row[2] || 4 : 4)
export function issue(row: Row) {
  if (!validDuration(row[2])) return '时长须为 0.01–600 秒，最多两位小数'
  if (!row[0].trim()) return '请填写画面与文案'
}

function durationTools({ app, rows, selected, change, signal }: StudioContext) {
  const field = app.querySelector<HTMLInputElement>('.record .compact input')!
  const row = rows[selected]
  field.placeholder = '默认 4 秒'
  field.setAttribute('aria-invalid', String(!validDuration(row[2])))
  app.querySelector('.record textarea')!.setAttribute('aria-invalid', String(!row[0].trim()))
  const tools = el('div', '', 'cf-trim')
  for (const step of [-0.5, 0.5]) {
    const key = step > 0 ? 'more' : 'less'
    const btn = button(step > 0 ? '+ 0.5' : '− 0.5', () => {
      row[2] = String(round(seconds(row) + step))
      change()
      app.querySelector<HTMLButtonElement>('.cf-trim .' + key)?.focus()
    })
    btn.className = key
    btn.setAttribute('aria-label', step > 0 ? '镜头加长 0.5 秒' : '镜头缩短 0.5 秒')
    btn.disabled = !validDuration(row[2]) || seconds(row) + step <= 0 || seconds(row) + step > 600
    tools.append(btn)
  }
  field.closest('label')!.after(tools)
  signal.addEventListener('abort', () => tools.remove())
}

function editCuts({ root, rows, change }: StudioContext, total: number) {
  const tape = root.querySelector<HTMLElement>('.tape')!
  const clips = Array.from(tape.querySelectorAll<HTMLButtonElement>('.track button'))
  const pct = (s: number) => (s * 100) / total + '%'
  let end = 0
  clips.forEach((clip, i) => {
    const duration = seconds(rows[i])
    const start = end
    end += duration
    clip.querySelector('b')!.append(el('small', time(duration)))
    if (!rows[i + 1] || !validDuration(rows[i][2]) || !validDuration(rows[i + 1][2])) return

    // A rolling edit shares a fixed number of hundredths between the two shots.
    const pair = round(duration + seconds(rows[i + 1]))
    const min = Math.max(0.01, round(pair - 600)),
      max = Math.min(600, round(pair - 0.01))
    if (max <= min) return
    const grip = el('div', '', 'cf-cut')
    grip.tabIndex = 0
    grip.setAttribute('role', 'slider')
    grip.setAttribute('aria-label', '剪辑点 ' + pad(i + 1) + ' 与 ' + pad(i + 2))
    grip.setAttribute('aria-valuemin', String(min))
    grip.setAttribute('aria-valuemax', String(max))
    grip.title = '拖动或用方向键调整相邻镜头，保持总时长'
    grip.dataset.cut = String(i)
    tape.append(grip)

    let next = duration
    const render = (value: number) => {
      next = Math.max(min, Math.min(max, round(value)))
      const boundary = pct(start + next)
      grip.style.left = boundary
      grip.setAttribute('aria-valuenow', String(next))
      grip.setAttribute('aria-valuetext', time(next) + ' / ' + time(pair - next))
      clip.style.width = pct(next)
      clips[i + 1].style.left = boundary
      clips[i + 1].style.width = pct(pair - next)
    }
    render(duration)
    function commit() {
      if (next === duration) return
      rows[i][2] = String(next)
      rows[i + 1][2] = String(round(pair - next))
      change()
      root.querySelector<HTMLElement>('[data-cut="' + i + '"]')?.focus({ preventScroll: true })
    }
    let origin = 0
    grip.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return
      origin = e.clientX
      grip.setPointerCapture(e.pointerId)
      grip.classList.add('dragging')
    }
    grip.onpointermove = (e) => {
      if (grip.hasPointerCapture(e.pointerId))
        render(duration + ((e.clientX - origin) * total) / tape.clientWidth)
    }
    grip.onpointerup = (e) => {
      if (!grip.hasPointerCapture(e.pointerId)) return
      grip.classList.remove('dragging')
      commit()
    }
    grip.onlostpointercapture = () => {
      grip.classList.remove('dragging')
      render(duration)
    }
    grip.onkeydown = (e) => {
      if (grip.classList.contains('dragging')) return
      const step = e.shiftKey ? 1 : 0.1
      const positions: Record<string, number> = {
        ArrowRight: duration + step,
        ArrowLeft: duration - step,
        ArrowUp: duration + step,
        ArrowDown: duration - step,
        Home: min,
        End: max,
      }
      if (!(e.key in positions)) return
      e.preventDefault()
      render(positions[e.key])
      commit()
    }
  })
}

function fitLength({ app, rows, change, signal, status }: StudioContext, total: number) {
  const dialog = el('dialog', '', 'cf-fit')
  const form = el('form')
  const label = el('label', '目标时长（秒）')
  const input = el('input')
  input.type = 'number'
  input.required = true
  input.min = '5'
  input.max = '600'
  input.step = '.01'
  input.value = String(total)
  label.append(input)
  const actions = el('nav')
  const cancel = button('取消', () => dialog.close())
  cancel.type = 'button'
  actions.append(cancel, el('button', '按比例调整'))
  form.append(
    el('h2', '调整总时长'),
    el('p', '将 ' + rows.length + ' 个镜头按比例缩放至 5–600 秒。'),
    label,
    actions,
  )
  form.onsubmit = (e) => {
    e.preventDefault()
    const target = Math.round(+input.value * 100)
    dialog.close()
    if (target === Math.round(total * 100)) return
    // Round cumulative cuts instead of each clip, keeping at least 0.01s per clip.
    let elapsed = 0,
      prev = 0
    rows.forEach((row, i) => {
      elapsed += seconds(row)
      const cut = Math.min(
        target - (rows.length - i - 1),
        Math.max(prev + 1, Math.round((elapsed * target) / total)),
      )
      row[2] = String((cut - prev) / 100)
      prev = cut
    })
    change()
    app.querySelector<HTMLElement>('.cf-length')?.focus()
    status('已调整至 ' + time(target / 100))
  }
  dialog.append(form)
  const remove = () => dialog.remove()
  dialog.onclose = () => {
    signal.removeEventListener('abort', remove)
    remove()
  }
  signal.addEventListener('abort', remove, { once: true })
  app.append(dialog)
  dialog.showModal()
  input.select()
}

export function filmStudio(ctx: StudioContext) {
  const { app, root, rows, values, controls, select, signal } = ctx
  const total = round(rows.reduce((sum, row) => sum + seconds(row), 0))
  const [w, h] = values[1].split(':').map(Number)
  const stage = root.querySelector<HTMLElement>('.stage')!
  stage.style.setProperty('--ratio', String(w / h))
  stage.dataset.aspect = values[1]
  app.querySelector('.kicker')!.textContent = 'OmniBoard'
  app.querySelectorAll('#list > button').forEach((item, i) => {
    if (!item.querySelector('.thumb')) {
      const thumb = motionArt(i, true)
      thumb.classList.add('thumb')
      thumb.setAttribute('aria-hidden', 'true')
      item.prepend(thumb)
    }
    item.classList.toggle('cf-issue', !!issue(rows[i]))
  })
  const safe = controls.querySelector('button')!
  if (root.dataset.guides === 'off') safe.click()
  safe.addEventListener(
    'click',
    () => (root.dataset.guides = root.classList.contains('guides') ? 'on' : 'off'),
  )
  const scrub = root.querySelector<HTMLInputElement>('.transport input')!
  const ease = controls.querySelector('select')!
  ease.title = '缓动只影响本地示意动画'
  ease.addEventListener('change', () => scrub.dispatchEvent(new Event('input')))
  function edit(i: number) {
    if (app.classList.contains('focus')) app.querySelector<HTMLButtonElement>('#focus')!.click()
    select(i)
    const field =
      app.querySelector<HTMLElement>('#rows [aria-invalid=true]') ??
      app.querySelector<HTMLElement>('#rows textarea')
    field?.focus()
  }
  const locate = button(
    '编辑此镜',
    () => {
      const i = Array.from(root.querySelectorAll('.track button')).findIndex(
        (b) => b.getAttribute('aria-pressed') === 'true',
      )
      if (i < 0) return
      edit(i)
    },
    'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3',
  )
  locate.title = '编辑播放头所在的镜头'
  locate.className = 'cf-locate'
  root.querySelector('.transport')!.append(locate)
  scrub.onkeydown = (e) => {
    if (e.key === 'Enter') locate.click()
  }
  const timebar = root.querySelector('.timebar')!
  const fit = button(
    '调整总时长',
    () => fitLength(ctx, total),
    'M3 5v14M21 5v14M6 12h12M9 9l-3 3 3 3M15 9l3 3-3 3',
  )
  fit.className = 'cf-length'
  fit.disabled = rows.some((row) => !validDuration(row[2]))
  timebar.replaceChildren(
    el('b', '镜头轨'),
    el('small', rows.length > 1 ? '拖动剪辑点可分配相邻镜头时长' : ''),
    fit,
  )
  durationTools(ctx)
  editCuts(ctx, total)
  const missing = rows.findIndex((row) => issue(row))
  const details = app.querySelector('.result summary')!
  details.textContent = '成片脚本'
  const size = app.querySelector('pre')!.textContent!.trim().length
  const check = el('div', '', 'cf-check')
  if (missing !== -1) {
    const jump = button('镜头 ' + pad(missing + 1) + ' · ' + issue(rows[missing]), () => edit(missing))
    check.append(jump)
  } else if (total < 5 || total > 600 || size > 8000) {
    check.textContent =
      size > 8000 ? '代码视频脚本超出 ' + (size - 8000) + ' 字，请分段' : '代码视频片长须为 5–600 秒'
  } else {
    check.classList.add('pass')
    check.append(icon('M4 12l5 5L20 6'), '脚本检查通过 · ' + size + ' 字')
  }
  details.append(check)
  signal.addEventListener('abort', () => check.remove())
}
