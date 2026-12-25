import type { Row, StudioContext } from '../src/types'
import { button, el, pad } from '../src/studio.ts'

export const fps = 24
const limit = 1_000_000 * fps
const frames = (s: string) =>
  /^\d+(?:\.\d*)?$|^\.\d+$/.test(s.trim()) && +s <= limit / fps ? Math.round(+s * fps) : -1
const seconds = (n: number) => String(Number((n / fps).toFixed(3)))
export const duration = (n: number) => seconds(n) + 's'
export const tc = (n: number) =>
  [Math.floor(n / (fps * 60)), Math.floor(n / fps) % 60, n % fps].map(pad).join(':')

export function cutSheet(rows: Row[], target: string) {
  let total = 0
  const budget = Math.max(0, frames(target))
  const clips = rows.map(([name, from, to]) => {
    const a = frames(from),
      b = frames(to)
    const length = a >= 0 && b > a ? b - a : 0
    const error =
      a < 0 || b < 0
        ? '请填写入点和出点秒数'
        : !length
          ? '出点须晚于入点至少一帧'
          : !name.trim()
            ? '请填写素材名'
            : ''
    const start = total
    total += length
    return { a, b, length, start, error, name: name.trim(), repeat: -1 }
  })
  clips.forEach((c, i) => {
    if (c.name && c.length)
      c.repeat = clips.findIndex(
        (other, j) => j < i && other.length && other.name === c.name && c.a < other.b && c.b > other.a,
      )
  })
  return { clips, total, budget, excess: total - budget }
}

