import { button, el, icon, pad } from '../src/studio.ts'
import type { StudioContext } from '../src/types'
import type { Analysis, Span } from './retake.ts'

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
type Part = 'start' | 'move' | 'end'

function suggest({ duration, merged, cuts }: Analysis, i: number): Span {
  const { start, end } = cuts[i]
  if (Number.isFinite(start) && Number.isFinite(end) && start !== end) {
    const a = clamp(Math.min(start, end), 0, duration)
    const b = clamp(Math.max(start, end), 0, duration)
    if (a < b) return { start: a, end: b }
  }
  let anchor = merged.at(-1)?.end ?? 0
  if (Number.isFinite(start)) anchor = start
  else if (Number.isFinite(end)) anchor = end - 2000
  else if (anchor >= duration) {
    anchor = 0
    for (const group of merged) {
      if (group.start > anchor) return { start: anchor, end: Math.min(group.start, anchor + 2000) }
      anchor = group.end
    }
  }
  const a = anchor >= duration ? Math.max(0, duration - 2000) : Math.max(0, anchor)
  return { start: a, end: Math.min(duration, a + 2000) }
}

export function retakeStudio(ctx: StudioContext, model: Analysis) {
  const { root, app, controls, selected, rows, change, select, signal } = ctx
  const { cuts, merged, duration, gross, net, stamp, length } = model
  const row = rows[selected],
    current = cuts[selected]
  const short = (ms: number) => stamp(ms).replace(/^00:/, '')
  const range = (span: Span) => short(span.start) + ' → ' + short(span.end)
  function commit(span: Span, focus?: string) {
    row[0] = String(span.start / 1000)
    row[1] = String(span.end / 1000)
    change()
    if (focus) app.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true })
  }
  function shift(span: Span, by: number, part: Part, min = 0, max = duration) {
    const { start, end } = span
    if (part === 'start') return { start: clamp(start + by, min, end - 1), end }
    if (part === 'end') return { start, end: clamp(end + by, start + 1, max) }
    const delta = clamp(by, min - start, max - end)
    return { start: start + delta, end: end + delta }
  }
  controls.replaceChildren()
  for (const by of [-100, 100]) {
    const nudge = button(by < 0 ? '前移 0.1 秒' : '后移 0.1 秒', () =>
      commit(shift(current, by, 'move'), '[data-nudge="' + by + '"]'),
    )
    nudge.disabled = !!current.error || (by < 0 ? !current.start : current.end === duration)
    nudge.dataset.nudge = String(by)
    controls.append(nudge)
  }
  const { start, end } = current
  const inputs = app.querySelectorAll<HTMLInputElement>('.record input')
  for (const [i, input] of inputs.entries()) {
    input.title = '支持秒数或 时:分:秒.毫秒'
    const value = i === 0 ? start : end
    const outOfBounds = !Number.isFinite(value) || value < 0 || value > duration || (i === 1 && end <= start)
    input.setAttribute('aria-invalid', String(duration > 0 && !!input.value.trim() && outOfBounds))
  }
  app.querySelectorAll('.fields input')[1].setAttribute('aria-invalid', String(!(duration > 0)))
  for (const [i, label] of app.querySelectorAll('#list .item-label small').entries()) {
    const c = cuts[i]
    label.textContent = c.error || c.start / 1000 + ' – ' + c.end / 1000 + ' s'
    label.classList.toggle('rt-error', !!c.error)
  }
  const frame = el('div', '', 'retake-frame')
  const art = ctx.reference(selected)
  if (art) frame.append(art)
  frame.append(el('span', '区间 ' + pad(selected + 1) + '　/　' + (art ? '参考画面' : '待选参考图')))
  const note = el('div', '', 'rt-note')
  note.append(el('strong', row[2].trim() || '标记重拍位置'), el('p', row[3].trim() || '填写问题和重拍指令'))
  frame.append(note)
  const editor = el('div', '', 'rt-editor')
  root.replaceChildren(frame, editor)
  const nav = el('div', '', 'rt-nav')
  editor.append(nav)
  if (current.error) {
    nav.append(el('b', current.error, 'rt-error'))
    if (duration > 0) {
      const next = suggest(model, selected)
      nav.append(
        button(
          (!row[0] && !row[1] ? '标记 ' : '修正为 ') + next.start / 1000 + ' – ' + next.end / 1000 + ' s',
          () => commit(next),
        ),
      )
    } else {
      nav.append(
        button('设为 60 秒', () => {
          ctx.values[1] = '60'
          change()
        }),
      )
    }
    editor.append(el('small', '可输入秒数或时间码，例如 1.250 或 00:00:01.250。'))
  } else {
    const time = el('output'),
      size = el('b')
    const full = root.dataset.scale === 'full'
    const zoom = button(
      full ? '放大本段' : '查看全片',
      () => {
        root.dataset.scale = full ? 'local' : 'full'
        select(selected)
        root.querySelector<HTMLElement>('.rt-zoom')?.focus({ preventScroll: true })
      },
      full
        ? 'M15 15l6 6M18 10a8 8 0 1 0-16 0 8 8 0 1 0 16 0M6 10h8M10 6v8'
        : 'M15 15l6 6M18 10a8 8 0 1 0-16 0 8 8 0 1 0 16 0M6 10h8',
    )
    zoom.className = 'rt-zoom'
    nav.append(time, size, zoom)
    const width = full ? duration : Math.min(duration, (current.end - current.start) * 3)
    const origin = clamp(current.start - (current.end - current.start), 0, duration - width)
    const area = el('div', '', 'rt-area')
    const ticks = el('div', '', 'rt-ticks')
    for (let i = 0; i <= 4; i++) {
      const t = origin + Math.round((width * i) / 4)
      ticks.append(el('small', t / 1000 + 's'))
    }
    const rail = el('div', '', 'rt-rail')
    const block = el('div', '', 'rt-block')
    const marks = el('div', '', 'rt-marks')
    const foot = el('div', '', 'rt-foot')
    const feedback = el('div', '', 'rt-feedback')
    foot.append(el('small', '拖动色块平移，两端调整入出点'), feedback)
    area.append(ticks, rail)
    rail.append(block)
    block.append(marks)
    editor.append(area, foot)
    const others = cuts.filter((c) => c.i !== selected && !c.error)
    function paint(span: Span) {
      const { start, end } = span
      const sizeMs = end - start
      time.textContent = range(span)
      size.textContent = length(sizeMs)
      block.style.left = (100 * (start - origin)) / width + '%'
      block.style.width = (100 * sizeMs) / width + '%'
      marks.replaceChildren()
      feedback.replaceChildren()
      for (const other of others) {
        const a = Math.max(other.start, start),
          b = Math.min(other.end, end)
        if (a >= b) continue
        const shade = el('i')
        shade.style.left = (100 * (a - start)) / sizeMs + '%'
        shade.style.width = (100 * (b - a)) / sizeMs + '%'
        marks.append(shade)
        const jump = button(
          '与 ' + pad(other.i + 1) + ' 重叠 ' + length(b - a),
          () => select(other.i),
          'M3 5h12v10H3zM9 15v4h12V9h-6',
        )
        jump.title = '定位 ' + range({ start: a, end: b }) + ' · ' + rows[other.i][2]
        feedback.append(jump)
      }
      if (!feedback.childElementCount) feedback.append(el('small', '没有重叠'))
    }
    paint(current)
    for (const [part, title, path] of [
      ['start', '调整入点', 'M10 5v14m4-14v14'],
      ['move', '平移区间', 'M3 12h18M8 7l-5 5 5 5M16 7l5 5-5 5'],
      ['end', '调整出点', 'M10 5v14m4-14v14'],
    ] as const) {
      const hit = el('button')
      hit.dataset.part = part
      hit.setAttribute('aria-label', title)
      hit.title = title + ' · ← → 微调 10 毫秒，Alt 1 毫秒，Shift 100 毫秒'
      hit.append(icon(path))
      block.append(hit)
      hit.onkeydown = (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
        e.preventDefault()
        const by = (e.key === 'ArrowLeft' ? -1 : 1) * (e.altKey ? 1 : e.shiftKey ? 100 : 10)
        commit(shift(current, by, part), '[data-part="' + part + '"]')
      }
      hit.onpointerdown = (e) => {
        if (e.button !== 0 || !e.isPrimary) return
        const id = e.pointerId
        const startX = e.clientX,
          pixels = rail.getBoundingClientRect().width
        hit.setPointerCapture(id)
        const drag = new AbortController()
        const cancel = () => {
          drag.abort()
          if (hit.hasPointerCapture(id)) hit.releasePointerCapture(id)
          paint(current)
        }
        const draft = (x: number) => {
          const by = Math.round(((x - startX) * width) / pixels)
          return shift(current, by, part, origin, origin + width)
        }
        const opts = { signal: drag.signal }
        signal.addEventListener('abort', () => drag.abort(), { once: true, ...opts })
        document.addEventListener(
          'keydown',
          (event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              cancel()
            }
          },
          { ...opts, capture: true },
        )
        hit.addEventListener('lostpointercapture', cancel, opts)
        hit.addEventListener(
          'pointermove',
          (event) => {
            if (event.pointerId === id) paint(draft(event.clientX))
          },
          opts,
        )
        hit.addEventListener(
          'pointerup',
          (event) => {
            if (event.pointerId !== id) return
            const next = draft(event.clientX)
            drag.abort()
            if (next.start !== current.start || next.end !== current.end) commit(next)
            else paint(current)
          },
          opts,
        )
      }
    }
  }

  const overview = el('div', '', 'ranges')
  const heading = el('div', '', 'rt-heading')
  heading.append(
    el('b', '替换区间'),
    el('small', '累计 ' + length(gross) + '　扣除重复 ' + length(gross - net)),
  )
  const next = model.invalid.find((c) => c.i > selected) || model.invalid.find((c) => c.i !== selected)
  if (next) {
    heading.append(button('待修正 ' + pad(next.i + 1), () => select(next.i)))
  }
  overview.append(heading)
  for (const group of merged) {
    const active = group.sources.some((c) => c.i === selected)
    const lane = el('div', '', 'lane')
    const ids = el('div', '', 'rt-ids')
    for (const source of group.sources) {
      const jump = button(pad(source.i + 1), () => select(source.i))
      jump.title = rows[source.i][2] + ' · ' + range(source)
      jump.setAttribute('aria-label', '定位区间 ' + pad(source.i + 1))
      jump.setAttribute('aria-pressed', String(source.i === selected))
      ids.append(jump)
    }
    const strip = el('div', '', 'strip')
    const segment = el('div')
    segment.style.marginLeft = (group.start / duration) * 100 + '%'
    segment.style.width = ((group.end - group.start) / duration) * 100 + '%'
    strip.append(segment)
    lane.classList.toggle('rt-current', active)
    lane.append(ids, el('output', range(group)), strip, el('b', length(group.end - group.start)))
    overview.append(lane)
  }
  if (merged.length || model.invalid.length > 1) root.append(overview)
}
