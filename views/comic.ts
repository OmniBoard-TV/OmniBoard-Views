import type { Desk } from '../src/types'
import { stat } from '../src/tools.ts'
import { comicStudio, dialogueLimit, folio, isWide } from './comic.studio.ts'

export default {
  inputs: ['章节', '每格对白上限'],
  defaults: ['', '24'],
  columns: ['页码', '画格动作', '对白', '版式（宽 / 窄）'],
  samples: [
    ['1', '废弃车站的傍晚', '', '宽'],
    ['1', '女孩低头看表', '晚了三分钟。', '窄'],
    ['1', '时针突然逆转', '等等。', '窄'],
    ['2', '列车从雾中驶出', '', '宽'],
  ],
  start: (source) => source.map((line) => ['1', line, '', '宽']),
  enhance: comicStudio,
  calculate(rows, [title, size]) {
    const pages = folio(rows)
    const limit = dialogueLimit(size)
    let dense = 0,
      index = 0
    const blanks: number[] = []
    const script = pages.map(([page, indices]) => {
      const panels = indices.map((i) => {
        const [, action, speech] = rows[i]
        index++
        if (!action.trim() && !speech.trim()) blanks.push(index)
        const warning = Array.from(speech).length > limit
        if (warning) dense++
        return (
          'P' +
          page +
          ' #' +
          index +
          ' ' +
          (isWide(rows[i]) ? '宽' : '窄') +
          ' ' +
          (action.trim() || (speech.trim() ? '' : '[空画格]')) +
          (speech ? '「' + speech + '」' : '') +
          (warning ? ' [建议拆格]' : '')
        )
      })
      return '第 ' + page + ' 页 · ' + indices.length + ' 格\n' + panels.join('\n')
    })
    const issue = !rows.length
      ? '请先添加画格。'
      : blanks.length
        ? '请补充动作或对白，或删除空画格 #' + blanks.join('、#') + '。'
        : ''
    return {
      stats: [stat('页数', pages.length), stat('画格', rows.length), stat('对白超限', dense)],
      invalid: Boolean(issue),
      output: [issue, title.trim(), ...script].filter(Boolean).join('\n\n'),
    }
  },
} satisfies Desk
