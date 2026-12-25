import type { Row, StudioContext } from '../src/types'
import { button, el } from '../src/studio.ts'
import { canDownload } from '../src/handoff.ts'
import { round } from '../src/tools.ts'

export const margin = 10
const clamp = (n: number, max = 100) => Math.min(max, Math.max(0, n))
const dimension = (s: string) => (/^\d+$/.test(s.trim()) && +s > 0 && +s <= 1e6 ? +s : 0)
const coordinate = (s: string) => (/^\d*\.?\d+$/.test(s.trim()) && +s <= 100 ? +s : NaN)

// Pixel rounding happens once, before positioning, so the preview, inspection and PNG agree.
export function adapt(rows: Row[], values: string[]) {
  const w = dimension(values[0]),
    h = dimension(values[1])
  const x = coordinate(values[2]),
    y = coordinate(values[3])
  const error =
    !w || !h
      ? '请填写原片宽高（1–1000000 的整数）'
      : !Number.isFinite(x + y)
        ? '焦点 X、Y 须在 0–100% 之间'
        : ''
  function project(width: number, height: number) {
    if (error || !width || !height) return
    const cw = Math.max(1, Math.round(Math.min(w, (h * width) / height)))
    const ch = Math.max(1, Math.round(Math.min(h, (w * height) / width)))
    const left = clamp(Math.round((w * x) / 100 - cw / 2), w - cw)
    const top = clamp(Math.round((h * y) / 100 - ch / 2), h - ch)
    const fx = (w * x - left * 100) / cw,
      fy = (h * y - top * 100) / ch
    const safe = Math.min(fx, 100 - fx, fy, 100 - fy) >= margin
    const factor = Math.max(width / cw, height / ch)
    const scale =
      factor === 1 && width === cw && height === ch
        ? '原尺寸'
        : (factor > 1
            ? '放大至 ' + Math.round(factor * 100)
            : '缩小至 ' + Math.max(1, Math.round(factor * 100))) + '%'
    return { cw, ch, left, top, safe, scale, percent: round((100 * cw * ch) / w / h) }
  }
  const versions = rows.map(([label, rw, rh]) => {
    const width = dimension(rw),
      height = dimension(rh)
    return { name: label.trim().replace(/\s+/g, ' '), width, height, crop: project(width, height) }
  })
  return { w, h, x, y, error, versions }
}
type Version = ReturnType<typeof adapt>['versions'][number]

export const presets = [
  ['9:16', '竖屏短视频', '1080', '1920'],
  ['1:1', '方形封面', '1080', '1080'],
  ['16:9', '横版正片', '1920', '1080'],
  ['4:5', '竖版封面', '1080', '1350'],
]

function edit(ctx: StudioContext, versions: Version[]) {
  const { app, rows, selected, change, signal } = ctx
  const row = rows[selected]
  const options = el('div', '', 'aspect-presets')
  for (const [ratio, name, w, h] of presets) {
    const pick = button(ratio, () => {
      if (!row[0].trim() || presets.some(([, label]) => row[0] === label)) row[0] = name
      row[1] = w
      row[2] = h
      change()
      app
        .querySelector<HTMLButtonElement>('.aspect-presets [aria-pressed=true]')
        ?.focus({ preventScroll: true })
    })
    pick.title = name + ' · ' + w + '×' + h
    pick.setAttribute('aria-pressed', String(row[1] === w && row[2] === h))
    options.append(pick)
  }
  app.querySelector('.cells')!.append(options)
  signal.addEventListener('abort', () => options.remove(), { once: true })
  app.querySelectorAll('#list .item-label small').forEach((node, i) => {
    const { width, height } = versions[i]
    node.textContent = width && height ? width + ' × ' + height + ' px' : '待选尺寸'
  })
}

function saveImage(img: HTMLImageElement, { width, height, crop }: Version, ctx: StudioContext) {
  if (!crop) return
  if (width > 16384 || height > 16384 || width * height > 32e6)
    return ctx.status('PNG 最长边 16384 px，最多 3200 万像素')
  const canvas = el('canvas')
  canvas.width = width
  canvas.height = height
  const draw = canvas.getContext('2d')
  if (!draw) return ctx.status('无法创建画布，请减小目标尺寸')
  draw.imageSmoothingQuality = 'high'
  draw.drawImage(img, crop.left, crop.top, crop.cw, crop.ch, 0, 0, width, height)
  canvas.toBlob((blob) => {
    if (!blob) return ctx.status('PNG 编码失败，请减小尺寸后重试')
    const a = el('a')
    a.download = `crop-${ctx.selected + 1}-${width}x${height}.png`
    a.href = URL.createObjectURL(blob)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }, 'image/png')
}

