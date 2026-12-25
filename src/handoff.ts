import { button, el, svgButtons } from './studio.ts'
import type { Desk, Row } from './types'

export function readDraft(text: string, desk: Desk) {
  const d = JSON.parse(text)
  const strings = (r: unknown, n: number) =>
    Array.isArray(r) && r.length === n && r.every((s) => typeof s === 'string')
  if (
    !strings(d.values, desk.inputs.length) ||
    !Array.isArray(d.rows) ||
    d.rows.length > 120 ||
    !d.rows.every((r: unknown) => strings(r, desk.columns.length))
  )
    throw Error('无效的草稿结构')
  return d as { values: string[]; rows: Row[]; samples?: (number | null)[] }
}
export const canDownload = () =>
  !window.omni && (window.top === window || window.name === 'omni-local-review')

export function download(name: string, text: string) {
  const a = el('a')
  a.download = name
  const type = name.endsWith('.json')
    ? 'application/json'
    : name.endsWith('.csv')
      ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8'
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
export function handoff(
  app: HTMLElement,
  name: string,
  result: ReturnType<Desk['calculate']>,
  file: string,
  allowDownload: boolean,
) {
  const modal = el('dialog', '', 'handoff')
  modal.setAttribute('aria-label', '交付预览')
  const top = el('div', '', 'bar'),
    nav = el('nav')
  const close = button('', () => modal.close(), 'M6 6l12 12M6 18L18 6')
  close.setAttribute('aria-label', '关闭交付预览')
  top.append(el('h2', name + ' · 交付预览'), close)
  const note = el(
    'small',
    result.invalid
      ? '请先修正以下问题，再交付。'
      : result.stats.map((x) => x.label + ' ' + x.value).join('　'),
  )
  const area = el('textarea')
  area.value = result.output
  area.readOnly = true
  area.setAttribute('aria-label', '输出全文')
  const feedback = el('small', result.output.length + ' 字符')
  feedback.setAttribute('role', 'status')
  const copy = button(
    '复制全文',
    async () => {
      area.select()
      try {
        await navigator.clipboard.writeText(area.value)
        feedback.textContent = '已复制'
      } catch {
        feedback.textContent = document.execCommand('copy') ? '已复制' : '已全选，按 Ctrl+C 复制'
      }
    },
    svgButtons.copy,
  )
  nav.append(feedback)
  if (allowDownload && !result.invalid && area.value.trim())
    nav.append(button('导出 ' + file, () => download(file, area.value), 'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5'))
  nav.append(copy)
  modal.append(top, note, area, nav)
  modal.onclose = () => modal.remove()
  app.append(modal)
  modal.showModal()
}
