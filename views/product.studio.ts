import type { StudioContext } from '../src/types'
import { button, el, icon, pad, svgButtons } from '../src/studio.ts'

const lights = [
  [
    '侧逆光',
    'contrast(1.12) saturate(1.08)',
    'linear-gradient(115deg, #130c0744 8%, transparent 50%, #ffd99a40 100%)',
  ],
  [
    '柔光',
    'contrast(.82) brightness(1.13)',
    'radial-gradient(ellipse at 45% 20%, #fff2dd30, transparent 75%)',
  ],
  ['硬光', 'contrast(1.38)', 'linear-gradient(55deg, #05031144 22%, transparent 45%)'],
  ['冷调光', 'saturate(.64) contrast(1.05)', 'linear-gradient(155deg, #9bcfff45, #16366425)'],
] as const

// Match standalone lighting cues only. Preserve camera instructions and custom prose.
function lightOf(text: string) {
  const cues = text.split(/[，,、]/).map((s) => s.trim())
  return lights.find(([name]) => cues.includes(name))
}
function withLight(text: string, light: string) {
  const old = lightOf(text)
  if (!old) return text.trim() ? text + '，' + light : light
  return text
    .split(/([，,、])/)
    .map((s) => (s.trim() === old[0] ? s.replace(old[0], light) : s))
    .join('')
}

function reuse({ app, rows, selected, change, status, signal }: StudioContext) {
  const source = rows[selected][2]
  const cue = lightOf(source)
  const modal = el('dialog', '', 'product-reuse')
  modal.setAttribute('aria-label', '复用布景')
  const mode = el('select')
  mode.setAttribute('aria-label', '复用范围')
  if (cue) mode.add(new Option('只换光线 · 保留机位', 'light'))
  mode.add(new Option('覆盖机位与光线', 'both'))
  const targets = el('div', '', 'product-targets')
  const all = el('input')
  all.type = 'checkbox'
  const heading = el('label', '全选可更改的镜头')
  heading.prepend(all)
  const nav = el('nav')
  const apply = button('', () => {
    const picked = options.filter((o) => o.check.checked && !o.check.disabled)
    for (const o of picked) o.row[2] = o.next
    modal.close()
    change()
    status('已更新 ' + picked.length + ' 个镜头 · 可撤销')
  })
  nav.append(
    button('取消', () => modal.close()),
    apply,
  )
  const options = rows.flatMap((row, i) => {
    if (i === selected) return []
    const check = el('input')
    check.type = 'checkbox'
    check.onchange = count
    const label = el('label'),
      description = el('span'),
      preview = el('small')
    description.append(el('b', pad(i + 1) + '　' + (row[0] || '未命名卖点')), preview)
    label.append(check, description)
    targets.append(label)
    return [{ row, check, preview, next: '' }]
  })
  function count() {
    const available = options.filter((o) => !o.check.disabled)
    const n = available.filter((o) => o.check.checked).length
    all.disabled = !available.length
    all.checked = !!n && n === available.length
    all.indeterminate = !!n && !all.checked
    apply.disabled = !n
    apply.textContent = '应用到 ' + n + ' 个镜头'
  }
  all.onchange = () => {
    for (const o of options) o.check.checked = all.checked && !o.check.disabled
    count()
  }
  function refresh() {
    for (const o of options) {
      const current = o.row[2]
      o.next = cue && mode.value === 'light' ? withLight(current, cue[0]) : source
      o.check.disabled = current === o.next || o.next.length > 3500
      if (o.check.disabled) o.check.checked = false
      o.preview.textContent = o.check.disabled
        ? current === o.next
          ? '布景相同'
          : '超出字数限制'
        : (current || '未填写') + ' → ' + o.next
    }
    count()
  }
  mode.onchange = refresh
  refresh()
  modal.append(el('h2', '复用布景 · 镜头 ' + pad(selected + 1)), el('p', source), mode, heading, targets, nav)
  modal.onclose = () => modal.remove()
  signal.addEventListener('abort', () => modal.remove(), { once: true })
  app.append(modal)
  modal.showModal()
}