function source(ctx: StudioContext, image: HTMLElement | undefined, model: ReturnType<typeof adapt>) {
  const { values, change, signal, selected } = ctx
  const bar = el('div', '', 'crop-source')
  const { w, h, versions } = model
  const label = el('small', (image ? '示例' : '原片') + (w && h ? '　' + w + ' × ' + h : ''))
  bar.append(label)
  if (!(image instanceof HTMLImageElement))
    bar.append(el('small', image ? '拖动焦点 · 方向键微调' : '在编辑区选参考图', 'crop-hint'))
  if (image instanceof HTMLImageElement) {
    label.textContent = '读取参考图…'
    const ready = () => {
      const width = image.naturalWidth,
        height = image.naturalHeight
      const aligned = width === w && height === h
      label.textContent = '参考图　' + width + ' × ' + height
      if (!aligned) {
        bar.classList.add('attention')
        label.textContent += ' · 与原片不符'
        bar.append(
          button('匹配原片尺寸', () => {
            values[0] = String(width)
            values[1] = String(height)
            change()
          }),
        )
      } else if (canDownload() && versions[selected].crop) {
        const save = button(
          '下载当前 PNG',
          () => saveImage(image, versions[selected], ctx),
          'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
        )
        bar.append(save)
      }
    }
    if (image.complete && image.naturalWidth) ready()
    else image.addEventListener('load', ready, { signal, once: true })
  }
  return bar
}