type Clip = ReturnType<typeof cutSheet>['clips'][number]
function trim(ctx: StudioContext, clip: Clip) {
  const { controls, rows, selected, change } = ctx
  const row = rows[selected]
  const { a, b, length } = clip
  const span = Math.max(fps, Math.ceil(length / (fps * 4)) * fps * 2)
  const low = Math.max(0, Math.floor(a / span) * span - span),
    high = Math.min(limit, Math.ceil(b / span) * span + span)
  const rail = el('div', '', 'cut-rail')
  const region = el('div', '', 'cut-region')
  const info = el('span')
  region.append(info)
  rail.append(region)
  const values = [a, b]
  const labels: HTMLElement[] = []
  const handles: HTMLElement[] = []
  function draw() {
    const [left, right] = values
    region.style.left = ((left - low) / (high - low)) * 100 + '%'
    region.style.right = ((high - right) / (high - low)) * 100 + '%'
    info.textContent = duration(right - left)
    values.forEach((n, i) => {
      labels[i].textContent = tc(n)
      handles[i].setAttribute('aria-valuenow', String(n))
      handles[i].setAttribute('aria-valuetext', tc(n))
    })
  }
  for (const i of [0, 1]) {
    const title = i ? '出点' : '入点'
    const group = el('div', '', 'cut-edge')
    const read = el('span')
    const code = el('b')
    labels.push(code)
    read.append(el('small', title), code)
    const min = i ? a + 1 : 0,
      max = i ? limit : b - 1
    const start = values[i]
    const commit = (n: number, key: string) => {
      if (n === start) return
      row[i + 1] = seconds(n)
      change()
      const control = controls.querySelector<HTMLElement>('[data-trim="' + key + '"]')
      const fallback = controls.querySelector<HTMLElement>('[data-trim="edge' + i + '"]')
      ;(control?.matches(':disabled') ? fallback : control)?.focus({ preventScroll: true })
    }
    for (const delta of [-1, 1]) {
      const key = 'step' + i + '-' + delta
      const step = button(delta > 0 ? '+' : '−', () => commit(start + delta, key))
      step.dataset.trim = key
      step.title = title + (delta > 0 ? ' +1 帧' : ' −1 帧')
      step.setAttribute('aria-label', step.title)
      step.disabled = start + delta < min || start + delta > max
      group.append(step)
      if (delta < 0) group.append(read)
    }
    if (i) controls.append(rail)
    controls.append(group)
    const grip = el('span', '', 'cut-grip')
    const key = 'edge' + i
    grip.dataset.trim = key
    grip.tabIndex = 0
    grip.title = '拖动' + title + '，方向键逐帧，Shift 加方向键调整一秒'
    grip.setAttribute('role', 'slider')
    grip.setAttribute('aria-label', '修剪' + title)
    grip.setAttribute('aria-valuemin', String(min))
    grip.setAttribute('aria-valuemax', String(max))
    handles.push(grip)
    region.append(grip)
    let anchor: number | undefined
    const clamp = (value: number) => Math.min(max, Math.max(min, value))
    grip.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary) return
      anchor = e.clientX
      grip.setPointerCapture(e.pointerId)
    }
    grip.onpointermove = (e) => {
      if (anchor === undefined || !grip.hasPointerCapture(e.pointerId)) return
      const delta = Math.round(((e.clientX - anchor) / rail.getBoundingClientRect().width) * (high - low))
      values[i] = clamp(Math.min(high, Math.max(low, start + delta)))
      draw()
    }
    grip.onpointerup = (e) => {
      if (!grip.hasPointerCapture(e.pointerId)) return
      anchor = undefined
      commit(values[i], key)
    }
    grip.onlostpointercapture = () => {
      anchor = undefined
      values[i] = start
      draw()
    }
    grip.onkeydown = (e) => {
      if (e.key === 'Escape' && anchor !== undefined) {
        anchor = undefined
        values[i] = start
        draw()
      }
      if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
      e.preventDefault()
      commit(
        clamp(start + (e.shiftKey ? fps : 1) * (['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1)),
        key,
      )
    }
  }
  draw()
}

export function trailerStudio(ctx: StudioContext) {
  const { app, root, controls, rows, selected, values, select, change, signal } = ctx
  const { clips, total, excess, budget } = cutSheet(rows, values[1])
  const clip = clips[selected],
    row = rows[selected]
  const stage = root.querySelector<HTMLElement>('.stage')!
  const bar = root.querySelector<HTMLElement>('.timebar')!
  const tape = root.querySelector<HTMLElement>('.tape')!
  const scrub = root.querySelector<HTMLInputElement>('.transport input')!
  const play = root.querySelector<HTMLButtonElement>('.transport button')!
  const editor = app.querySelectorAll<HTMLInputElement>('.record input,.record textarea')
  const target = app.querySelectorAll<HTMLInputElement>('.fields input')[1]
  const focusField = (field: HTMLElement) => {
    if (app.classList.contains('focus')) app.querySelector<HTMLButtonElement>('#focus')!.click()
    field.focus()
    field.scrollIntoView({ block: 'nearest' })
  }
  app.querySelector('#stage-name')!.textContent = '修剪 ' + pad(selected + 1)
  app.querySelectorAll<HTMLElement>('#list button').forEach((item, i) => {
    const c = clips[i]
    item.querySelector('small:not(.length)')!.textContent =
      c.error ||
      (c.repeat >= 0 ? '与 ' + pad(c.repeat + 1) + ' 取段重复' : duration(c.a) + ' → ' + duration(c.b))
    item.toggleAttribute('data-warning', !!c.error || c.repeat >= 0)
  })
  controls.replaceChildren()
  if (clip.length) trim(ctx, clip)
  else {
    const reverse = clip.b >= 0 && clip.a > clip.b
    const start = Math.min(limit - 3 * fps, Math.max(0, clip.a))
    const end = clip.a < 0 && clip.b > 0 ? clip.b : start + fps * 3
    controls.append(
      el('small', clip.error),
      button(reverse ? '互换入出点' : '取 ' + duration(start) + ' → ' + duration(end), () => {
        row[1] = seconds(reverse ? clip.b : start)
        row[2] = seconds(reverse ? clip.a : end)
        change()
      }),
    )
  }
  editor[0].placeholder = '例如 城市探索 · 录屏 01'
  editor[3].placeholder = '这一段想让玩家看到什么？'
  editor[1].placeholder = '起始秒数'
  editor[2].placeholder = '结束秒数'
  for (const i of [1, 2]) editor[i].setAttribute('aria-invalid', String(!clip.length))
  target.setAttribute('aria-invalid', String(!budget))
  const pieces = Array.from(tape.querySelectorAll<HTMLButtonElement>('button'))
  let shown = selected
  const editShown = button('', () => select(shown))
  editShown.className = 'cut-jump'
  editShown.hidden = true
  stage.append(editShown)
  const note = el('span', '参考图预演 · ' + fps + ' fps', 'cut-caption')
  stage.append(note)
  const seek = (frame: number) => {
    scrub.value = String(Math.ceil((frame * 1000) / fps) / 1000)
    scrub.dispatchEvent(new Event('input'))
  }
  const solo = button('只看本段', () => {
    if (watching) {
      scrub.dispatchEvent(new Event('input'))
      return
    }
    seek(clip.start)
    play.click()
    watching = true
    updateSolo()
  })
  solo.disabled = !clip.length
  play.after(solo)
  let watching = false,
    raf = 0
  function updateSolo() {
    solo.setAttribute('aria-pressed', String(watching))
    solo.textContent = watching ? '停止本段' : '只看本段'
  }
  function watch() {
    cancelAnimationFrame(raf)
    const current = Math.floor(+scrub.value * fps + fps / 2000)
    if (watching && +scrub.value * fps >= clip.start + clip.length - fps / 1000) {
      seek(clip.start + clip.length - 1)
      return
    }
    const idx = pieces.findIndex((piece) => piece.getAttribute('aria-pressed') === 'true')
    if (idx !== shown) {
      shown = idx
      editShown.hidden = idx < 0 || idx === selected
      editShown.textContent = '修剪片段 ' + pad(idx + 1)
    }
    if (idx >= 0) {
      const c = clips[idx]
      const light = stage.querySelector('.light')!
      const text = c.length
        ? '素材 ' + tc(c.a + Math.min(c.length - 1, Math.max(0, current - c.start)))
        : '待设区间'
      if (light.textContent !== text) light.textContent = text
    }
    if (!play.disabled && play.textContent === '暂停预演') raf = requestAnimationFrame(watch)
  }
  const follow = () => {
    watching = false
    updateSolo()
    watch()
  }
  play.addEventListener('click', follow, { signal })
  scrub.addEventListener('input', follow, { signal })
  signal.addEventListener('abort', () => cancelAnimationFrame(raf))
  watch()
  const summary = el('span', '', 'cut-check')
  bar.replaceChildren(el('small', '成片时间轴 · ' + duration(total)), summary)
  const errorIndex = clips.findIndex((c) => c.error)
  const conflictIndex = clips.findIndex((c) => c.repeat >= 0)
  if (!clip.length)
    summary.append(button('编辑素材信息', () => focusField(row[0].trim() ? editor[1] : editor[0])))
  else if (!budget) summary.append(button('请设置有效目标片长', () => focusField(target)))
  else if (clip.error && clip.length) summary.append(button(clip.error, () => focusField(editor[0])))
  else if (errorIndex >= 0 && !clip.error)
    summary.append(button('检查片段 ' + pad(errorIndex + 1), () => select(errorIndex)))
  else if (excess > 0) {
    const mark = el('div', '', 'cut-limit')
    mark.style.left = (100 * budget) / total + '%'
    tape.append(mark)
    summary.append(el('span', '超出 ' + duration(excess)))
    if (clip.length > excess)
      summary.append(
        button('剪短本段至 ' + duration(clip.length - excess), () => {
          row[2] = seconds(clip.b - excess)
          change()
        }),
      )
    else summary.append(button('修改目标 ' + duration(budget), () => focusField(target)))
  } else if (clip.repeat >= 0) {
    const after = Math.max(
      ...clips.filter((c, i) => i !== selected && c.name === clip.name && c.length).map((c) => c.b),
    )
    summary.append(button('与 ' + pad(clip.repeat + 1) + ' 取段重复', () => select(clip.repeat)))
    if (after + clip.length <= limit)
      summary.append(
        button('改从 ' + duration(after) + ' 取段', () => {
          row[1] = seconds(after)
          row[2] = seconds(after + clip.length)
          change()
        }),
      )
  } else if (conflictIndex >= 0)
    summary.append(button('核对重复取段 ' + pad(conflictIndex + 1), () => select(conflictIndex)))
  else summary.append(el('small', excess ? '距目标还差 ' + duration(-excess) : '已达目标片长'))
  if (!clip.length || !row[0].trim()) {
    stage.querySelector('strong')!.textContent = row[0].trim() || '为片段命名'
    stage.querySelector('.plate span')!.textContent = clip.length
      ? '填写素材名后即可交付剪辑清单'
      : '设置素材入点和出点，开始预演'
  }
}
