import type { Desk } from '../src/types'
import { lines, stat, distinct, num } from '../src/tools.ts'
export default {
  inputs: ['章节', '每格对白上限'],
  defaults: ['', '24'],
  columns: ['页码', '画格动作', '对白', '版式（宽 / 窄）'],
  samples: [
    ['1', '废弃车站的傍晚', '', '宽'],
    ['1', '女孩低头看表', '晚了三分钟。', '窄'],
    ['1', '时针突然逆转', '等等。', '窄'],
    ['2', '列车从雾中驶出', '', '宽'],
  ],
  calculate(rows, [title, size]) {
    const dense = rows.filter((r) => Array.from(r[2]).length > num(size, 24))
    return {
      stats: [
        stat('页数', distinct(rows.map((r) => r[0])).length),
        stat('画格', rows.length),
        stat('对白超限', dense.length),
      ],
      output:
        title +
        '\n' +
        lines(
          rows,
          ([page, shot, speech, style], i) =>
            'P' +
            page +
            ' #' +
            (i + 1) +
            ' ' +
            style +
            ' ' +
            shot +
            (speech ? '「' + speech + '」' : '') +
            (Array.from(speech).length > num(size, 24) ? ' [建议拆格]' : ''),
        ),
    }
  },
} satisfies Desk
