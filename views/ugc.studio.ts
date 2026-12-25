import type { Row, StudioContext } from '../src/types.ts'
import { clock, round, time, timed } from '../src/tools.ts'
import { button, el, icon, pad, svgButtons } from '../src/studio.ts'

const isWord = (char: string) => !/[\p{P}\s]/u.test(char)
function valid(text: string, min: number) {
  return !text.trim() || (+text >= min && +text <= 1e6)
}

export function scriptTiming(rows: Row[], speed: string, target: string) {
  const rate = valid(speed, 1) ? +speed || 230 : 230
  let error = !valid(speed, 1)
    ? '请填写有效语速（至少 1 字/分钟）'
    : !valid(target, 0.01)
      ? '请填写有效的目标秒数'
      : ''
  let start = 0,
    count = 0
  const cues = rows.map(([speech, , hold], i) => {
    const words = Array.from(speech).filter(isWord).length
    count += words
    const duration = (words * 60) / rate
    const pause = valid(hold, 0) ? +hold : 0
    if (!valid(hold, 0)) error ||= '第 ' + (i + 1) + ' 段停顿需要填写非负秒数'
    if (!duration && !pause) error ||= '第 ' + (i + 1) + ' 段请填写台词，纯演示请设置停顿秒数'
    const cue = { start, duration, pause, end: start + (duration + pause) }
    start = cue.end
    return cue
  })
  const sequence = timed(
    rows,
    (_, i) => cues[i].duration + cues[i].pause,
    ([speech, action], i) =>
      [
        speech.trim(),
        action.trim() && '【' + action.trim() + '】',
        cues[i].pause ? '停顿 ' + time(cues[i].pause) : '',
      ]
        .filter(Boolean)
        .join('　'),
  )
  return { ...sequence, cues, count, rate, error: error || (!rows.length ? '请先添加段落' : '') }
}

function session() {
  return {
    mirror: false,
    size: window.innerWidth <= 760 ? 28 : 44,
    line: '46',
    delay: '3',
    row: undefined as Row | undefined,
    speech: '',
    words: 0,
    held: 0,
    resume: false,
    countdownEnd: 0,
  }
}

const sessions = new WeakMap<HTMLElement, ReturnType<typeof session>>()
const stamp = (s: number) =>
  clock(round(s), true)
    .slice(round(s) >= 3600 ? 0 : 3, -1)
    .replace(',', '.')

