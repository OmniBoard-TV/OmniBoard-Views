import type { Desk } from '../src/types'
import { stat, distinct } from '../src/tools.ts'
export default {
  inputs: ['广告主题', '最多版本'],
  defaults: ['', '12'],
  columns: ['开头钩子', '证据或演示', '行动文案'],
  samples: [
    ['只留一件随身物品，你选什么？', '实拍收纳前后', '看看内部结构'],
    ['一只包如何装下一整天？', '展示隔层与开合', '选择日常配色'],
  ],
  calculate(rows, [name, limit]) {
    const [hooks, proofs, ctas] = [0, 1, 2].map((i) => distinct(rows.map((r) => r[i])))
    const count = hooks.length * proofs.length * ctas.length
    const output: string[] = []
    const max = Math.min(100, Math.max(1, Math.floor(+limit || 12)))
    outer: for (const h of hooks)
      for (const p of proofs)
        for (const c of ctas) {
          output.push('V' + String(output.length + 1).padStart(2, '0') + '　' + h + '\n' + p + ' → ' + c)
          if (output.length >= max) break outer
        }
    return {
      stats: [stat('开头', hooks.length), stat('组合', count), stat('本批', output.length)],
      output: count ? [name, ...output].join('\n\n') : '',
    }
  },
} satisfies Desk
