import type { Desk } from '../src/types'
import { num, stat, time, timed } from '../src/tools.ts'
export default {
  inputs: ['口播主题', '语速（字/分钟）', '目标秒数'],
  defaults: ['', '230', '30'],
  columns: ['台词', '演示动作', '停顿（秒）'],
  samples: [
    ['每天出门，你要花多久找钥匙？', '镜头对准桌面', '0.6'],
    ['我把它放在这个小口袋。', '拉开侧袋', '0.4'],
    ['一伸手就摸得到。', '取出钥匙', '1'],
  ],
  start: (lines) => lines.map((l) => [l, '', '0.4']),
  calculate(rows, [title, speed, target]) {
    const count = (s: string) => Array.from(s.replace(/[\p{P}\s]/gu, '')).length
    const seq = timed(
      rows,
      (r) => (60 * count(r[0])) / num(speed, 230) + num(r[2]),
      ([speech, action]) => speech + '【' + action + '】',
    )
    const left = num(target, 30) - seq.total
    return {
      ...seq,
      stats: [
        stat(
          '字数',
          rows.reduce((n, r) => n + count(r[0]), 0),
        ),
        stat('预计', time(seq.total)),
        stat(left >= 0 ? '剩余' : '超出', time(Math.abs(left))),
      ],
      output: [title, seq.output].join('\n'),
    }
  },
} satisfies Desk