export function prompter(ctx: StudioContext) {
  const { root, app, controls, selected, rows, values, signal } = ctx
  const state = sessions.get(root) ?? session()
  sessions.set(root, state)
  const { cues, total, rate, error } = scriptTiming(rows, values[1], values[2])
  const row = rows[selected]
  const field = app.querySelector<HTMLTextAreaElement>('#rows textarea')!
  field.placeholder = '输入台词，粘贴多行可按换行拆段'
  const parts = row[0]
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (parts.length > 1) {
    const split = button('按换行拆成 ' + parts.length + ' 段', () => {
      if (rows.length + parts.length - 1 > 120) {
        ctx.status('最多 120 段，请分批处理。')
        return
      }
      const hold = row[2]
      row[0] = parts[0]
      row[2] = '0.4'
      rows.splice(
        selected + 1,
        0,
        ...parts.slice(1).map((line, i) => [line, '', i === parts.length - 2 ? hold : '0.4']),
      )
      ctx.change()
    })
    split.className = 'ugc-split'
    field.parentElement!.after(split)
    signal.addEventListener('abort', () => split.remove())
  }
  const current = cues[selected]
  // 以已读字数定位，调速、修改动作或跨段时保持阅读位置。
  const same = state.row === row && (state.speech === row[0] || (state.words * 60) / rate < current.duration)
  let t =
    current.start +
    (same ? Math.min(current.duration, (state.words * 60) / rate) + Math.min(current.pause, state.held) : 0)
  let playing = state.resume,
    waitUntil = state.countdownEnd,
    frame = 0,
    base = Math.max(waitUntil, performance.now()) - t * 1000
  state.resume = false
  state.countdownEnd = 0
  const stage = root.querySelector<HTMLElement>('.stage')!
  const play = root.querySelector<HTMLButtonElement>('.transport button')!
  const scrub = root.querySelector<HTMLInputElement>('.transport input')!
  const elapsed = root.querySelector<HTMLElement>('.transport output')!
  const needle = root.querySelector<HTMLElement>('.needle')!
  const track = Array.from(root.querySelectorAll<HTMLButtonElement>('.track button'))
  const scale = controls.querySelector('input')!
  const mirror = controls.querySelector('button')!
  function option(label: string, items: string[][], value: string, set: (value: string) => void) {
    const select = el('select')
    select.setAttribute('aria-label', label)
    for (const [id, text] of items) select.add(new Option(text, id))
    select.value = value
    select.onchange = () => set(select.value)
    controls.append(select)
  }
  mirror.prepend(icon('M12 3v18M8 6v12H2L8 6ZM16 6v12h6L16 6Z'))
  function flip() {
    root.classList.toggle('mirror', state.mirror)
    mirror.setAttribute('aria-pressed', String(state.mirror))
  }
  flip()
  mirror.onclick = () => {
    state.mirror = !state.mirror
    flip()
  }
  const size = el('small', '', 'ugc-size')
  controls.append(size)
  function font() {
    size.textContent = String(state.size)
    scale.value = String(state.size)
    stage.style.setProperty('--prompt-size', state.size + 'px')
  }
  font()
  scale.oninput = () => {
    state.size = +scale.value
    font()
    align()
  }
  option(
    '阅读焦点',
    [
      ['25', '焦点偏上'],
      ['46', '焦点居中'],
      ['62', '焦点偏下'],
    ],
    state.line,
    (v) => {
      state.line = v
      align()
    },
  )
  option(
    '开拍倒数',
    [
      ['0', '直接开始'],
      ['3', '倒数 3 秒'],
      ['5', '倒数 5 秒'],
    ],
    state.delay,
    (v) => (state.delay = v),
  )
  const header = el('div', '', 'ugc-head')
  const phase = el('b')
  const index = el('span')
  const title = el('span', values[0], 'ugc-title')
  const edit = button(
    '修改本段',
    () => {
      pause()
      if (app.classList.contains('focus')) app.querySelector<HTMLButtonElement>('#focus')!.click()
      const field = app.querySelector<HTMLTextAreaElement>('#rows textarea')!
      field.focus()
      const chars = Array.from(field.value)
      let offset = 0,
        read = 0
      while (offset < chars.length && read < Math.floor(state.words)) {
        if (isWord(chars[offset])) read++
        offset++
      }
      const caret = chars.slice(0, offset).join('').length
      field.setSelectionRange(caret, caret)
    },
    'M4 16 16 4l4 4L8 20H4zM14 6l4 4',
  )
  header.append(phase, index, title, edit)
  const windowBox = el('div', '', 'ugc-window')
  const stream = el('div', '', 'ugc-stream')
  const focus = el('div', '', 'ugc-focus')
  const before = el('div', '', 'ugc-context')
  const speech = el('strong', '', 'ugc-speech')
  const after = el('div', '', 'ugc-context')
  stream.append(before, speech, after)
  windowBox.append(focus, stream)
  const cuesBar = el('div', '', 'ugc-cues')
  const action = el('b'),
    hold = el('span'),
    next = el('span', '', 'ugc-next')
  cuesBar.append(icon('M3 5h12v14H3zM15 10l6-3v10l-6-3'), action, hold, next)
  const countIn = el('div', '', 'ugc-count')
  countIn.setAttribute('role', 'status')
  stage.replaceChildren(header, windowBox, cuesBar, countIn)
  const hint = root.querySelector<HTMLElement>('.timebar')!
  hint.replaceChildren(
    el('small', error || '空格 播放 / 暂停　　← → 切段　　↑ ↓ 调速　　M 镜像', 'ugc-hint'),
    el('small', '共 ' + rows.length + ' 段'),
  )
  hint.classList.toggle('ugc-error', !!error)
  const speed = el('div', '', 'ugc-speed')
  const changeRate = (step: number) => {
    values[1] = String(Math.min(1e6, Math.max(1, rate + step)))
    state.resume = playing
    state.countdownEnd = waitUntil
    ctx.change(active)
  }
  const slower = button('−', () => changeRate(-10)),
    faster = button('+', () => changeRate(10))
  slower.setAttribute('aria-label', '降低语速')
  faster.setAttribute('aria-label', '提高语速')
  speed.append(slower, el('span', rate + ' 字/分'), faster)
  root.querySelector('.transport')!.append(speed)
  root.querySelector('.readout')!.textContent = stamp(total)
  track.forEach((cell, i) => {
    cell.style.setProperty('--hold', (100 * cues[i].pause) / (cues[i].duration + cues[i].pause || 1) + '%')
    cell.onclick = () => seek(i)
  })
  let active = -1,
    glyphs: HTMLElement[] = [],
    marker: HTMLElement | undefined
  function align() {
    const center = marker
      ? marker.offsetTop + marker.offsetHeight / 2
      : speech.offsetTop + speech.offsetHeight / 2
    const y = windowBox.clientHeight * (+state.line / 100)
    focus.style.top = y + 'px'
    stream.style.transform = 'translateY(' + (y - center) + 'px)'
  }
  function display(i: number) {
    active = i
    const [line, move] = rows[i]
    index.textContent = pad(i + 1) + ' / ' + pad(rows.length)
    before.textContent = rows[i - 1]?.[0] || ''
    after.textContent = rows[i + 1]?.[0] || ''
    action.textContent = move.trim() || '自由演示'
    action.title = move
    next.textContent = rows[i + 1]?.[1] ? '接着　' + rows[i + 1][1] : i === rows.length - 1 ? '最后一段' : ''
    glyphs = []
    speech.replaceChildren(
      ...Array.from(line || (cues[i].pause ? '只演示，不口播' : '点击这里输入台词'), (char) => {
        if (!isWord(char)) return char
        const g = el('span', char)
        glyphs.push(g)
        return g
      }),
    )
    speech.classList.toggle('ugc-unspoken', !cues[i].duration)
    marker = undefined
    track.forEach((p, k) => p.setAttribute('aria-pressed', String(i === k)))
  }
  function draw(preferred?: number) {
    const i = preferred ?? (t >= total ? rows.length - 1 : cues.findIndex((c) => t < c.end))
    if (i !== active) display(i)
    const cue = cues[i],
      local = Math.max(0, t - cue.start)
    state.row = rows[i]
    state.speech = rows[i][0]
    state.words = (Math.min(cue.duration, local) * rate) / 60
    state.held = Math.max(0, local - cue.duration)
    const resting = local >= cue.duration && t < total
    const glyph = glyphs[Math.min(glyphs.length - 1, Math.floor(state.words))]
    if (marker !== glyph || !marker) {
      marker?.classList.remove('ugc-word')
      marker = glyph
      align()
    }
    marker?.classList.toggle('ugc-word', !resting && t < total && !!cue.duration)
    const remaining = Math.ceil((waitUntil - performance.now()) / 1000)
    countIn.hidden = remaining <= 0
    const phaseText =
      remaining > 0
        ? '准备'
        : total && t >= total
          ? '已读完'
          : playing
            ? resting
              ? '停顿'
              : '跟读中'
            : local > 0
              ? '已暂停'
              : '待开始'
    if (phase.textContent !== phaseText) phase.textContent = phaseText
    if (remaining > 0 && countIn.textContent !== String(remaining)) countIn.textContent = String(remaining)
    const pauseText = resting
      ? '停顿 ' + (cue.end - t).toFixed(1) + ' 秒'
      : cue.pause
        ? '停顿 ' + cue.pause + ' 秒'
        : '不停顿'
    if (hold.textContent !== pauseText) hold.textContent = pauseText
    hold.classList.toggle('ugc-rest', resting)
    const pos = (t / (total || 1)) * 100 + '%'
    scrub.value = String(t)
    scrub.style.setProperty('--progress', pos)
    needle.style.left = pos
    if (elapsed.textContent !== stamp(t)) elapsed.textContent = stamp(t)
  }
  function tick() {
    if (signal.aborted || !playing) return
    const now = performance.now()
    if (now >= waitUntil) {
      waitUntil = 0
      t = Math.min(total, (now - base) / 1000)
    }
    draw()
    if (t >= total) pause()
    else if (active !== selected) {
      state.resume = true
      sync()
    } else frame = requestAnimationFrame(tick)
  }
  function toggle(on: boolean, until = 0) {
    cancelAnimationFrame(frame)
    playing = on
    waitUntil = until
    play.replaceChildren(icon(on ? svgButtons.pause : svgButtons.play), on ? '暂停预演' : '播放预演')
    stage.classList.toggle('ugc-playing', on)
  }
  function sync() {
    if (active === selected) return
    const y = window.scrollY
    ctx.select(active)
    if (window.scrollY !== y) window.scrollTo(0, y)
  }
  function pause() {
    toggle(false)
    draw(active)
    sync()
  }
  function start() {
    if (play.disabled) return
    if (playing) {
      pause()
      return
    }
    if (t >= total) t = 0
    toggle(true)
    const now = performance.now()
    if (+state.delay && cues.some((c) => c.start === t)) waitUntil = now + Number(state.delay) * 1000
    base = (waitUntil || now) - t * 1000
    tick()
  }
  function seek(i: number) {
    if (i < 0 || i >= rows.length) return
    toggle(false)
    t = cues[i].start
    draw(i)
    sync()
  }
  play.disabled = total <= 0
  play.onclick = start
  scrub.step = 'any'
  scrub.oninput = () => {
    toggle(false)
    t = +scrub.value
    draw()
  }
  scrub.onchange = sync
  app.querySelector('.inspector')!.addEventListener(
    'focusin',
    () => {
      if (playing) pause()
    },
    { signal },
  )
  speech.onclick = () => edit.click()
  before.onclick = () => seek(active - 1)
  after.onclick = () => seek(active + 1)
  document.addEventListener(
    'keydown',
    (e) => {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('dialog[open]')
      )
        return
      if (e.target instanceof HTMLElement) {
        if (e.target.isContentEditable || e.target.matches('input:not([type=range]),textarea,select,summary'))
          return
        if (e.target.matches('input[type=range]') && e.key !== ' ') return
      }
      const key = e.key.toLowerCase()
      if (
        key === ' ' &&
        e.target instanceof HTMLButtonElement &&
        e.target !== play &&
        (!e.target.matches('#focus,#controls button,.track button') ||
          (e.target.matches(':focus-visible') && !playing))
      )
        return
      const actions: Record<string, () => void> = {
        ' ': start,
        arrowleft: () => seek(active - 1),
        arrowright: () => seek(active + 1),
        arrowup: () => changeRate(10),
        arrowdown: () => changeRate(-10),
        home: () => seek(0),
        m: () => mirror.click(),
      }
      if (Object.hasOwn(actions, key)) {
        e.preventDefault()
        if (!e.repeat || key.startsWith('arrow')) actions[key]()
      }
    },
    { signal },
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && playing) pause()
    },
    { signal },
  )
  const resize = new ResizeObserver(align)
  resize.observe(windowBox)
  resize.observe(speech)
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame)
    resize.disconnect()
  })
  toggle(playing, waitUntil)
  draw(selected)
  if (playing) frame = requestAnimationFrame(tick)
}