export function product(ctx: StudioContext) {
  const { app, root, controls, rows, selected, change, signal, select, status } = ctx
  const row = rows[selected]
  const stage = root.querySelector<HTMLElement>('.stage')!
  const comp = stage.querySelector<HTMLElement>('.composition')!
  const zoom = controls.querySelector('button')!
  const exposure = controls.querySelector('input')!
  const reset = button('', () => {
    exposure.value = '100'
    adjust()
  })
  reset.title = '恢复预览亮度'
  function adjust() {
    root.dataset.brightness = exposure.value
    stage.style.setProperty('--exposure', exposure.value + '%')
    reset.textContent = exposure.value + '%'
    reset.setAttribute('aria-label', '恢复亮度，当前 ' + exposure.value + '%')
  }
  exposure.value = root.dataset.brightness || '100'
  exposure.oninput = adjust
  adjust()
  const dimmer = el('div', '', 'product-dimmer')
  dimmer.append(controls.querySelector('svg')!, exposure, reset)
  zoom.prepend(icon('M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M7 10h6M10 7v6'))
  const grid = button(
    '构图线',
    () => grid.setAttribute('aria-pressed', String(root.classList.toggle('guides'))),
    'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
  )
  grid.setAttribute('aria-pressed', String(root.classList.contains('guides')))
  const compare = button(
    '原图对比',
    () => {
      root.classList.toggle('product-compare')
      sync()
    },
    'M12 2v20M9 5H3v14h6M15 5h6v14h-6',
  )
  controls.replaceChildren(zoom, grid, compare, dimmer)
  const before = el('div', '', 'product-before')
  before.setAttribute('aria-hidden', 'true')
  const split = el('input')
  split.type = 'range'
  split.min = '0'
  split.max = '100'
  split.value = root.dataset.split || '50'
  split.setAttribute('aria-label', '原图对比分界线')
  function move() {
    root.dataset.split = split.value
    stage.style.setProperty('--split', split.value + '%')
  }
  split.oninput = move
  move()
  const divider = el('div', '', 'product-divider')
  divider.append(icon('M9 7l-5 5 5 5M15 7l5 5-5 5'))
  const left = el('span', '原图', 'product-original')
  const right = el('span', '光感示意', 'product-processed')
  const overlay = el('div', '', 'product-wipe')
  overlay.append(before, divider, left, right, split)
  const upload = button(
    '选择商品图',
    () => app.querySelector<HTMLInputElement>('.references input')!.click(),
    'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M15 8h.1',
  )
  upload.className = 'product-upload'
  const edit = button('', () => select(active))
  edit.className = 'product-edit'
  stage.append(overlay, upload, edit)
  const presets = el('div', '', 'product-lights')
  const head = el('div')
  head.append(el('b', '光感示意'), el('small', '点选写入光线'))
  presets.append(head)
  const picks = lights.map(([name, filter, tint]) => {
    const choice = button(name, () => {
      const target = rows[active]
      const camera = withLight(target[2], name)
      if (camera.length > 3500) return status('请先精简机位与光线说明')
      if (camera === target[2]) return
      target[2] = camera
      change(active)
      root
        .querySelector<HTMLButtonElement>('.product-lights [aria-pressed=true]')
        ?.focus({ preventScroll: true })
    })
    const thumb = el('span', '', 'product-swatch')
    thumb.style.setProperty('--look', filter)
    thumb.style.setProperty('--tint-light', tint)
    choice.prepend(thumb)
    choice.title = '写入镜头光线 · ' + name
    presets.append(choice)
    return { name, choice, thumb }
  })
  root.append(presets)
  const copy = button('复用布景', () => reuse(ctx), svgButtons.copy)
  copy.className = 'product-copy'
  presets.append(copy)
  let active = selected
  function sync() {
    active = Array.from(root.querySelectorAll('.track button')).findIndex(
      (b) => b.getAttribute('aria-pressed') === 'true',
    )
    if (active < 0) active = selected
    const shot = comp.querySelector<HTMLElement>('.illustration:not(.empty-image)')
    const look = lightOf(rows[active][2])
    stage.style.setProperty('--look', look?.[1] || 'brightness(1)')
    stage.style.setProperty('--tint-light', look?.[2] || 'none')
    const same = active === selected
    const wipe = !!shot && root.classList.contains('product-compare')
    compare.setAttribute('aria-pressed', String(wipe))
    compare.disabled = zoom.disabled = !shot
    overlay.hidden = !wipe
    upload.hidden = !!shot || !same
    edit.hidden = same
    edit.textContent = '编辑镜头 ' + pad(active + 1)
    before.replaceChildren()
    if (shot && wipe) {
      const original = shot.cloneNode() as HTMLElement
      original.classList.remove('reference')
      before.append(original)
    }
    copy.disabled = !same || rows.length < 2 || !row[2].trim()
    copy.title = !same
      ? '请先选择当前预演镜头'
      : copy.disabled
        ? '填写机位与光线并添加其他卖点后可复用'
        : '选择要应用此布景的镜头'
    for (const { thumb, name, choice } of picks) {
      choice.setAttribute('aria-pressed', String(look?.[0] === name))
      const image = shot?.cloneNode() as HTMLElement | undefined
      if (image) {
        image.classList.remove('reference')
        image.setAttribute('aria-hidden', 'true')
        thumb.replaceChildren(image)
      } else thumb.replaceChildren()
    }
  }
  const observer = new MutationObserver(sync)
  observer.observe(comp, { childList: true })
  signal.addEventListener('abort', () => observer.disconnect(), { once: true })
  sync()

  // With the wipe open the pointer controls the divider. Arrow keys still pan the zoomed image.
  const point = (x: number, y: number) => {
    stage.style.setProperty('--mx', Math.min(100, Math.max(0, x)) + '%')
    stage.style.setProperty('--my', Math.min(100, Math.max(0, y)) + '%')
  }
  const pointer = (e: PointerEvent) => {
    if (!root.classList.contains('magnify') || !overlay.hidden) return
    const box = stage.getBoundingClientRect()
    point(((e.clientX - box.left) * 100) / box.width, ((e.clientY - box.top) * 100) / box.height)
  }
  stage.onpointermove = stage.onpointerdown = pointer
  zoom.title = '打开后移动指针或用方向键检视细节'
  zoom.onkeydown = (e) => {
    if (!root.classList.contains('magnify') || !e.key.startsWith('Arrow')) return
    e.preventDefault()
    const coord = (key: string) => parseFloat(stage.style.getPropertyValue(key) || '50')
    point(
      coord('--mx') + (e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0),
      coord('--my') + (e.key === 'ArrowDown' ? 5 : e.key === 'ArrowUp' ? -5 : 0),
    )
  }
  const fields = app.querySelectorAll<HTMLTextAreaElement>('.cells textarea')
  fields[0].placeholder = '例如，磨砂金属外壳'
  fields[1].placeholder = '例如，慢转半圈展示纹理'
  fields[2].placeholder = '填写机位，或点选光感示意'
  app.querySelector<HTMLInputElement>('.cells input')!.placeholder = '默认 3'
}
