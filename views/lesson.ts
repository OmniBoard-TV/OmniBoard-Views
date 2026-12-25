import type { Desk } from '../src/types'
import { timed, num, stat, clock, time } from '../src/tools.ts'
export default {
  inputs: ['课程标题', '学习目标'],
  columns: ['步骤讲解', '画面演示', '验收问题', '秒数'],
  samples: [
    ['认识杠杆', '标出支点与重物', '支点在哪里？', '8'],
    ['改变力臂', '两次推动同一重物', '哪一种更省力？', '12'],
  ],
  start: (lines) => lines.map((l) => [l, '', '', '10']),
  calculate(rows, [title, goal]) {
    let elapsed = 0
    const seq = timed(
      rows,
      (r) => num(r[3], 10),
      ([topic, visual, check, sec]) => {
        const at = clock(elapsed)
        elapsed += num(sec, 10)
        return at + ' ' + topic + '\n演示 ' + visual + '\n提问 ' + check
      },
    )
    return {
      ...seq,
      stats: [
        stat('课程', time(seq.total)),
        stat('步骤', rows.length),
        stat('缺提问', rows.filter((r) => !r[2]).length),
      ],
      output: [title, goal, seq.output].join('\n\n'),
    }
  },
} satisfies Desk
