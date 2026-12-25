import type { Desk, Row } from '../src/types'
import { clock, num, stat } from '../src/tools.ts'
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
  calculate(rows, [offset, max]) {
    let last = 0,
      fast = 0
    const bad: number[] = []
    const srt = rows.map(([a, b, source, translation]: Row, i) => {
      const start = Math.round((Number(a) + Number(offset)) * 1000) / 1000,
        end = Math.round((Number(b) + Number(offset)) * 1000) / 1000
      if (
        !a.trim() ||
        !b.trim() ||
        !Number.isFinite(end + start) ||
        start < last ||
        end <= start ||
        end >= 360000 ||
        !(source + translation).trim()
      )
        bad.push(i + 1)
      if (Array.from(source).length / (end - start) > num(max, 10)) fast++
      last = end
      return [
        String(i + 1),
        clock(start, true) + ' --> ' + clock(end, true),
        source.trim(),
        translation.trim(),
      ]
        .filter(Boolean)
        .join('\n')
    })
    return {
      stats: [stat('字幕', rows.length), stat('重叠或无效', bad.length), stat('语速过快', fast)],
      output: bad.length ? '请修正第 ' + bad.join('、') + ' 行的内容或时间。' : srt.join('\n\n'),
      invalid: bad.length > 0,
    }
  },
} satisfies Desk
