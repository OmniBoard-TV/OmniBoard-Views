import type { Row, StudioContext } from '../src/types.ts'
import { button, el, icon, pad } from '../src/studio.ts'

export const columns = ['角色名', '造型与色板', '行为与性格', '标志道具']
const pencil = 'M4 16l-1 5 5-1L21 7l-4-4zM14 6l4 4'
const lens = 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6M7 10h6m-3-3v6'
const peers = new WeakMap<HTMLElement, Row>()
const palettes = new WeakMap<Row, { source: string; colors: Promise<string[]> }>()

// Sample the actual frame (not the entire contact sheet), from shadows through highlights.
async function sample(image: HTMLElement) {
  const local = image instanceof HTMLImageElement
  const photo = local ? image : new Image()
  if (!local) {
    const sheet = getComputedStyle(image).getPropertyValue('--sheet').trim()
    photo.src = sheet.replace(/^url\(["']?|["']?\)$/g, '')
  }
  await photo.decode()
  const n = local ? 1 : Number(image.style.getPropertyValue('--cells'))
  const frame = Number(image.dataset.frame ?? 0)
  const w = photo.naturalWidth / n,
    h = photo.naturalHeight / n
  const canvas = el('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(photo, (frame % n) * w, Math.floor(frame / n) * h, w, h, 0, 0, 64, 64)
  const pixels = ctx.getImageData(0, 0, 64, 64).data
  const tones: { light: number; color: string }[] = []
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 160) continue
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2]
    tones.push({
      light: r * 0.21 + g * 0.72 + b * 0.07,
      color: '#' + ((r << 16) + (g << 8) + b).toString(16).padStart(6, '0').toUpperCase(),
    })
  }
  if (!tones.length) return []
  tones.sort((a, b) => a.light - b.light)
  return [
    ...new Set([0.08, 0.38, 0.64, 0.82, 0.94, 0.985].map((t) => tones[Math.floor(t * tones.length)].color)),
  ]
}

function palette(ctx: StudioContext, image: HTMLElement) {
  const { rows, selected, signal, change, status } = ctx
  const row = rows[selected]
  const box = el('div', '', 'cast-palette')
  const source = image instanceof HTMLImageElement ? image.src : image.dataset.frame!
  if (palettes.get(row)?.source !== source) palettes.set(row, { source, colors: sample(image) })
  palettes
    .get(row)!
    .colors.then((colors) => {
      if (signal.aborted || !colors.length) return
      box.append(el('small', '画面取色'))
      for (const color of colors) {
        const included = row[1].toUpperCase().includes(color)
        const swatch = button('', () => {
          const text = (row[1].trimEnd() + ' ' + color).trim()
          if (text.length > 3500) return status('造型描述过长，请精简后再添加色号。')
          row[1] = text
          change()
          status('已把 ' + color + ' 加入造型与色板')
        })
        swatch.style.backgroundColor = color
        swatch.title = (included ? '已添加 ' : '加入造型与色板 ') + color
        swatch.setAttribute('aria-label', swatch.title)
        swatch.disabled = included
        if (included) swatch.append(icon('M5 12l4 4L19 6'))
        box.append(swatch)
      }
      box.append(el('small', '点击色块加入造型'))
    })
    .catch(() => {
      box.hidden = true
    })
  return box
}

function portrait(ctx: StudioContext, index: number, image?: HTMLElement) {
  const active = index === ctx.selected
  if (!image || image.classList.contains('empty-image')) {
    const empty = active
      ? button(
          '添加人物参考图',
          () => ctx.app.querySelector<HTMLInputElement>('.references input')!.click(),
          'M3 4h18v16H3zM4 17l5-5 4 4 3-3 5 5M8 9h.1',
        )
      : el('span', '暂无参考图')
    empty.className = 'cast-empty'
    return empty
  }
  const zoom = button('', () => setZoom(!enlarged))
  zoom.className = 'cast-photo'
  const caption = el('span', '', 'cast-lens')
  zoom.append(image, caption)
  let enlarged = false,
    x = 50,
    y = 50
  function pan(left: number, top: number) {
    x = Math.min(100, Math.max(0, left))
    y = Math.min(100, Math.max(0, top))
    image!.style.transformOrigin = x + '% ' + y + '%'
  }
  function setZoom(on: boolean) {
    enlarged = on
    zoom.setAttribute('aria-pressed', String(on))
    caption.replaceChildren(icon(lens), on ? '还原' : '放大')
    zoom.title = on ? '移动指针或用方向键查看局部，点击还原' : '点击放大 2 倍'
    zoom.setAttribute('aria-label', (on ? '还原' : '放大') + '角色 ' + pad(index + 1) + ' 参考图')
    if (!on) pan(image!.dataset.frame === '6' ? 70 : 50, 45)
  }
  zoom.onpointermove = (e) => {
    if (!enlarged) return
    const rect = zoom.getBoundingClientRect()
    pan((100 * (e.clientX - rect.left)) / rect.width, (100 * (e.clientY - rect.top)) / rect.height)
  }
  zoom.onkeydown = (e) => {
    if (!enlarged) return
    if (e.key === 'Escape') setZoom(false)
    else if (e.key === 'ArrowRight') pan(x + 10, y)
    else if (e.key === 'ArrowLeft') pan(x - 10, y)
    else if (e.key === 'ArrowUp') pan(x, y - 10)
    else if (e.key === 'ArrowDown') pan(x, y + 10)
    else return
    e.preventDefault()
  }
  setZoom(false)
  return zoom
}

export function castStudio(ctx: StudioContext) {
  const { app, root, controls, selected, rows, change, reference } = ctx
  const row = rows[selected]
  const sheet = root.querySelector<HTMLElement>('.sheet')!
  const notes = sheet.querySelector<HTMLElement>('.bio')!
  const original = sheet.querySelector<HTMLElement>('.illustration')!
  const lineup = root.querySelector<HTMLElement>('.lineup')!
  const people = root.querySelector<HTMLElement>('.people')!
  const [solo, both] = controls.querySelectorAll('button')
  const fields = app.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('#rows input,#rows textarea')
  const prompts = ['填写角色名', '发型、服装、主色和材质', '习惯动作或说话方式', '随身物件及佩戴位置']
  fields.forEach((input, j) => (input.placeholder = prompts[j]))
  function edit(j: number) {
    const b = button('', () => {
      if (app.classList.contains('focus')) app.querySelector<HTMLButtonElement>('#focus')!.click()
      fields[j].focus()
      fields[j].scrollIntoView({ block: 'center', inline: 'nearest' })
    })
    b.className = 'cast-edit'
    b.title = '编辑' + columns[j]
    b.setAttribute('aria-label', b.title)
    b.append(el('span', row[j].trim() || prompts[j]), icon(pencil))
    if (!row[j].trim()) b.classList.add('cast-missing')
    return b
  }
  const first = notes.querySelector('small')!
  first.textContent = '角色 ' + pad(selected + 1) + '  /  ' + pad(rows.length)
  const duplicate = rows.findIndex((r) => r !== row && r[0].trim() !== '' && r[0].trim() === row[0].trim())
  if (duplicate >= 0) first.append(el('b', '与 ' + pad(duplicate + 1) + ' 重名'))
  notes.querySelector('h3')!.replaceChildren(edit(0))
  notes
    .querySelectorAll('.part')
    .forEach((part, j) => part.replaceChildren(el('small', columns[j + 1]), edit(j + 1)))
  if (!original.classList.contains('empty-image')) notes.append(palette(ctx, original))
  sheet.prepend(portrait(ctx, selected, original))
  if (original.classList.contains('empty-image')) original.remove()
  let peer = peers.get(root)
  if (!peer || !rows.includes(peer) || peer === row) peer = rows.find((r) => r !== row)
  function compare(other: Row) {
    peers.set(root, other)
    const index = rows.indexOf(other)
    const picker = el('select')
    picker.setAttribute('aria-label', '对照对象')
    rows.forEach((r, i) => {
      if (i !== selected) picker.add(new Option(pad(i + 1) + ' · ' + (r[0] || '未命名角色'), String(i)))
    })
    picker.value = String(index)
    picker.onchange = () => {
      peer = rows[Number(picker.value)]
      compare(peer)
      lineup.querySelector('select')!.focus()
    }
    const current = el('div', '', 'cast-current')
    current.append(el('small', '正在编辑'), edit(0))
    const target = el('div', '', 'cast-current')
    target.append(el('small', '对照'), picker)
    lineup.replaceChildren(
      current,
      target,
      portrait(ctx, selected, reference(selected)),
      portrait(ctx, index, reference(index)),
    )
    for (let j = 1; j < columns.length; j++) {
      const left = el('div', '', 'cast-cell'),
        right = el('div', '', 'cast-cell')
      left.append(el('small', columns[j]), edit(j))
      const same = !!other[j].trim() && other[j].trim() === row[j].trim()
      const take = button(same ? '已一致' : row[j].trim() ? '← 替换' : '← 填入', () => {
        row[j] = other[j]
        change()
        ctx.status('已复用' + columns[j] + '，可撤销')
      })
      take.setAttribute('aria-label', '复用' + columns[j])
      take.title = '将右侧' + columns[j] + '用于当前角色'
      take.disabled = same || !other[j].trim()
      right.append(el('span', other[j] || '未填写'), take)
      lineup.append(left, right)
    }
  }
  function show(wide: boolean) {
    const split = wide && !!peer
    root.dataset.compare = String(split)
    if (split && peer) compare(peer)
    else lineup.replaceChildren()
    solo.setAttribute('aria-pressed', String(!split))
    both.setAttribute('aria-pressed', String(split))
    sheet.hidden = people.hidden = split
    lineup.hidden = !split
  }
  both.disabled = !peer
  both.title = peer ? '并排核对两位角色的造型、行为和道具' : '添加第二个角色后可对照'
  solo.onclick = () => show(false)
  both.onclick = () => show(true)
  show(root.dataset.compare === 'true')
}
