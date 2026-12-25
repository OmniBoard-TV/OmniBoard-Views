import type { Desk, Row } from '../src/types'
import { timed, num, stat, time } from '../src/tools.ts'
import { storyboard } from './storyboard.studio.ts'

// The monitor rounds absolute cut points. Rounding each duration separately drifts at fractional fps.
function schedule(rows: Row[], fps: string) {
  const valid = (s: string) => !s.trim() || (num(s) > 0 && num(s) === Number(s))
  const rate = num(fps, 24)
  let seconds = 0
  const cuts = rows.map(([, , , s]) => {
    const start = Math.round(seconds * rate)
    const duration = num(s, 3)
    seconds += duration
    const end = Math.round(seconds * rate)
    return { start, end, duration, valid: valid(s) && end > start }
  })
  const bad = cuts.findIndex((cut) => !cut.valid)
  const issue = !valid(fps) ? '请输入有效帧率' : bad < 0 ? '' : '镜头 ' + (bad + 1) + ' 的时长需至少占一帧'
  return { rate, cuts, issue }
}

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
  enhance: (ctx) => storyboard(ctx, schedule(ctx.rows, ctx.values[1])),
  calculate(rows, [name, fps]) {
    const { rate, cuts, issue } = schedule(rows, fps)
    const seq = timed(
      rows,
      (_, i) => cuts[i].duration,
      ([action, scale, move], i) => {
        const { start, end } = cuts[i]
        return (
          '#' + (i + 1) + ' [' + start + '–' + (end - 1) + ' 帧] ' + scale + ' / ' + move + ' · ' + action
        )
      },
    )
    return {
      ...seq,
      stats: [stat('镜头', rows.length), stat('帧数', cuts.at(-1)?.end ?? 0), stat('片长', time(seq.total))],
      invalid: Boolean(issue),
      output: issue || (name || '分镜表') + ' · ' + rate + ' fps\n' + seq.output,
    }
  },
} satisfies Desk
export type Schedule = ReturnType<typeof schedule>
