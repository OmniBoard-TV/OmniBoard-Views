import type { Row } from './types'
import { clock, num, time } from './tools'
import { el, button, pad, icon, svgButtons, caption } from './studio'
import type { Reference } from './references'
import { motionArt, picture } from './scenery'
import { monitorTools } from './monitorTools'
import { drawBoard } from './boards'

type Span = { weight: number }
export function previews(
  id: string,
  root: HTMLElement,
  rows: Row[],
  values: string[],
  spans: Span[],
  selected: number,
  select: (i: number) => void,
  change: (i?: number) => void,
  reference: Reference,
  controls: HTMLElement,
) {
  root.replaceChildren()
  if (id === 'blocking' || id === 'title-motion') return
  if (!spans.length && id !== 'subtitle') {
    drawBoard({ id, root, rows, values, selected, select, change, reference, controls })
    return
  }
  const timed =
    id === 'subtitle'
      ? rows.map((r) => ({
          start: Math.max(0, (+r[0] || 0) + (+values[0] || 0)),
          end: Math.max(0, (+r[1] || 0) + (+values[0] || 0)),
        }))
      : null
  let elapsed = 0
  const clips = rows.map((r, i) => {
    const start = timed?.[i].start ?? elapsed,
      end = timed?.[i].end ?? start + spans[i].weight
    elapsed = Math.max(elapsed, end)
    return { start, end }
  })
  const total = Number.isFinite(elapsed) ? elapsed : 0
  const stage = el('div', '', 'stage')
  const timebar = el('div', '', 'timebar'),
    transport = el('div', '', 'transport')
  const cursor = el('output'),
    scrub = el('input'),
    play = el('button'),
    readout = el('span', clock(total, true).slice(3, -1).replace(',', '.'), 'readout')
  scrub.type = 'range'
  scrub.setAttribute('aria-label', '预演进度')
  scrub.min = '0'
  scrub.max = String(total)
  scrub.step = '.01'
  scrub.value = String(clips[selected].start)
  const comp = el('div', '', 'composition')
  const plate = el('div', '', 'plate')
  const counter = el('span', '', 'counter')
  stage.append(comp, plate, counter)
  transport.append(play, cursor, scrub, readout)
  const track = el('div', '', 'track'),
    needle = el('div', '', 'needle')
  const tape = el('div', '', 'tape')
  tape.append(track, needle)
  timebar.append(
    el('small', id === 'mv' ? '节拍序列' : id === 'subtitle' ? '字幕轨道' : '时间轴'),
    el('small', time(total)),
  )
  const pieces = clips.map(({ start, end }, i) => {
    const cell = button('', () => select(i))
    cell.title = caption(id, rows[i]) + ' · ' + time(start) + ' – ' + time(end)
    cell.setAttribute('aria-label', '定位 ' + pad(i + 1) + ' ' + cell.title)
    if (['storyboard', 'trailer', 'product'].includes(id)) {
      const shot = picture(reference, i)
      shot.classList.remove('reference')
      cell.append(shot)
    }
    cell.append(el('b', pad(i + 1)), el('span', caption(id, rows[i])))
    cell.hidden = end <= start
    cell.style.left = (100 * start) / (total || 1) + '%'
    cell.style.width = (100 * Math.max(0, end - start)) / (total || 1) + '%'
    track.append(cell)
    return cell
  })
  let active = -1,
    playing = false,
    startTime = 0,
    frame = 0
  const toggle = (on: boolean) => {
    cancelAnimationFrame(frame)
    playing = on
    play.replaceChildren(
      icon(playing ? svgButtons.pause : svgButtons.play),
      playing ? '暂停预演' : '播放预演',
    )
  }
  function draw(preferred?: number) {
    const t = +scrub.value
    const found = clips.findIndex((c) => t >= c.start && t < c.end)
    const i = preferred ?? (found < 0 ? (t >= total ? clips.length - 1 : -1) : found)
    const pos = (t / (total || 1)) * 100
    cursor.textContent = clock(t, true).slice(3, -1).replace(',', '.')
    scrub.style.setProperty('--progress', pos + '%')
    needle.style.left = pos + '%'
    const rhythm = root.querySelector('.rhythm')
    if (rhythm) rhythm.setAttribute('style', '--pos:' + pos + '%')
    if (i !== active || !comp.childNodes.length) {
      active = i
      pieces.forEach((p, k) => p.setAttribute('aria-pressed', String(i === k)))
      comp.replaceChildren()
      plate.replaceChildren()
      counter.textContent = i < 0 ? '字幕间隔' : pad(i + 1) + '  /  ' + pad(rows.length)
      if (i < 0) {
        comp.append(picture(reference, 0))
        return
      }
      const r = rows[i]
      const line = (title: string, sub: string) =>
        plate.append(el('strong', title || '待填写'), el('span', sub))
      switch (id) {
        case 'code-film': {
          comp.append(reference(i) ?? motionArt(i))
          line(r[0], r[1])
          const border = el('div', '', 'safe')
          const [w, h] = values[1].split(':').map(Number)
          if (w && h) border.style.aspectRatio = String(w / h)
          comp.append(border)
          break
        }
        case 'product':
          comp.append(picture(reference, i))
          line(r[0], r[1])
          comp.append(el('div', r[2], 'light'))
          break
        case 'storyboard':
          comp.append(picture(reference, i))
          comp.append(el('div', [r[1], r[2]].filter(Boolean).join('  /  '), 'light'))
          line(
            r[0],
            Math.round(clips[i].start * num(values[1], 24)) +
              ' – ' +
              (Math.round(clips[i].end * num(values[1], 24)) - 1) +
              ' 帧',
          )
          break
        case 'ugc':
          comp.append(
            el('p', rows[i - 1]?.[0] || '准备开始'),
            el('strong', r[0] || '输入台词'),
            el('p', rows[i + 1]?.[0] || '口播结束'),
          )
          plate.append(el('span', r[1] + '  ·  停顿 ' + num(r[2]) + ' 秒'))
          break
        case 'mv': {
          comp.append(
            picture(reference, i),
            el('small', values[1] + ' BPM'),
            el('strong', r[0]),
            el('p', r[1] + '  ·  ' + r[2]),
          )
          const dots = el('div', '', 'beats')
          for (let n = 0; n < Math.min(32, Math.ceil(num(values[2], 4))); n++) dots.append(el('i'))
          comp.append(dots)
          break
        }
        case 'subtitle':
          comp.append(picture(reference, i))
          line(r[2], r[3])
          break
        case 'lesson': {
          const show = () => {
            answer.hidden = !answer.hidden
            check.textContent = answer.hidden ? '查看验收问题' : '收起问题'
          }
          const check = button('查看验收问题', show)
          const answer = el('p', r[2] || '尚未填写验收问题')
          answer.hidden = true
          if (r[0].includes('杠杆') || r[0].includes('力臂')) {
            const lever = el('div', '', 'lever')
            lever.append(el('span', '施力'), el('b', '支点'), el('i', '重物'))
            comp.append(lever)
          }
          comp.append(el('small', 'STEP  ' + pad(i + 1)), el('strong', r[0]), el('p', r[1]), check, answer)
          break
        }
        case 'trailer':
          comp.append(picture(reference, i))
          line(r[0], r[3])
          comp.append(el('div', r[1] + 's  →  ' + r[2] + 's', 'light'))
          break
      }
    }
    if (id === 'mv') {
      const beats = comp.querySelectorAll('i')
      const beat = Math.floor((t * num(values[1], 120)) / 60) % beats.length
      beats.forEach((b, n) => b.classList.toggle('hit', n === beat))
    }
    if (i >= 0) {
      const progress = Math.max(0, Math.min(1, (t - clips[i].start) / (clips[i].end - clips[i].start || 1)))
      const easing = root.dataset.ease
      const u =
        easing === '匀速'
          ? progress
          : easing === '急停'
            ? 1 - (1 - progress) ** 4
            : progress * progress * (3 - 2 * progress)
      stage.style.setProperty('--phase', String(u))
      if (id === 'code-film') {
        const dot = stage.querySelector<SVGGElement>('.orb')
        if (dot)
          dot.setAttribute(
            'transform',
            'translate(' + Math.sin(u * Math.PI * 2) * 68 + ' ' + -22 * Math.sin(u * Math.PI) + ')',
          )
      }
    }
  }
  function tick() {
    if (!playing || !stage.isConnected) return
    const t = (performance.now() - startTime) / 1000
    scrub.value = String(Math.min(total, t))
    draw()
    if (t >= total) toggle(false)
    else frame = requestAnimationFrame(tick)
  }
  play.onclick = () => {
    toggle(!playing)
    if (!playing) return
    if (+scrub.value >= total) scrub.value = '0'
    startTime = performance.now() - +scrub.value * 1000
    tick()
  }
  play.disabled = scrub.disabled = total <= 0
  scrub.oninput = () => {
    toggle(false)
    draw()
  }
  toggle(false)
  root.append(stage, transport, timebar, tape)
  monitorTools(id, controls, stage, rows, values, selected, change)
  if (id === 'mv') {
    const rhythm = el('div', '', 'rhythm')
    const count = Math.min(256, Math.max(1, Math.round((total * num(values[1], 120)) / 60)))
    for (let j = 0; j < count; j++) {
      const hit = button('', () => {
        scrub.value = String((total * j) / count)
        scrub.oninput?.call(scrub, new Event('input'))
      })
      hit.setAttribute('aria-label', '定位第 ' + (j + 1) + ' 拍')
      hit.classList.toggle('first', j % num(values[2], 4) === 0)
      rhythm.append(hit)
    }
    tape.before(rhythm)
  }
  draw(selected)
}
