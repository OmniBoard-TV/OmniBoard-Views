import type { Row } from './types'
import { num } from './tools'
export function previews(
  id: string,
  root: HTMLElement,
  rows: Row[],
  values: string[],
  spans: { weight: number }[],
) {
  root.replaceChildren()
  if (id === 'social') {
    const w = num(values[0], 1920),
      h = num(values[1], 1080)
    for (const [name, rw, rh] of rows) {
      const area = document.createElement('div')
      area.style.flex = '1 1 125px'
      const frame = document.createElement('div')
      frame.className = 'frame'
      frame.style.aspectRatio = String(w / h)
      const crop = document.createElement('div')
      crop.className = 'crop'
      const ratio = num(rw, 1) / num(rh, 1) / (w / h)
      const cw = Math.min(1, ratio),
        ch = Math.min(1, 1 / ratio)
      const point = (s: string) => Math.min(100, Math.max(0, Number.isFinite(+s) ? +s : 50))
      const start = (size: number, p: string) => Math.min(100 * (1 - size), Math.max(0, point(p) - size * 50))
      Object.assign(crop.style, {
        width: cw * 100 + '%',
        height: ch * 100 + '%',
        left: start(cw, values[2]) + '%',
        top: start(ch, values[3]) + '%',
      })
      frame.append(crop)
      area.append(name, frame)
      root.append(area)
    }
  }
  if (id === 'comic') {
    let last = ''
    for (const [page, shot, speech, style] of rows) {
      if (page !== last) {
        const title = document.createElement('small')
        title.style.width = '100%'
        title.textContent = '第 ' + page + ' 页'
        root.append(title)
        last = page
      }
      const item = document.createElement('div')
      item.className = 'comic' + (style.includes('宽') ? ' wide' : '')
      item.textContent = shot + (speech ? ' 「' + speech + '」' : '')
      root.append(item)
    }
  }
  if (!['code-film', 'ugc', 'mv', 'storyboard', 'lesson'].includes(id) || !spans.length) return
  const stage = document.createElement('div')
  stage.className = 'stage'
  const play = document.createElement('button')
  const progress = document.createElement('input')
  const total = spans.reduce((s, x) => s + x.weight, 0)
  progress.type = 'range'
  progress.min = '0'
  progress.max = String(total)
  progress.step = '0.05'
  progress.value = '0'
  progress.setAttribute('aria-label', '预演进度')
  let start = 0,
    playing = false
  function draw() {
    let cursor = 0
    const t = +progress.value
    let i = spans.findIndex((s) => (cursor += s.weight) > t)
    if (i < 0) i = spans.length - 1
    const label = document.createElement('small')
    label.textContent = '镜头 ' + (i + 1) + '　' + t.toFixed(1) + 's / ' + total.toFixed(1) + 's'
    const row = rows[i]
    stage.replaceChildren(label, id === 'ugc' ? row[0] : row.slice(0, -1).filter(Boolean).join(' · '))
    play.textContent = playing ? '暂停预演' : '播放预演'
  }
  function tick() {
    if (!playing || !stage.isConnected) return
    const at = (performance.now() - start) / 1000
    progress.value = String(Math.min(at, total))
    if (at >= total) playing = false
    draw()
    if (playing) requestAnimationFrame(tick)
  }
  play.onclick = () => {
    playing = !playing
    if (+progress.value >= total) progress.value = '0'
    start = performance.now() - +progress.value * 1000
    if (playing) tick()
    else draw()
  }
  progress.oninput = () => {
    playing = false
    draw()
  }
  root.append(stage, progress, play)
  draw()
}
