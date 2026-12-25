import type { Desk } from '../src/types'
import { clock, time, stat, lines, num } from '../src/tools.ts'
export default {
  inputs: ['原片', '总时长（秒）'],
  defaults: ['', '60'],
  columns: ['入点（秒）', '出点（秒）', '问题', '重拍指令'],
  samples: [
    ['1.25', '4.8', '反光过亮', '压暗玻璃表面'],
    ['4.3', '6.7', '标题遮挡', '片名下移'],
    ['21', '23', '焦点跳动', '锁定焦点'],
  ],
  calculate(rows, [name, total]) {
    const intervals = rows
      .map(([a, b], i) => ({ start: +a, end: +b, i }))
      .filter(({ start, end, i }) => rows[i][0].trim() && start >= 0 && end > start && end <= num(total, 60))
      .sort((a, b) => a.start - b.start)
    const merged: { start: number; end: number }[] = []
    for (const cut of intervals) {
      const last = merged.at(-1)
      if (last && cut.start <= last.end) last.end = Math.max(last.end, cut.end)
      else merged.push({ start: cut.start, end: cut.end })
    }
    const valid = new Set(intervals.map((x) => x.i))
    const format = (v: number) => clock(v, true).replace(',', '.')
    const text = lines(
      rows,
      ([a, b, issue, action], i) =>
        (valid.has(i) ? format(+a) + ' → ' + format(+b) : '范围无效') + '　' + issue + ' / ' + action,
    )
    return {
      stats: [
        stat('净替换', time(merged.reduce((s, c) => s + c.end - c.start, 0))),
        stat('合并后', merged.length),
        stat('越界或无效', rows.length - valid.size),
      ],
      output: [name, text, '替换区间', ...merged.map((c) => format(c.start) + ' – ' + format(c.end))].join(
        '\n',
      ),
    }
  },
} satisfies Desk
