import type { Desk } from '../src/types'
import { lines, stat } from '../src/tools.ts'
export default {
  inputs: ['片名', '场记'],
  columns: ['场景名', '光线 / 时间', '道具位置', '服化状态'],
  samples: [
    ['家中', '傍晚暖光', '信封在桌面右边', '外套敞开'],
    ['街道', '夜景', '信封在手上', '扣紧外套'],
    ['家中', '傍晚暖光', '信封在桌面左边', '外套敞开'],
  ],
  calculate(rows, [title, owner]) {
    const last = new Map<string, number>()
    let issues = 0
    const text = lines(rows, (row, i) => {
      const name = row[0].trim(),
        before = last.get(name)
      if (name) last.set(name, i)
      const diff =
        before === undefined
          ? []
          : ['光线', '道具', '服化'].filter((_, j) => rows[before][j + 1].trim() !== row[j + 1].trim())
      if (diff.length) issues++
      return (
        '#' +
        (i + 1) +
        ' ' +
        row.join(' / ') +
        (diff.length ? '\n核对与 #' + (before! + 1) + ' 的差异　' + diff.join('、') : '')
      )
    })
    return {
      stats: [stat('场景', last.size), stat('记录', rows.length), stat('需核对', issues)],
      output: [title, owner, text].join('\n'),
    }
  },
} satisfies Desk
