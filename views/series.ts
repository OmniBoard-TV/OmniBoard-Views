import type { Desk } from '../src/types'
import { lines, stat } from '../src/tools.ts'
export default {
  inputs: ['系列名', '主角目标'],
  columns: ['本集冲突', '剧情反转', '结尾悬念', '回收第几集悬念'],
  samples: [
    ['投递员找不到收件人', '地址是旧车站', '谁寄出了这封信？', ''],
    ['车站明天拆除', '寄件人就是站长', '钥匙开哪扇门？', '1'],
  ],
  calculate(rows, [title, goal]) {
    const open = new Map<number, string>()
    const list = lines(rows, ([conflict, turn, hook, link], i) => {
      const payoff = link ? '\n回收 ' + (open.get(+link) || '请检查集号') : ''
      open.delete(+link)
      if (hook.trim()) open.set(i + 1, hook)
      return 'EP.' + (i + 1) + '　' + conflict + payoff + '\n反转 ' + turn + '\n留钩 ' + hook + '\n'
    })
    return {
      stats: [
        stat('总集数', rows.length),
        stat('待回收', open.size),
        stat('缺反转', rows.filter((r) => !r[1]).length),
      ],
      output: [title, goal, list, '待回收', ...[...open].map(([n, s]) => '第 ' + n + ' 集　' + s)].join('\n'),
    }
  },
} satisfies Desk
