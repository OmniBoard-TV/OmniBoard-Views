import type { Desk } from '../src/types'
import { stat, num, time, timed } from '../src/tools.ts'
export default {
  inputs: ['片名', '标题颜色', '背景色', '字距 px'],
  defaults: ['', '#f5d9a2', '#15212a', '12'],
  columns: ['标题文字', '入场方式', '时长（秒）'],
  choices: { 入场方式: ['逐字', '滑入', '渐显'] },
  samples: [
    ['十二月的光', '逐字', '3'],
    ['冬至 · 第三幕', '滑入', '2'],
  ],
  start: (lines) => lines.map((line) => [line, '逐字', '3']),
  calculate(rows, [title, ink, bg, spacing]) {
    const seq = timed(
      rows,
      (r) => num(r[2], 3),
      (r) => r[1] + '　' + r[0],
    )
    return {
      ...seq,
      stats: [stat('标题', rows.length), stat('时长', time(seq.total))],
      output: [title, '字色 ' + ink + ' / 背景 ' + bg + ' / 字距 ' + spacing + 'px', seq.output].join('\n'),
    }
  },
  illustrate(root, rows, values, change, selected) {
    const [, ink, bg, spacing] = values
    const swatches = document.createElement('div')
    swatches.className = 'swatches'
    for (const [name, fg, back] of [
      ['暮金', '#f5d9a2', '#15212a'],
      ['墨拓', '#252320', '#eee8d7'],
      ['朱砂', '#fff2d9', '#962d20'],
      ['星野', '#e1e1ff', '#263059'],
    ]) {
      const option = document.createElement('button')
      option.textContent = name
      option.style.background = back
      option.style.color = fg
      option.setAttribute('aria-pressed', String(fg === ink && back === bg))
      option.onclick = () => {
        values[1] = fg
        values[2] = back
        change()
      }
      swatches.append(option)
    }
    const stage = document.createElement('div'),
      play = document.createElement('button')
    stage.className = 'stage'
    stage.style.backgroundColor = bg
    stage.style.color = ink
    stage.style.letterSpacing = Math.min(40, num(spacing)) + 'px'
    stage.style.overflow = 'hidden'
    stage.textContent = rows[selected]?.[0] || '输入片头文字'
    play.textContent = '播放字效'
    root.append(stage, swatches, play)
    const frames = rows.slice(selected).concat(rows.slice(0, selected))
    let running = false
    play.onclick = () => {
      if (running) {
        running = false
        play.textContent = '播放字效'
        return
      }
      running = true
      play.textContent = '停止预演'
      const start = performance.now()
      function frame() {
        if (!running || !stage.isConnected) return
        let t = (performance.now() - start) / 1000
        for (const [text, kind, sec] of frames) {
          const duration = num(sec, 3)
          if (t >= duration) {
            t -= duration
            continue
          }
          const u = Math.min(1, t / (duration * 0.65))
          stage.style.opacity = kind === '渐显' ? String(u) : '1'
          stage.style.textIndent = kind === '滑入' ? -60 * (1 - u) ** 3 + '%' : '0'
          stage.textContent =
            kind === '逐字'
              ? Array.from(text)
                  .slice(0, Math.ceil(Array.from(text).length * u))
                  .join('')
              : text
          requestAnimationFrame(frame)
          return
        }
        running = false
        play.textContent = '播放字效'
      }
      frame()
    }
  },
} satisfies Desk
