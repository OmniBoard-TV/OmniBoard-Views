import type { Desk } from '../src/types'
import { timed, num, stat, time } from '../src/tools.ts'
export default {
  inputs: ['影片标题', '画幅', '视觉方向'],
  defaults: ['', '16:9', ''],
  choices: { 画幅: ['16:9', '9:16', '1:1', '4:5'] },
  columns: ['画面与文案', '动效与转场', '时长（秒）'],
  film: true,
  samples: [
    ['一个点，在空白处呼吸', '微距推入，白底蓝点', '3'],
    ['点沿着坐标轴展开成曲线', '绘制路径，数字跟随', '6'],
    ['曲线收束为标题「看见增长」', '留白，平稳停住', '4'],
  ],
  start: (lines) => lines.map((s) => [s, '', '4']),
  calculate(rows, [title, aspect, style]) {
    const seq = timed(
      rows,
      (r) => num(r[2], 4),
      ([shot, motion]) => [shot, motion].filter(Boolean).join(' / '),
    )
    return {
      ...seq,
      stats: [stat('总时长', time(seq.total)), stat('镜头数', rows.length), stat('画幅', aspect)],
      output: ['代码成片 · ' + (title || '未命名'), aspect + ' · ' + time(seq.total), style, seq.output]
        .filter(Boolean)
        .join('\n'),
    }
  },
} satisfies Desk
