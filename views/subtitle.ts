import type { Desk } from '../src/types'
import { clock, stat } from '../src/tools.ts'
import { subtitleStudio, importButton, review } from './subtitle.studio.ts'

export default {
  inputs: ['整体偏移（秒）', '字/秒上限'],
  defaults: ['0', '10'],
  columns: ['开始（秒）', '结束（秒）', '原文', '译文'],
  file: 'subtitles.srt',
  samples: [
    ['0', '2', '雨停了。', 'The rain stopped.'],
    ['2.1', '5.5', '我们再走一站吧。', 'One more stop?'],
  ],
  start: (lines) => lines.map((s, i) => [String(i * 3), String(i * 3 + 2.8), s, '']),
  empty(ctx) {
    ctx.root.querySelector('.empty-desk')?.append(importButton(ctx))
  },
  enhance: subtitleStudio,
  calculate(rows, values) {
    const { cues, setting } = review(rows, values)
    const bad = cues.filter((c) => c.error)
    const errors = !rows.length
      ? '请先添加或导入字幕。'
      : setting || bad.map((c) => '第 ' + (c.i + 1) + ' 行 · ' + c.error).join('\n')
    return {
      stats: [
        stat('字幕', rows.length),
        stat('重叠或无效', bad.length),
        stat('语速过快', cues.filter((c) => c.fast).length),
      ],
      output:
        errors ||
        cues
          .map(({ i, start, end }) =>
            [
              String(i + 1),
              clock(start / 1000, true) + ' --> ' + clock(end / 1000, true),
              rows[i][2].trim(),
              rows[i][3].trim(),
            ]
              .filter(Boolean)
              .join('\n'),
          )
          .join('\n\n'),
      invalid: !!errors,
    }
  },
} satisfies Desk
