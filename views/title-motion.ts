import type { Desk } from '../src/types'
import { stat, time } from '../src/tools.ts'

import { titleStudio, typography, timeline } from './title-motion.studio.ts'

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
  calculate(rows, [title, ink, bg, raw]) {
    const style = typography(raw)
    const { clips, total } = timeline(rows, style)
    const align = { left: '左对齐', center: '居中', right: '右对齐' }[style.align]
    const errors = clips.filter((c) => c.error).map((c) => c.label + '　' + c.error)
    if (!rows.length) errors.push('请添加标题')
    return {
      total,
      segments: clips,
      invalid: errors.length > 0,
      stats: [stat('标题', rows.length), stat('时长', time(total))],
      output: [
        ...errors,
        title || '片头字效',
        '画幅 2.4:1 · 参考尺寸 960 × 400 · 四边安全区 8%',
        '字色 ' + ink + ' / 背景 ' + bg + ' / ' + (style.ornament ? '日轮与金线山纹' : '纯色'),
        style.face + ' ' + style.size + 'px / 字距 ' + style.spacing + 'px / ' + align + ' / 长标题等比缩排',
        '节奏 ' + style.rhythm + ' · 入场缓出，退场淡出',
        ...clips.map(
          (c) =>
            '\n' +
            c.label +
            '　' +
            time(c.start) +
            ' → ' +
            time(c.end) +
            '　' +
            c.text +
            '\n' +
            c.mode +
            ' ' +
            time(c.incoming) +
            '　停留 ' +
            time(c.hold) +
            '　淡出 ' +
            time(c.outgoing),
        ),
      ].join('\n'),
    }
  },
  enhance: titleStudio,
} satisfies Desk
