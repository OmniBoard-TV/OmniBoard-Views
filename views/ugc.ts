import type { Desk } from '../src/types'
import { num, stat, time } from '../src/tools.ts'
import { prompter, scriptTiming } from './ugc.studio.ts'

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
  enhance: prompter,
  calculate(rows, [title, speed, target]) {
    const { segments, total, output, count, error, rate } = scriptTiming(rows, speed, target)
    const left = num(target, 30) - total
    return {
      segments,
      total,
      stats: [
        stat('字数', count),
        stat('预计', time(total)),
        stat(left >= 0 ? '剩余' : '超出', time(Math.abs(left))),
      ],
      invalid: !!error,
      output:
        error ||
        [title.trim(), '语速 ' + rate + ' 字/分钟 · 预计 ' + time(total), output].filter(Boolean).join('\n'),
    }
  },
} satisfies Desk
