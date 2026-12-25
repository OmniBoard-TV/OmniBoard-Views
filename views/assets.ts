import type { Desk } from '../src/types'
import { stat, distinct } from '../src/tools.ts'
import { assetStudio, inventory, states, stateOf } from './assets.studio.ts'

export default {
  inputs: ['交付批次', '目标数量'],
  defaults: ['', '10'],
  columns: ['素材名', '类型', '状态（入选 / 待选 / 补拍）', '备注'],
  choices: { '状态（入选 / 待选 / 补拍）': [...states] },
  samples: [
    ['雨夜街口', 'video', '入选', '开头'],
    ['车站全景', 'image', '补拍', '需要白天'],
    ['站台广播', 'audio', '待选', '待核对'],
  ],
  enhance: assetStudio,
  calculate(rows, [title, target]) {
    const { named, goal, gap, chosen, retakes } = inventory(rows, target)
    const issues = []
    if (!goal) issues.push('目标数量请填写正整数。')
    if (!named.length) issues.push('请填写素材名，或从画布选取素材。')
    else if (named.length < rows.length)
      issues.push(
        '缺少素材名：' + rows.flatMap(([name], i) => (name.trim() ? [] : [i + 1])).join('、') + ' 号。',
      )
    const types = distinct(named.map((r) => r[1]))
    const groups = ['入选', '补拍', '待选'].map((state) => {
      const items = rows.flatMap(([name, type, s, note], i) => {
        if (!name.trim() || stateOf(s) !== state) return []
        const detail = note.trim() || (state === '补拍' ? '待补充补拍要求' : '')
        return [
          String(i + 1).padStart(2, '0') +
            '　' +
            name.trim() +
            ' · ' +
            (type.trim() || '未分类') +
            (detail ? '　' + detail : ''),
        ]
      })
      return ['【' + state + (state === '补拍' ? '清单' : '') + ' · ' + items.length + '】', ...items].join(
        '\n',
      )
    })
    return {
      stats: [stat('入选', chosen), stat('缺口', goal ? gap : '—'), stat('补拍', retakes)],
      invalid: !!issues.length,
      output: [
        ...issues,
        title.trim() || '素材清点单',
        '目标 ' + (goal || '待设置') + '　入选 ' + chosen + '　缺口 ' + (goal ? gap : '—'),
        types.map((t) => t + ' × ' + named.filter((r) => r[1].trim() === t).length).join(' / '),
        '',
        groups.join('\n\n'),
      ].join('\n'),
    }
  },
} satisfies Desk
