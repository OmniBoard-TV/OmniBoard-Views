import type { Desk } from '../src/types'
import { stat, lines, distinct } from '../src/tools.ts'
export default {
  inputs: ['交付批次', '目标数量'],
  defaults: ['', '10'],
  columns: ['素材名', '类型', '状态（入选 / 待选 / 补拍）', '备注'],
  choices: { '状态（入选 / 待选 / 补拍）': ['待选', '入选', '补拍'] },
  samples: [
    ['雨夜街口', 'video', '入选', '开头'],
    ['车站全景', 'image', '补拍', '需要白天'],
    ['站台广播', 'audio', '待选', '待核对'],
  ],
  calculate(rows, [title, target]) {
    const count = rows.filter((r) => r[2].trim() === '入选').length
    const types = distinct(rows.map((r) => r[1]))
    return {
      stats: [
        stat('入选', count),
        stat('缺口', Math.max(0, (+target || 0) - count)),
        stat('补拍', rows.filter((r) => r[2] === '补拍').length),
      ],
      output: [
        title,
        types.map((t) => t + ' × ' + rows.filter((r) => r[1].trim() === t).length).join(' / '),
        lines(rows, ([name, type, state, note]) => '[' + state + '] ' + type + ' · ' + name + ' ' + note),
      ].join('\n'),
    }
  },
} satisfies Desk
