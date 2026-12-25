import type { Desk } from '../src/types'
import { stat } from '../src/tools.ts'
import { pad } from '../src/studio.ts'
import { trailerStudio, cutSheet, tc, duration, fps } from './trailer.studio.ts'

export default {
  inputs: ['游戏名', '目标片长（秒）'],
  defaults: ['', '30'],
  columns: ['素材 / 片段', '入点秒数', '出点秒数', '玩法亮点'],
  samples: [
    ['城市探索', '6', '10', '无缝穿过街巷'],
    ['机关演示', '3', '9', '组合两种机关'],
    ['结尾标题', '0', '3', '公布试玩日期'],
  ],
  enhance: trailerStudio,
  calculate(rows, [name, target]) {
    const { clips, total, budget, excess } = cutSheet(rows, target)
    const errors = clips.filter((c) => c.error).length
    const overlaps = clips.filter((c) => c.repeat >= 0).length
    const invalid = !clips.length || !!errors || !budget || excess > 0
    const balance = !budget
      ? '目标片长无效'
      : excess > 0
        ? '超出 ' + duration(excess)
        : excess
          ? '还可用 ' + duration(-excess)
          : '已达目标'
    const output = [
      (name.trim() || '游戏预告') + ' · 剪辑清单',
      '片长 ' + duration(total) + ' / 目标 ' + (budget ? duration(budget) : '待填写') + ' · ' + balance,
      fps + ' fps · 分:秒:帧 · 入点含，出点不含 · 仅含剪辑信息',
      ...clips.map(({ start, length, a, b, error, repeat }, i) => {
        const row = rows[i]
        return [
          pad(i + 1) + '　' + (row[0].trim() || '未命名素材') + (error ? '　⚠ ' + error : ''),
          length
            ? '成片 ' +
              tc(start) +
              ' → ' +
              tc(start + length) +
              '　素材 ' +
              tc(a) +
              ' → ' +
              tc(b) +
              '　' +
              length +
              ' 帧'
            : '',
          row[3].trim(),
          repeat >= 0 ? '请核对与 ' + pad(repeat + 1) + ' 重复使用的素材区间' : '',
        ]
          .filter(Boolean)
          .join('\n')
      }),
      !clips.length ? '请添加片段' : '',
    ]
      .filter(Boolean)
      .join('\n\n')
    return {
      invalid,
      output,
      segments: clips.map((c, i) => ({ label: pad(i + 1), weight: c.length / fps })),
      stats: [
        stat('片长', duration(total)),
        stat('目标', budget ? duration(budget) : '待填写'),
        stat('无效片段', errors),
        stat('重复取段', overlaps),
      ],
    }
  },
} satisfies Desk