export function enhance(ctx: StudioContext) {
  const { root, controls, app, rows, values, selected, change, select, reference } = ctx
  const model = adapt(rows, values)
  const { w, h, versions } = model
  edit(ctx, versions)
  const board = el('div', '', 'crop-board')
  const work = el('div', '', 'crop-work'),
    stage = el('div', '', 'crop-stage')
  const frame = el('button', '', 'frame'),
    crop = el('span', '', 'crop')
  const marker = el('span', '', 'focal-point'),
    safe = el('span', '', 'safe-guide')
  safe.style.inset = margin + '%'
  crop.append(safe)
  const image = reference(0)
  const blank = () => el('span', '', 'illustration crop-placeholder')
  frame.append(image ?? blank(), crop, marker)
  frame.setAttribute('aria-label', '调整取景焦点，也可使用方向键')
  frame.title = '点按或拖动定位 · 方向键微调 1%，Shift 加速 · Esc 取消拖动'
  frame.style.setProperty('--aspect', String(w && h ? w / h : 16 / 9))
  frame.disabled = !w || !h
  const info = source(ctx, image, model)
  const position = el('output')
  position.setAttribute('aria-label', '原片焦点')
  info.append(position)
  const readout = el('div', '', 'crop-readout')
  readout.setAttribute('role', 'status')
  stage.append(frame)
  work.append(info, stage, readout)
  const versionsList = el('div', '', 'people')
  const cards = versions.map(({ name, width, height }, i) => {
    const card = button('', () => {
      select(i)
      root.querySelector<HTMLButtonElement>('.people [aria-pressed=true]')?.focus({ preventScroll: true })
    })
    card.setAttribute('aria-pressed', String(i === selected))
    const holder = el('span', '', 'output-frame'),
      mini = el('span', '', 'rendition')
    const shot = reference(0) ?? blank()
    mini.append(shot)
    mini.style.setProperty('--aspect', String(width && height ? width / height : 1))
    holder.append(mini)
    const caption = el('span', '', 'crop-caption')
    const badge = el('small')
    caption.append(
      el('strong', name || '未命名画幅'),
      el('small', width && height ? width + ' × ' + height : '待选尺寸'),
      badge,
    )
    card.append(holder, caption)
    versionsList.append(card)
    return { shot, mini, badge }
  })
  board.append(work, versionsList)
  root.replaceChildren(board)
  const active = versionsList.children[selected] as HTMLElement
  versionsList.scrollTop = active.offsetTop - (versionsList.clientHeight - active.offsetHeight) / 2
  versionsList.scrollLeft = active.offsetLeft - (versionsList.clientWidth - active.offsetWidth) / 2
  const guide = button(
    '安全区 ' + margin + '%',
    () => {
      root.classList.toggle('guide-off')
      guide.setAttribute('aria-pressed', String(!root.classList.contains('guide-off')))
    },
    'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M7 7h10v10H7z',
  )
  guide.title = '显示四边内缩 ' + margin + '% 的参考线，仅检查焦点位置'
  guide.setAttribute('aria-pressed', String(!root.classList.contains('guide-off')))
  const center = button(
    '焦点居中',
    () => commit(50, 50),
    'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  )
  controls.replaceChildren(guide, center)
  const inputs = app.querySelectorAll<HTMLInputElement>('.fields input')
  const riskCount = app.querySelector('.stats > div:last-child b')!
  function paint(state: typeof model) {
    const { x, y, versions, error } = state
    const current = versions[selected].crop
    riskCount.textContent = String(versions.filter((v) => v.crop && !v.crop.safe).length)
    position.textContent = error ? '' : `X ${x}%　Y ${y}%`
    marker.hidden = !!error
    marker.style.left = x + '%'
    marker.style.top = y + '%'
    crop.hidden = !current
    cards.forEach(({ shot, mini, badge }, i) => {
      const box = versions[i].crop
      mini.hidden = !box
      badge.classList.toggle('attention', !!box && !box.safe)
      badge.textContent = !box ? '待完善' : box.safe ? '保留 ' + box.percent + '%' : '焦点靠边'
      if (!box) return
      Object.assign(shot.style, {
        width: (100 * w) / box.cw + '%',
        height: (100 * h) / box.ch + '%',
        left: (-100 * box.left) / box.cw + '%',
        top: (-100 * box.top) / box.ch + '%',
      })
    })
    readout.classList.toggle('attention', !current || !current.safe)
    if (!current) {
      readout.textContent = error || '选择画幅预设，或填写目标宽高（正整数）'
      return
    }
    const { left, top, cw, ch, safe, scale } = current
    Object.assign(crop.style, {
      left: (100 * left) / w + '%',
      top: (100 * top) / h + '%',
      width: (100 * cw) / w + '%',
      height: (100 * ch) / h + '%',
    })
    frame.classList.toggle('at-edge', !safe)
    readout.replaceChildren(
      el('b', `裁切 ${cw} × ${ch}`),
      el('span', `左 ${left}　上 ${top} px`),
      el('span', scale),
      el('strong', safe ? '焦点安全' : '焦点靠边'),
    )
  }
  paint(model)
  function commit(x: number, y: number) {
    values[2] = String(x)
    values[3] = String(y)
    change()
    root.querySelector<HTMLButtonElement>('.frame')?.focus({ preventScroll: true })
  }
  let dragging: number | undefined
  function point(e: PointerEvent) {
    const rect = frame.getBoundingClientRect()
    return [
      round(clamp((100 * (e.clientX - rect.left)) / rect.width)),
      round(clamp((100 * (e.clientY - rect.top)) / rect.height)),
    ] as const
  }
  function move(e: PointerEvent) {
    if (dragging !== e.pointerId) return
    const [x, y] = point(e)
    inputs[2].value = String(x)
    inputs[3].value = String(y)
    paint(adapt(rows, [values[0], values[1], String(x), String(y)]))
  }
  function cancel() {
    if (dragging === undefined) return
    dragging = undefined
    inputs[2].value = values[2]
    inputs[3].value = values[3]
    paint(model)
  }
  frame.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    dragging = e.pointerId
    frame.setPointerCapture(e.pointerId)
    move(e)
  }
  frame.onpointermove = move
  frame.onlostpointercapture = frame.onpointercancel = cancel
  frame.onpointerup = (e) => {
    if (dragging !== e.pointerId) return
    dragging = undefined
    commit(...point(e))
  }
  frame.onkeydown = (e) => {
    if (dragging !== undefined) {
      if (e.key === 'Escape') {
        e.preventDefault()
        cancel()
      }
      return
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(e.key)) return
    e.preventDefault()
    if (e.key === 'Home') return commit(50, 50)
    const delta = (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) * (e.shiftKey ? 5 : 1)
    const horizontal = e.key === 'ArrowLeft' || e.key === 'ArrowRight'
    const x = Number.isFinite(model.x) ? model.x : 50,
      y = Number.isFinite(model.y) ? model.y : 50
    commit(round(clamp(x + (horizontal ? delta : 0))), round(clamp(y + (horizontal ? 0 : delta))))
  }
}
