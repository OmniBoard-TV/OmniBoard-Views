import type { Desk } from '../src/types.ts'
import { stat } from '../src/tools.ts'
import { analyze, enhance, episode, reorder } from './series.studio.ts'

export default {
  inputs: ['系列名', '主角目标'],
  columns: ['本集冲突', '剧情反转', '结尾悬念', '回收第几集悬念'],
  samples: [
    ['投递员找不到收件人', '地址是废弃的旧车站', '谁寄出了这封信？', ''],
    ['旧车站明天拆除', '寄件人是失踪的站长', '信里的钥匙能打开哪扇门？', '1'],
    ['站台尽头的门已被封死', '钥匙打开了地下邮局', '为什么所有信都寄给了我？', '2'],
  ],
  reorder,
  enhance,
  calculate(rows, [title, goal]) {
    const { open, incoming, outgoing, issues } = analyze(rows)
    const outline = rows.map(([conflict, turn, hook], i) => {
      const source = incoming.get(i)
      const target = outgoing.get(i)
      return [
        episode(i) + '　' + (conflict.trim() || '冲突待写'),
        source !== undefined && '回收 ' + episode(source) + '　' + rows[source][2].trim(),
        '反转　' + (turn.trim() || '待写'),
        hook.trim() &&
          '悬念　' + hook.trim() + (target === undefined ? '（待回收）' : '（' + episode(target) + ' 回收）'),
      ]
        .filter(Boolean)
        .join('\n')
    })
    const problems = [...issues].map(([i, issue]) => episode(i) + '　' + issue)
    rows.forEach((row, i) => {
      if (!row.slice(0, 3).some((v) => v.trim())) problems.push(episode(i) + '　请先写下本集的冲突。')
    })
    return {
      stats: [
        stat('总集数', rows.length),
        stat('待回收', open.size),
        stat('缺反转', rows.filter((r) => !r[1].trim()).length),
        stat('已回收', outgoing.size),
      ],
      invalid: !rows.length || problems.length > 0,
      output: [
        !rows.length && '请先添加第一集。',
        problems.length && '请检查以下剧集\n' + problems.join('\n'),
        title.trim() && '《' + title.trim() + '》',
        goal.trim() && '主角目标　' + goal.trim(),
        ...outline,
        open.size && '待回收\n' + [...open].map((i) => episode(i) + '　' + rows[i][2].trim()).join('\n'),
      ]
        .filter(Boolean)
        .join('\n\n'),
    }
  },
} satisfies Desk
