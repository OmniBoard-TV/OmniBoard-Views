import type { Desk, Row } from '../src/types'
import { clock, stat } from '../src/tools.ts'
import { pad } from '../src/studio.ts'
import { retakeStudio } from './retake.studio.ts'

// All boundaries and sums use integer milliseconds, including chained overlaps.
function milliseconds(input: string) {
  const text = input.trim().replace(',', '.')
  const parts = text.match(/^(?:(\d+):)?(\d+):([0-5]\d(?:\.\d{1,3})?)$/)
  const seconds =
    parts && (!parts[1] || +parts[2] < 60)
      ? +(parts[1] || 0) * 3600 + +parts[2] * 60 + +parts[3]
      : /^-?(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/.test(text)
        ? Number(text)
        : NaN
  return Math.abs(seconds) <= 1e6 ? Math.round(seconds * 1000) : NaN
}
export type Span = { start: number; end: number }
export type Analysis = ReturnType<typeof analyze>
const stamp = (ms: number) => clock(ms / 1000, true).replace(',', '.')
const length = (ms: number) => ms / 1000 + 's'
const interval = (cut: Span) => stamp(cut.start) + ' → ' + stamp(cut.end)
function validate(duration: number, start: number, end: number, blank: boolean) {
  if (!(duration > 0)) return '请填写有效的原片总时长'
  if (blank) return '尚未标记区间'
  if (!Number.isFinite(start)) return '请检查入点'
  if (!Number.isFinite(end)) return '请检查出点'
  if (start < 0 || end < 0) return '时间不能早于片头'
  if (end <= start) return '出点应晚于入点'
  if (end > duration) return '区间超出片尾'
  return ''
}
function analyze(rows: Row[], total: string) {
  const duration = milliseconds(total)
  const cuts = rows.map(([a, b], i) => {
    const start = milliseconds(a),
      end = milliseconds(b)
    const error = validate(duration, start, end, !a.trim() && !b.trim())
    return { start, end, i, error }
  })
  const ordered = cuts.filter((c) => !c.error).sort((a, b) => a.start - b.start)
  const merged: (Span & { sources: typeof cuts })[] = []
  let gross = 0
  for (const cut of ordered) {
    gross += cut.end - cut.start
    const last = merged.at(-1)
    if (last && cut.start <= last.end) {
      last.end = Math.max(last.end, cut.end)
      last.sources.push(cut)
    } else merged.push({ start: cut.start, end: cut.end, sources: [cut] })
  }
  const net = merged.reduce((sum, c) => sum + c.end - c.start, 0)
  return { duration, cuts, merged, net, gross, invalid: cuts.filter((c) => c.error), stamp, length }
}

export default {
  inputs: ['原片', '总时长（秒）'],
  defaults: ['', '60'],
  columns: ['入点（秒）', '出点（秒）', '问题', '重拍指令'],
  samples: [
    ['1.25', '4.8', '反光过亮', '压暗玻璃表面'],
    ['4.3', '6.7', '标题遮挡', '片名下移'],
    ['21', '23', '焦点跳动', '锁定焦点'],
  ],
  start(lines) {
    return lines.map((issue) => ['', '', issue, ''])
  },
  enhance(ctx) {
    retakeStudio(ctx, analyze(ctx.rows, ctx.values[1]))
  },
  calculate(rows, [name, total]) {
    const { duration, merged, net, gross, invalid } = analyze(rows, total)
    const output = ['重拍清单' + (name.trim() ? ' · ' + name.trim() : '')]
    if (!rows.length) output.push('请先添加一个区间')
    if (invalid.length)
      output.push(
        '待修正（未计入替换时长）',
        ...invalid.map((c) => '#' + pad(c.i + 1) + '　' + c.error + '　' + rows[c.i][2]),
      )
    if (duration > 0)
      output.push(
        '原片 ' +
          stamp(duration) +
          '　累计 ' +
          length(gross) +
          '　扣除重复 ' +
          length(gross - net) +
          '　净替换 ' +
          length(net),
      )
    for (const [i, group] of merged.entries()) {
      output.push(
        '',
        '替换区间 ' + pad(i + 1) + '　' + interval(group) + '　' + length(group.end - group.start),
      )
      for (const cut of group.sources) {
        const [, , issue, action] = rows[cut.i]
        output.push(
          '#' +
            pad(cut.i + 1) +
            '　' +
            interval(cut) +
            '　' +
            (issue.trim() || '未标注问题') +
            ' / ' +
            (action.trim() || '待补充重拍指令'),
        )
      }
    }
    return {
      stats: [
        stat('净替换', length(net)),
        stat('合并后', merged.length + ' 段'),
        stat('待修正', invalid.length),
      ],
      output: output.join('\n'),
      invalid: !!invalid.length || !rows.length,
    }
  },
} satisfies Desk
