import type { Desk } from '../src/types'
import { lines, stat, distinct } from '../src/tools.ts'
export default {
  inputs: ['作品名', '统一画风'],
  columns: ['角色名', '造型与色板', '行为与性格', '标志道具'],
  samples: [
    ['沈遥', '短发、赭黄防水夹克', '寡言。说话前总要先看一眼窗外。', '一封没有署名的信'],
    ['林澈', '藏蓝羊毛呢大衣', '摄影师。每次按快门前会停半秒。', '老式胶片相机'],
  ],
  calculate(rows, [name, style]) {
    const names = rows.map((r) => r[0].trim()).filter(Boolean)
    return {
      stats: [
        stat('角色', distinct(names).length),
        stat('重名', names.length - distinct(names).length),
        stat('缺造型', rows.filter((r) => !r[1]).length),
      ],
      output: [
        name,
        style,
        lines(
          rows,
          ([who, look, act, prop], i) =>
            'C' +
            (i + 1) +
            ' ' +
            who +
            ' · ' +
            act +
            '\n正面 ' +
            look +
            '\n侧面 校对轮廓、身高及配色\n背面 保持服饰层次，确认道具「' +
            prop +
            '」位置\n',
        ),
      ].join('\n'),
    }
  },
} satisfies Desk
