import type { Row } from './types'
import { el, button } from './studio'
export type Reference = (index: number) => HTMLImageElement | undefined
export function references(
  id: string,
  host: HTMLElement,
  notify: (message: string) => void,
  repaint: () => void,
) {
  const previews = new Map<Row, string>()
  const shared: Row = []
  const key = (row: Row) => (id === 'social' ? shared : row)
  const input = el('input')
  input.type = 'file'
  input.accept = 'image/png,image/jpeg,image/webp'
  input.hidden = true
  const choose = button('选参考图', () => input.click())
  const clear = button('移除', () => {
    if (current) {
      discard(key(current))
      repaint()
    }
  })
  const label = el('small', '参考图仅用于本次预览，不上传，不存入草稿。')
  host.append(input, choose, clear, label)
  let current: Row | undefined
  function discard(row: Row) {
    const url = previews.get(row)
    if (url) URL.revokeObjectURL(url)
    previews.delete(row)
  }
  input.onchange = async () => {
    const row = current,
      file = input.files?.[0]
    input.value = ''
    if (!row || !file) return
    if (file.size > 12 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
      return notify('请选择 12 MB 以内的 PNG、JPEG 或 WebP 图片。')
    const url = URL.createObjectURL(file)
    const test = new Image()
    test.src = url
    try {
      await test.decode()
    } catch {
      URL.revokeObjectURL(url)
      notify('图片无法读取，请更换文件。')
      return
    }
    if (row !== current) {
      URL.revokeObjectURL(url)
      return
    }
    discard(key(row))
    previews.set(key(row), url)
    repaint()
  }
  return (rows: Row[], selected: number): Reference => {
    current = rows[selected]
    for (const row of previews.keys()) if (row !== shared && !rows.includes(row)) discard(row)
    host.hidden =
      !current ||
      ![
        'code-film',
        'product',
        'storyboard',
        'trailer',
        'subtitle',
        'social',
        'campaign',
        'cast',
        'comic',
        'continuity',
      ].includes(id)
    clear.hidden = !current || !previews.has(key(current))
    label.hidden = clear.hidden
    choose.textContent = clear.hidden ? '选参考图' : '更换参考图'
    return (i: number) => {
      const src = previews.get(key(rows[i]))
      if (!src) return
      const img = el('img', '', 'illustration reference')
      img.src = src
      img.alt = '本机参考图'
      img.draggable = false
      return img
    }
  }
}
