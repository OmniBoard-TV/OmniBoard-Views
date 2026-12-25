import type { Desk, Row } from '../src/types'
import { stat } from '../src/tools.ts'

export const checks = ['光线', '道具位置', '服化']
export function changes(a: Row, b: Row) {
  return checks.map((_, j) => a[j + 1].trim() !== b[j + 1].trim())
}

// Handoffs follow shoot order, independently of any pair pinned in the monitor.
export function sequence(rows: Row[]) {
  const last = new Map<string, number>()
  const records = rows.map((row, i) => {
    const scene = row[0].trim()
    const previous = last.get(scene)
    if (scene) last.set(scene, i)
    const diff = previous === undefined ? [] : changes(rows[previous], row)
    const missing = row.some((v) => !v.trim())
    return { scene, previous, diff, missing }
  })
  return { records, scenes: last.size }
}

export default {
  inputs: ['片名', '场记'],
  defaults: ['末班渡轮', ''],
  columns: ['场景名', '光线 / 时间', '道具位置', '服化状态'],
  samples: [
    ['书房', '斜阳穿过百叶窗', '信封在桌面右边', '空镜，无人物'],
    ['雨巷', '夜景 · 街灯', '一把黄伞', '深色长外套'],
    ['书房', '斜阳穿过百叶窗', '信封在桌面左边', '空镜，无人物'],
  ],
  file: '接戏核对单.txt',
  calculate(rows, [title, owner]) {
    const { records, scenes } = sequence(rows)
    const issues = records.filter((r) => r.diff.some(Boolean)).length
    const short = records.filter((r) => r.missing).length
    const value = (s: string) => s.trim() || '待补录'
    const text = records.map(({ scene, previous, diff }, i) => {
      const notes = checks.map((name, j) => {
        const before = previous !== undefined && diff[j] ? value(rows[previous][j + 1]) + ' → ' : ''
        return '  ' + (before ? '△ ' : '') + name + '　' + before + value(rows[i][j + 1])
      })
      const status =
        previous === undefined
          ? ''
          : '  /  对照 #' + (previous + 1) + (diff.some(Boolean) ? ' · 需核对' : ' · 无记录差异')
      return ['#' + (i + 1) + '  ' + (scene || '未命名场景') + status, ...notes].join('\n')
    })
    const blank = !rows.some((row) => row.some((v) => v.trim()))
    return {
      stats: [stat('场景', scenes), stat('记录', rows.length), stat('需核对', issues), stat('待补录', short)],
      invalid: blank,
      output: blank
        ? '填写场景名和现场记录后即可导出核对单。'
        : [
            (title.trim() || '未命名影片') +
              '  /  接戏核对单' +
              (owner.trim() ? '  /  场记 ' + owner.trim() : ''),
            '同场按相邻记录核对　' + issues + ' 条需核对 · ' + short + ' 条待补录',
            '',
            ...text.flatMap((block) => [block, '']),
          ]
            .join('\n')
            .trim(),
    }
  },
} satisfies Desk
