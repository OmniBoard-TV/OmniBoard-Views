import type { Desk } from '../src/types'
import { timed, num, stat, time } from '../src/tools.ts'
export default {
  inputs: ['场次', '帧率 FPS'],
  defaults: ['', '24'],
  columns: ['动作 / 台词', '景别', '运镜', '时长（秒）'],
  samples: [
    ['船驶进晨雾', '远景', '静止', '3'],
    ['她望向岸边', '中景', '缓推', '2'],
    ['她抬起头', '特写', '跟随', '5'],
  ],
  start: (lines) => lines.map((s) => [s, '中景', '固定', '3']),
  calculate(rows, [name, fps]) {
    const rate = num(fps, 24)
    let frames = 0
    const seq = timed(
      rows,
      (r) => num(r[3], 3),
      ([action, scale, move, duration], i) => {
        const start = frames
        frames += Math.round(num(duration, 3) * rate)
        return (
          '#' + (i + 1) + ' [' + start + '–' + (frames - 1) + ' 帧] ' + scale + ' / ' + move + ' · ' + action
        )
      },
    )
    return {
      ...seq,
      stats: [stat('镜头', rows.length), stat('帧数', frames), stat('片长', time(seq.total))],
      output: (name || '分镜表') + ' · ' + rate + ' fps\n' + seq.output,
    }
  },
} satisfies Desk
