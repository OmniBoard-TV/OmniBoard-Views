import { sampleFrame, sheetFor } from './media'
import type { Row } from './types'
import { el, button } from './studio'
export type Reference = (index: number) => HTMLElement | undefined
export function references(
  id: string,
  host: HTMLElement,
  notify: (message: string) => void,
  repaint: () => void,
  files: WeakMap<Row, File>,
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
      files.delete(key(current))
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
  let sequence = 0
  async function load(file?: File) {
    const row = current,
      ticket = ++sequence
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
    if (row !== current || ticket !== sequence) {
      URL.revokeObjectURL(url)
      return
    }
    discard(key(row))
    files.set(key(row), file)
    previews.set(key(row), url)
    repaint()
  }
  input.onchange = () => {
    void load(input.files?.[0])
    input.value = ''
  }
  choose.title = '选择或拖入 PNG、JPEG、WebP，最大 12 MB'
  host.ondragover = (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    host.classList.add('receiving')
  }
  host.ondragleave = (e) => {
    if (!(e.relatedTarget instanceof Node && host.contains(e.relatedTarget)))
      host.classList.remove('receiving')
  }
  host.ondrop = (e) => {
    e.preventDefault()
    host.classList.remove('receiving')
    if (e.dataTransfer?.files.length !== 1) return notify('请一次拖入一张参考图。')
    void load(e.dataTransfer.files[0])
  }
  return (rows: Row[], selected: number, frames: WeakMap<Row, number>): Reference => {
    current = rows[selected]
    for (const row of previews.keys()) if (row !== shared && !rows.includes(row)) discard(row)
    // A removed shot can still be in the undo history. Keep only its File until it is restored.
    for (const row of rows) {
      const id = key(row),
        file = files.get(id)
      if (file && !previews.has(id)) previews.set(id, URL.createObjectURL(file))
    }
    host.hidden = !current || (id !== 'code-film' && !sheetFor(id))
    clear.hidden = !current || !previews.has(key(current))
    label.hidden = clear.hidden
    choose.textContent = clear.hidden ? '选参考图' : '更换参考图'
    return (i: number) => {
      const src = previews.get(key(rows[i]))
      if (!src) return sampleFrame(id, frames.get(rows[id === 'social' ? 0 : i]) ?? -1)
      const img = el('img', '', 'illustration reference')
      img.src = src
      img.alt = '本机参考图'
      img.draggable = false
      return img
    }
  }
}
