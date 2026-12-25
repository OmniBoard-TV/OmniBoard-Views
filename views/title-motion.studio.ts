import type { StudioContext, Row } from '../src/types'
import { button, el, icon, pad, svgButtons } from '../src/studio.ts'
import { round, time } from '../src/tools.ts'
export const rhythms = {
  舒展: [0.45, 0.2],
  利落: [0.18, 0.12],
  慢启: [0.6, 0.25],
} as const
export const faces = {
  宋体: 'Georgia, "Songti SC", SimSun, serif',
  黑体: '"Microsoft YaHei", "PingFang SC", sans-serif',
  楷体: 'KaiTi, STKaiti, "Kaiti SC", serif',
} as const
type Style = {
  spacing: number
  size: number
  face: keyof typeof faces
  align: 'left' | 'center' | 'right'
  rhythm: keyof typeof rhythms
  ornament: boolean
}

// The fourth draft field used to contain just a numeric tracking value.
export function typography(raw: string): Style {
  let s: Partial<Style> = {}
  try {
    if (raw.startsWith('{')) s = JSON.parse(raw)
    else if (raw.trim()) s.spacing = +raw
  } catch {
    // Unreadable style data should not prevent editing the titles.
  }
  const limit = (n: number | undefined, fallback: number, min: number, max: number) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
  return {
    spacing: limit(s.spacing, 12, 0, 40),
    size: limit(s.size, 74, 28, 110),
    face: typeof s.face === 'string' && Object.hasOwn(faces, s.face) ? s.face : '宋体',
    rhythm: typeof s.rhythm === 'string' && Object.hasOwn(rhythms, s.rhythm) ? s.rhythm : '舒展',
    align: s.align === 'left' || s.align === 'right' ? s.align : 'center',
    ornament: s.ornament !== false,
  }
}

export function timeline(rows: Row[], style: Style) {
  const [enter, exit] = rhythms[style.rhythm]
  let total = 0
  const clips = rows.map(([text, mode, raw], i) => {
    const duration = raw.trim() ? +raw : 3
    const invalid = !(duration >= 0.1 && duration <= 600)
    const weight = invalid ? 3 : round(duration)
    const start = total
    total = round(total + weight)
    const incoming = round(enter * weight)
    const outgoing = round(exit * weight)
    return {
      text,
      mode: mode || '逐字',
      label: pad(i + 1),
      weight,
      start,
      end: total,
      incoming,
      outgoing,
      hold: round(weight - incoming - outgoing),
      error: !text.trim() ? '请填写标题文字' : invalid ? '时长应为 0.1 至 600 秒' : '',
    }
  })
  return { clips, total }
}

// Draw the title plate in the same 960 × 400 coordinate space as the typography.
function landscape() {
  const art = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  art.setAttribute('viewBox', '0 0 960 400')
  art.setAttribute('aria-hidden', 'true')
  function path(d: string, alpha: number, width = 1) {
    const p = document.createElementNS(art.namespaceURI, 'path')
    p.setAttribute('d', d)
    p.setAttribute('opacity', String(alpha))
    p.setAttribute('stroke-width', String(width))
    art.append(p)
    return p
  }
  for (let i = 0; i < 32; i++) {
    const t = i / 31
    path(
      'M-5 ' +
        (258 + 117 * t) +
        ' C190 ' +
        (246 + 212 * t) +
        ' 301 ' +
        (423 - 54 * t) +
        ' 521 ' +
        (356 + 54 * t) +
        ' S849 ' +
        (222 + 129 * t) +
        ' 970 ' +
        (254 + 88 * t),
      0.26 - t * 0.21,
      0.8,
    )
    path(
      'M-5 ' +
        (301 + 101 * t) +
        ' C200 ' +
        (365 - 72 * t) +
        ' 238 ' +
        (292 + 165 * t) +
        ' 467 ' +
        (359 + 81 * t) +
        ' S745 ' +
        (340 - 100 * t) +
        ' 970 ' +
        (280 + 132 * t),
      0.22 - t * 0.18,
      0.7,
    )
  }
  for (let i = 0; i < 125; i++) {
    const x = 480 + 478 * Math.sin(i * 145.64),
      y = 200 + 199 * Math.cos(i * 17.94)
    path('M' + x + ' ' + y + 'h.3', 0.2 + 0.3 * (i % 3), i % 4 === 0 ? 1.9 : 0.8)
  }
  const rays = path('M-108 0H108M-26 -4A26 26 0 0 1 26 -4M-10 -4A11 11 0 1 1 10 -4M-59 5H59M-21 10H21', 0.88)
  let lines = ''
  for (let i = 0; i <= 24; i++) {
    const a = (i * Math.PI) / 24,
      r = i % 4 ? 36 : 44
    lines += 'M' + 29 * Math.cos(a) + ' ' + -29 * Math.sin(a) + 'L' + r * Math.cos(a) + ' ' + -r * Math.sin(a)
  }
  const sun = path(lines, 0.84)
  return {
    art,
    align(style: Style) {
      const x = { left: 185, center: 480, right: 775 }[style.align]
      for (const p of [sun, rays]) p.setAttribute('transform', 'translate(' + x + ' 107)')
    },
  }
}

