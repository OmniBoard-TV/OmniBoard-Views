import type { Desk } from '../src/types'
import { timed, stat, time } from '../src/tools.ts'
import { filmStudio, seconds, issue } from './code-film.studio.ts'

export default {
  inputs: ['影片标题', '画幅', '视觉方向'],
  defaults: ['', '16:9', ''],
  choices: { 画幅: ['16:9', '9:16', '1:1', '4:5'] },
  columns: ['画面与文案', '动效与转场', '时长（秒）'],
  film: true,
  file: '成片脚本.txt',
  samples: [
    ['一个点，在空白处呼吸', '镜头缓缓推近，蓝色光点舒展', '3'],
    ['点沿着坐标轴展开成曲线', '光点牵引曲线，向右延伸', '6'],
    ['看见增长', '光轨收拢，标题居中停住', '4'],
  ],
  start: (lines) => lines.map((s) => [s, '', '4']),
  calculate(rows, [title, aspect, style]) {
    const seq = timed(rows, seconds, ([shot, motion]) =>
      [shot.trim(), motion.trim()].filter(Boolean).join(' / '),
    )
    return {
      ...seq,
      invalid: !rows.length || rows.some(issue),
      stats: [stat('总时长', time(seq.total)), stat('镜头数', rows.length), stat('画幅', aspect)],
      output: [
        '代码成片 · ' + (title.trim() || '未命名'),
        aspect + ' · ' + time(seq.total),
        style,
        seq.output,
      ]
        .filter(Boolean)
        .join('\n'),
    }
  },
  enhance: filmStudio,
} satisfies Desk
