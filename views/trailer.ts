import type { Desk } from '../src/types'
import { timed, num, stat, time } from '../src/tools.ts'
export default {
  inputs: ['游戏名', '目标片长（秒）'],
  defaults: ['', '30'],
  columns: ['素材 / 片段', '入点秒数', '出点秒数', '玩法亮点'],
  samples: [
    ['城市探索', '6', '10', '无缝穿过街巷'],
    ['机关演示', '3', '9', '组合两种机关'],
    ['结尾标题', '0', '3', '公布试玩日期'],
  ],
  calculate(rows, [name, target]) {
    const length = ([, a, b]: string[]) => (a.trim() && +a >= 0 && num(b) > +a ? +b - +a : 0)
    const seq = timed(
      rows,
      length,
      (r) => r[0] + ' [' + r[1] + '–' + r[2] + '] ' + r[3] + (length(r) ? '' : ' ⚠ 裁切区间无效'),
    )
    return {
      ...seq,
      stats: [
        stat('片长', time(seq.total)),
        stat('距目标', time(num(target, 30) - seq.total)),
        stat('无效片段', rows.filter((r) => !length(r)).length),
      ],
      output: name + '\n' + seq.output,
    }
  },
} satisfies Desk