function inspector(ctx: StudioContext, style: Style, refresh: () => void) {
  const fields = ctx.app.querySelector<HTMLElement>('.fields')!
  const inputs = fields.querySelectorAll('input')
  const spacing = inputs[3]
  const group = el('div', '', 'tm-style')
  const swatches = el('div', '', 'swatches')
  function commit(target: string) {
    ctx.values[3] = JSON.stringify(style)
    ctx.change()
    ctx.app.querySelector<HTMLElement>('[data-tm="' + target + '"]')?.focus({ preventScroll: true })
  }
  for (const [name, fg, back] of [
    ['暮金', '#f5d9a2', '#15212a'],
    ['墨拓', '#252320', '#eee8d7'],
    ['朱砂', '#fff2d9', '#962d20'],
    ['星野', '#e1e1ff', '#263059'],
  ]) {
    const option = button(name, () => {
      ctx.values[1] = fg
      ctx.values[2] = back
      ctx.change()
      ctx.app.querySelector<HTMLElement>('[data-tm="' + name + '"]')?.focus({ preventScroll: true })
    })
    option.dataset.tm = name
    option.style.background = back
    option.style.color = fg
    option.setAttribute('aria-pressed', String(fg === ctx.values[1] && back === ctx.values[2]))
    swatches.append(option)
  }
  const type = el('div', '', 'tm-type')
  function choices<K extends 'face' | 'rhythm'>(key: K, name: string, entries: Record<string, unknown>) {
    const select = el('select')
    select.setAttribute('aria-label', name)
    select.dataset.tm = key
    for (const choice of Object.keys(entries)) select.add(new Option(choice, choice))
    select.value = style[key]
    select.onchange = () => {
      style[key] = select.value as Style[K]
      commit(key)
    }
    return select
  }
  type.append(choices('face', '标题字体', faces))
  for (const [align, label, d] of [
    ['left', '左对齐', 'M3 5h18M3 10h11M3 15h18M3 20h8'],
    ['center', '居中', 'M3 5h18M6 10h12M3 15h18M8 20h8'],
    ['right', '右对齐', 'M3 5h18M10 10h11M3 15h18M13 20h8'],
  ] as const) {
    const b = button(
      '',
      () => {
        style.align = align
        commit(align)
      },
      d,
    )
    b.dataset.tm = align
    b.title = label
    b.setAttribute('aria-label', label)
    b.setAttribute('aria-pressed', String(style.align === align))
    type.append(b)
  }
  const pace = el('label', '进退场节奏', 'tm-pace')
  pace.append(choices('rhythm', '进退场节奏', rhythms))
  const ornament = button(
    '山纹',
    () => {
      style.ornament = !style.ornament
      commit('art')
    },
    'M2 18l7-12 5 8 3-5 5 9H2z',
  )
  ornament.dataset.tm = 'art'
  ornament.setAttribute('aria-pressed', String(style.ornament))
  ctx.controls.append(ornament)
  function range(key: 'spacing' | 'size', label: string, min: number, max: number, input = el('input')) {
    const wrap = el('div', '', 'tm-range')
    const out = el('output')
    input.type = 'range'
    input.min = String(min)
    input.max = String(max)
    input.value = String(style[key])
    input.setAttribute('aria-label', label + ' px')
    input.dataset.tm = key
    out.textContent = style[key] + ' px'
    input.oninput = () => {
      style[key] = +input.value
      out.textContent = input.value + ' px'
      refresh()
    }
    input.onchange = () => commit(key)
    wrap.append(el('span', label), input, out)
    return wrap
  }
  const slot = spacing.parentElement!
  slot.hidden = true
  group.append(type, range('size', '字号', 28, 110), range('spacing', '字距', 0, 40, spacing), pace)
  fields.prepend(group)
  fields.insertBefore(swatches, inputs[1].parentElement)
  ctx.signal.addEventListener('abort', () => {
    slot.append(spacing)
    group.remove()
    swatches.remove()
  })
}

