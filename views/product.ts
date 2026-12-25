import type { Desk } from '../src/types'
import { timed, num, stat, time, distinct } from '../src/tools.ts'
import { product } from './product.studio.ts'
export default {
  enhance: product,
  inputs: ['商品名', '目标人群', '外观必须保持'],
  defaults: ['', '', ''],
  columns: ['卖点 / 特征', '商品动作', '机位与光线', '秒数'],
  samples: [
    ['哑光壶身', '慢转半圈', '侧逆光，微距', '3'],
    ['防滑瓶盖', '扫过杯口纹理', '微距，硬光', '4'],
    ['便于随身携带', '放入通勤包', '中景跟拍', '4'],
  ],
  calculate(rows, [name, audience, lock]) {
    const seq = timed(
      rows,
      (r) => num(r[3], 3),
      ([feature, action, camera], i) =>
        '镜头 ' + (i + 1) + ' · ' + feature + '｜演示 ' + action + '｜摄影 ' + camera,
    )
    return {
      ...seq,
      stats: [
        stat('卖点', distinct(rows.map((r) => r[0])).length),
        stat('时长', time(seq.total)),
        stat('缺动作或机位', rows.filter((r) => !r[1].trim() || !r[2].trim()).length),
      ],
      output: [name || '商品展示', audience && '受众 ' + audience, lock && '连续性 ' + lock, seq.output]
        .filter(Boolean)
        .join('\n'),
    }
  },
} satisfies Desk
