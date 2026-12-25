import type { Row, Summary } from './types'
export function stat(label: string, value: string | number, progress?: number): Summary {
  return { label, value: String(value), progress }
}
export const num = (s: string, fallback = 0) =>
  Number.isFinite(Number(s)) && +s > 0 ? Math.min(+s, 1e6) : fallback
export const round = (n: number) => Number(n.toFixed(2))
export const time = (n: number) => round(n) + 's'
export function clock(n: number, ms = false) {
  const v = Math.round(1000 * Math.max(n, 0))
  const pair = (x: number) => String(Math.floor(x)).padStart(2, '0')
  return (
    pair(v / 3600000) +
    ':' +
    pair((v / 60000) % 60) +
    ':' +
    pair((v / 1000) % 60) +
    (ms ? ',' + String(v % 1000).padStart(3, '0') : '')
  )
}
export const lines = (rows: Row[], fn: (r: Row, i: number) => string) => rows.map(fn).join('\n')
export function timed(
  rows: Row[],
  duration: (r: Row, i: number) => number,
  describe: (r: Row, i: number) => string,
) {
  let total = 0
  const segments = rows.map((r, i) => ({ label: String(i + 1).padStart(2, '0'), weight: duration(r, i) }))
  const output = lines(rows, (r, i) => {
    const start = total
    total += segments[i].weight
    return time(start) + ' → ' + time(total) + '　' + describe(r, i)
  })
  return { total, segments, output }
}
export const distinct = (values: string[]) => [...new Set(values.map((s) => s.trim()).filter(Boolean))]