export function titleStudio(ctx: StudioContext) {
  const { root, controls, rows, values, selected, signal } = ctx
  const style = typography(values[3])
  const { clips, total } = timeline(rows, style)
  const duration = ctx.app.querySelector<HTMLInputElement>('#rows .cells input')!
  duration.placeholder = '默认 3'
  duration.setAttribute('aria-invalid', String(Boolean(clips[selected].error && clips[selected].text.trim())))
  const stage = el('div', '', 'stage tm-stage')
  const title = el('div', '', 'tm-title')
  const sky = landscape()
  const guide = el('div', '', 'tm-guide')
  const safe = button(
    '安全线',
    () => {
      root.dataset.guides = String(root.dataset.guides !== 'true')
      syncGuide()
    },
    'M3 3h18v18H3zM8 8h8v8H8z',
  )
  function syncGuide() {
    guide.hidden = root.dataset.guides !== 'true'
    safe.setAttribute('aria-pressed', String(!guide.hidden))
  }
  syncGuide()
  controls.append(safe)
  stage.style.color = values[1]
  stage.style.backgroundColor = values[2]
  stage.classList.toggle('decorated', style.ornament)
  if (style.ornament) stage.append(sky.art)
  sky.align(style)
  stage.append(title, guide)
  const transport = el('div', '', 'tm-player')
  const play = el('button', '', 'primary')
  const rewind = button('', () => seek(0, true), 'M5 5v14M19 5L8 12l11 7z')
  rewind.title = '回到片头'
  rewind.setAttribute('aria-label', rewind.title)
  const clock = el('output')
  const timing = el('small', '', 'tm-timing')
  const phase = el('span', '', 'tm-phase')
  const notice = el('span', '', 'tm-notice')
  const strip = el('div', '', 'tm-strip')
  const scrub = el('input')
  scrub.type = 'range'
  scrub.min = '0'
  scrub.max = String(total)
  scrub.step = '0.01'
  scrub.setAttribute('aria-label', '预演进度')
  const needle = el('div', '', 'tm-needle')
  const blocks = clips.map((clip) => {
    const block = el('div', '', 'tm-clip')
    block.style.width = (clip.weight / total) * 100 + '%'
    block.style.setProperty('--in', (clip.incoming / clip.weight) * 100 + '%')
    block.style.setProperty('--out', (clip.outgoing / clip.weight) * 100 + '%')
    block.append(el('b', clip.label), el('span', clip.text || '待填写'), el('small', time(clip.weight)))
    strip.append(block)
    return block
  })
  strip.append(needle, scrub)
  transport.append(play, rewind, clock, phase, notice)
  root.append(stage, transport, strip)
  let active = -1,
    frame = 0,
    playing = false,
    ready = true,
    position = clips[selected].start
  let glyphs: HTMLElement[] = []
  let previous = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  function fit() {
    const unit = stage.clientWidth / 960
    if (!unit) return
    const available = stage.clientHeight * (style.ornament ? 0.34 : 0.81)
    title.style.fontFamily = faces[style.face]
    title.style.textAlign = style.align
    title.style.letterSpacing = style.spacing / style.size + 'em'
    title.style.paddingLeft = style.spacing / style.size + 'em'
    let high = style.size * unit,
      low = 0
    title.style.fontSize = high + 'px'
    if (title.offsetHeight > available || title.scrollWidth > title.clientWidth) {
      for (let i = 0; i < 10; i++) {
        const size = (high + low) / 2
        title.style.fontSize = size + 'px'
        if (title.offsetHeight > available || title.scrollWidth > title.clientWidth) high = size
        else low = size
      }
      title.style.fontSize = low + 'px'
      notice.textContent =
        low / unit < 12 ? '文字过多，建议拆成多个标题' : '已缩至 ' + Math.round(low / unit) + ' px'
    } else notice.textContent = ''
    if (clips[active].error) notice.textContent = clips[active].error
  }
  function draw(t: number) {
    position = t
    scrub.value = String(t)
    needle.style.left = (t / total) * 100 + '%'
    clock.textContent = t.toFixed(2) + ' / ' + total.toFixed(2) + ' s'
    const index = clips.findIndex((c) => t < c.end)
    const next = index < 0 ? clips.length - 1 : index
    const clip = clips[next]
    if (active !== next) {
      active = next
      timing.textContent =
        '入场 ' + time(clip.incoming) + '　停留 ' + time(clip.hold) + '　淡出 ' + time(clip.outgoing)
      blocks.forEach((block, i) => block.classList.toggle('on', i === next))
      const text = clip.text.trim() ? clip.text : '输入片头文字'
      previous = 0
      glyphs = []
      if (clip.mode === '逐字') {
        const segments = new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(text)
        glyphs = Array.from(segments, ({ segment }) => {
          const span = el('span', segment)
          span.style.opacity = '0'
          return span
        })
        title.replaceChildren(...glyphs)
      } else title.textContent = text
      fit()
    }
    const local = t - clip.start
    const enter = Math.min(1, local / clip.incoming)
    const exit = Math.max(0, 1 - (clip.end - t) / clip.outgoing)
    const phaseName = enter < 1 ? clip.mode : exit > 0 ? '淡出' : '停留'
    phase.textContent =
      clip.label +
      '　' +
      phaseName +
      ' ' +
      time(enter < 1 ? clip.incoming : exit > 0 ? clip.outgoing : clip.hold)
    const slide = clip.mode === '滑入' && !reduced
    title.style.transform = 'translateX(' + (slide ? -10 * (1 - enter) ** 3 : 0) + '%)'
    title.style.opacity = String((1 - exit) * (glyphs.length ? 1 : 1 - (1 - enter) ** 3))
    if (previous === enter) return
    // Only touch characters crossed by the reveal or its trailing fade.
    const first = Math.max(0, Math.floor(((Math.min(previous, enter) - 0.24) * glyphs.length) / 0.76))
    const last = Math.min(glyphs.length, Math.ceil((Math.max(previous, enter) * glyphs.length) / 0.76))
    previous = enter
    for (let i = first; i < last; i++) {
      const u = Math.min(1, Math.max(0, (enter - (i * 0.76) / glyphs.length) / 0.24))
      glyphs[i].style.opacity = String(u)
    }
  }
  function stop() {
    cancelAnimationFrame(frame)
    playing = false
    play.replaceChildren(icon(svgButtons.play), '播放字效')
  }
  function sync(target: HTMLElement) {
    if (selected === active) return
    root.dataset.cue = String(position)
    ctx.select(active)
    root
      .querySelector<HTMLElement>(target === scrub ? '.tm-strip input' : '.tm-player .primary')
      ?.focus({ preventScroll: true })
  }
  function seek(t: number, commit = false) {
    ready = false
    stop()
    draw(t)
    if (commit) sync(scrub)
  }
  scrub.oninput = () => seek(+scrub.value)
  scrub.onchange = () => sync(scrub)
  play.onclick = () => {
    if (playing) {
      stop()
      sync(play)
      return
    }
    playing = true
    play.replaceChildren(icon(svgButtons.pause), '停止预演')
    const from = ready ? clips[selected].start : position >= total ? 0 : position
    ready = false
    const origin = performance.now()
    function tick() {
      const t = Math.min(total, from + (performance.now() - origin) / 1000)
      draw(t)
      if (t >= total) {
        stop()
        sync(play)
      } else frame = requestAnimationFrame(tick)
    }
    tick()
  }
  const cue = root.dataset.cue
  delete root.dataset.cue
  const clip = clips[selected]
  ready = cue === undefined
  stop()
  draw(ready ? clip.start + clip.incoming + clip.hold / 2 : Number(cue))
  controls.prepend(timing)
  inspector(ctx, style, fit)
  const resize = new ResizeObserver(fit)
  resize.observe(stage)
  signal.addEventListener('abort', () => {
    resize.disconnect()
    cancelAnimationFrame(frame)
  })
  stage.title = '点击编辑当前标题'
  stage.onclick = () => {
    stop()
    if (ctx.app.classList.contains('focus')) ctx.app.querySelector<HTMLElement>('#focus')?.click()
    ctx.select(active)
    ctx.app.querySelector<HTMLTextAreaElement>('#rows textarea')?.focus()
  }
}
