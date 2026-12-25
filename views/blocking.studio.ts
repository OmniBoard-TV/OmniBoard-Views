import type { Row, StudioContext } from '../src/types'
import { stat, round } from '../src/tools.ts'
import { button, el, icon, pad } from '../src/studio.ts'
import { canDownload } from '../src/handoff.ts'

const kinds = {
  演员: {
    color: '#b9b7ff',
    path: 'M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2',
  },
  机位: { color: '#90efd0', path: 'M3 6h12v12H3zM15 10l6-4v12l-6-4z' },
  道具: { color: '#f8c48f', path: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10' },
}
const tau = Math.PI * 2
const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v))
const deg = (v: number) => Math.round((v * 360) / tau)
const bearing = (angle: number) => ((deg(angle) + 450) % 360) + '°'
const valid = (v: string) => !!v.trim() && +v >= 0 && +v <= 100
const size = (v: string) => +v >= 0.01 && +v <= 1e6
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
type Point = { x: number; y: number }
type Mark = Point & { index: number; name: string; kind: keyof typeof kinds; placed: boolean }

// Remove the largest empty sector to get the smallest arc containing the cast, including across 0°.
function viewFrom(camera: Mark, actors: Mark[]) {
  const rays = actors.map((actor) => ({
    actor,
    length: distance(camera, actor),
    angle: Math.atan2(actor.y - camera.y, actor.x - camera.x),
  }))
  const angles = rays
    .filter((r) => r.length)
    .map((r) => r.angle)
    .sort((a, b) => a - b)
  let gap = 0,
    axis = 0
  angles.forEach((a, i) => {
    const next = angles[i + 1] ?? angles[0] + tau
    if (next - a > gap) {
      gap = next - a
      axis = a + gap / 2 + Math.PI
    }
  })
  const spread = Math.max(0, tau - gap)
  return { camera, rays, axis, spread, aimed: !!angles.length && spread < Math.PI }
}
function framing(v: ReturnType<typeof viewFrom>) {
  return v.aimed
    ? '朝向 ' + bearing(v.axis) + ' · 跨角 ' + Math.ceil((v.spread * 360) / tau - 1e-9) + '°'
    : v.spread >= Math.PI && v.rays.some((r) => r.length)
      ? '演员分布过宽，建议分机位'
      : '待确定朝向'
}
function plan(rows: Row[], [, w, h]: string[]) {
  const width = size(w) ? +w : 10,
    height = size(h) ? +h : 8
  const marks: Mark[] = rows.map(([label, type, x, y], index) => {
    const kind = type === '道具' || type === '机位' ? type : '演员'
    return {
      index,
      kind,
      name: label.trim() || kind + pad(index + 1),
      placed: valid(x) && valid(y),
      x: valid(x) ? (+x * width) / 100 : width / 2,
      y: valid(y) ? (+y * height) / 100 : height / 2,
    }
  })
  const placed = marks.filter((m) => m.placed)
  const cast = placed.filter((m) => m.kind === '演员')
  const views = placed.filter((m) => m.kind === '机位').map((c) => viewFrom(c, cast))
  const issue =
    !size(w) || !size(h) ? '宽度和纵深应在 0.01 至 1,000,000 米之间' : marks.find((m) => !m.placed)
  return {
    width,
    height,
    marks,
    placed,
    cast,
    views,
    issue:
      typeof issue === 'string'
        ? issue
        : issue
          ? '标记 ' + pad(issue.index + 1) + ' 请在图上落点或填写 0–100 的坐标'
          : '',
  }
}
type Plan = ReturnType<typeof plan>
export function calculate(rows: Row[], values: string[]) {
  const { width, height, placed, views, cast, issue } = plan(rows, values)
  const names = (m: Mark) => pad(m.index + 1) + ' ' + m.kind + ' ' + m.name
  return {
    stats: [
      stat('演员', cast.length),
      stat('机位', views.length),
      stat('道具', placed.length - cast.length - views.length),
    ],
    invalid: !!issue || !rows.length,
    output: [
      issue || (!rows.length ? '请添加标记' : ''),
      (values[0].trim() || '机位走位图') + '　' + width + ' × ' + height + ' m',
      '左上角为原点（米） · X 向右，Y 向下',
      ...placed.map((m) => names(m) + '　X ' + round(m.x) + '　Y ' + round(m.y)),
      ...(views.length && cast.length
        ? [
            '\n视线估算 · 正上方为 0°，顺时针计角，距离为平面直线距离',
            '朝向取演员最小包围角的中线，跨角不含取景余量。',
            ...views.flatMap((v) => [
              names(v.camera) + '　' + framing(v),
              ...v.rays.map(
                (r) =>
                  '  → ' +
                  names(r.actor) +
                  '　' +
                  round(r.length) +
                  ' m　' +
                  (r.length ? bearing(r.angle) : '与机位重合'),
              ),
            ]),
          ]
        : []),
    ]
      .filter(Boolean)
      .join('\n'),
  }
}

type Pen = CanvasRenderingContext2D
function line(c: Pen, a: Point, b: Point, color: string) {
  c.beginPath()
  c.moveTo(a.x, a.y)
  c.lineTo(b.x, b.y)
  c.strokeStyle = color
  c.stroke()
}
function box(c: Pen, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
function glyph(c: Pen, m: Mark, facing: number | undefined, active: boolean) {
  const color = kinds[m.kind].color
  c.save()
  if (active) {
    c.beginPath()
    c.arc(0, 0, 23, 0, tau)
    c.fillStyle = color + '25'
    c.fill()
    c.strokeStyle = '#fff'
    c.lineWidth = 1.5
    c.stroke()
  }
  c.shadowColor = '#000c'
  c.shadowBlur = 9
  c.shadowOffsetY = 3
  if (m.kind === '道具') {
    box(c, -19, -11, 38, 22, 4, color)
    c.shadowColor = 'transparent'
    box(c, -16, -8, 32, 16, 2, '#593b2c')
    for (let i = -12; i < 12; i += 6) line(c, { x: i, y: 6 }, { x: i + 5, y: -6 }, color + '64')
  } else if (m.kind === '机位') {
    c.rotate((facing ?? -Math.PI / 2) + Math.PI / 2)
    box(c, -12, -8, 24, 21, 4, color)
    c.shadowColor = 'transparent'
    box(c, -9, -5, 18, 12, 2, '#153630')
    box(c, -7, -14, 14, 5, 1, color)
    box(c, -10, -18, 20, 3, 1, color)
    box(c, -7, -3, 4, 4, 2, color)
    if (facing !== undefined) {
      c.fillStyle = color
      c.fill(new Path2D('M-5 -27L0 -35L5 -27Z'))
    }
  } else {
    box(c, -16, -7, 32, 18, 9, color)
    c.beginPath()
    c.arc(0, -4, 10, 0, tau)
    c.fillStyle = color
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = '#332f54'
    c.stroke()
  }
  c.restore()
}
function gridStep(p: Plan) {
  const raw = Math.max(p.width, p.height) / 12
  const power = 10 ** Math.floor(Math.log10(raw))
  return ([1, 2, 5, 10].find((v) => v * power >= raw) ?? 10) * power
}
const autoAngle = (spread: number) => Math.min(179, Math.max(35, Math.ceil((spread * 360) / tau) + 12))
const within = (axis: number, ray: number, half: number) => Math.cos(ray - axis) >= Math.cos(half) - 1e-10

function draw(c: Pen, p: Plan, scale: number, active: number, grid: boolean, sight: boolean, angle?: number) {
  const w = p.width * scale,
    h = p.height * scale
  const pos = (m: Mark) => ({ x: m.x * scale, y: m.y * scale })
  const step = gridStep(p) * scale
  c.save()
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  const floor = c.createLinearGradient(0, 0, w, h)
  floor.addColorStop(0, '#202d34')
  floor.addColorStop(1, '#151f25')
  c.fillStyle = floor
  c.fillRect(0, 0, w, h)
  if (grid) {
    for (let i = 1; i < 24; i++) {
      const a = (i * step) / 2,
        color = i % 2 ? '#8ca6c012' : '#a7cde52b'
      if (a < w) line(c, { x: a, y: 0 }, { x: a, y: h }, color)
      if (a < h) line(c, { x: 0, y: a }, { x: w, y: a }, color)
    }
  }
  c.strokeStyle = '#71858d'
  c.lineWidth = 3
  c.strokeRect(0, 0, w, h)
  c.lineWidth = 1
  const factor = Math.max(0.68, Math.min(1.18, Math.max(w, h) / 545))
  const focus = p.views.find((v) => v.camera.index === active)
  const distances: { x: number; y: number; text: string }[] = []
  for (const view of sight ? (focus ? [focus] : p.views) : []) {
    const { camera, rays, aimed, axis, spread } = view,
      origin = pos(camera)
    const half = ((angle ?? autoAngle(spread)) * tau) / 720
    if (aimed) {
      const radius = Math.max(...rays.map((r) => r.length)) * scale * 1.14

      const cone = c.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, radius)
      cone.addColorStop(0, '#70e5c466')
      cone.addColorStop(1, '#70e5c413')
      c.fillStyle = cone
      c.strokeStyle = '#75eac76b'
      c.beginPath()
      c.moveTo(origin.x, origin.y)
      c.arc(origin.x, origin.y, radius, axis - half, axis + half)
      c.closePath()
      c.fill()
      c.stroke()
      line(
        c,
        origin,
        { x: origin.x + radius * Math.cos(axis), y: origin.y + radius * Math.sin(axis) },
        '#7af4d274',
      )
    }
    c.setLineDash([5, 5])
    for (const r of rays) {
      const to = pos(r.actor)
      const show = focus || p.views.length === 1 || r.actor.index === active || active < 0
      line(
        c,
        origin,
        to,
        aimed && !within(axis, r.angle, half) ? '#f8ac78' : show ? '#c0f4e3d9' : '#c0f4e34d',
      )
      if (show && r.length * scale > 100 * factor)
        distances.push({
          x: origin.x * 0.55 + to.x * 0.45,
          y: origin.y * 0.55 + to.y * 0.45,
          text: round(r.length) + ' m',
        })
    }
    c.setLineDash([])
  }
  c.scale(factor, factor)
  const width = w / factor,
    height = h / factor
  const occupied = p.placed.map((m) => ({ x: pos(m).x / factor, y: pos(m).y / factor, w: 44, h: 44 }))
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  function tag(x: number, y: number, text: string, color: string, marker: boolean, below = false) {
    c.font = (marker ? '600 14' : '12') + 'px "Microsoft YaHei UI",sans-serif'
    const bw = c.measureText(text).width + 16,
      bh = marker ? 24 : 20
    const offset = marker
      ? [
          [0, below ? 39 : -39],
          [0, below ? -39 : 39],
          [bw / 2 + 26, 0],
          [-bw / 2 - 26, 0],
        ]
      : [
          [0, 0],
          [0, -20],
          [0, 20],
        ]
    for (const [dx, dy] of offset) {
      const cx = clamp(x + dx - bw / 2 - 3, width - bw - 6) + bw / 2 + 3,
        cy = y + dy
      if (
        cy < bh / 2 ||
        cy > height - bh / 2 ||
        occupied.some(
          (b) => Math.abs(b.x - cx) < (b.w + bw) / 2 + 1 && Math.abs(b.y - cy) < (b.h + bh) / 2 + 1,
        )
      )
        continue
      box(c, cx - bw / 2, cy - bh / 2, bw, bh, 5, '#0e151dec')
      c.fillStyle = color
      c.fillText(text, cx, cy + 0.5)
      occupied.push({ x: cx, y: cy, w: bw, h: bh })
      break
    }
  }
  for (const m of [...p.placed].sort((a, b) => Number(a.index === active) - Number(b.index === active))) {
    const x = pos(m).x / factor,
      y = pos(m).y / factor
    const view = p.views.find((v) => v.camera === m)
    c.save()
    c.translate(x, y)
    glyph(c, m, view?.aimed ? view.axis : undefined, m.index === active)
    c.restore()
    const short = m.name.length > 8 ? m.name.slice(0, 7) + '…' : m.name
    tag(
      x,
      y,
      (view ? '机位 ' : '') + short,
      kinds[m.kind].color,
      true,
      !!view?.aimed && Math.sin(view.axis) < 0,
    )
  }
  for (const d of distances) tag(d.x / factor, d.y / factor, d.text, '#bef7e4', false)
  c.restore()
}

function downloadPlan(p: Plan, title: string) {
  const sheet = el('canvas')
  const scale = 900 / Math.max(p.width, p.height)
  const w = p.width * scale,
    h = p.height * scale
  const pageWidth = Math.max(560, w) + 72
  sheet.width = Math.ceil(pageWidth * 2)
  sheet.height = Math.ceil((h + 144) * 2)
  const c = sheet.getContext('2d')!
  c.scale(2, 2)
  c.fillStyle = '#101519'
  c.fillRect(0, 0, pageWidth, h + 144)
  c.fillStyle = '#edf6f3'
  c.font = 'bold 22px "Microsoft YaHei UI"'
  c.fillText(title.trim() || '机位走位图', 36, 40, pageWidth - 270)
  c.textAlign = 'right'
  c.font = '16px sans-serif'
  c.fillStyle = '#90efd0'
  c.fillText(p.width + ' × ' + p.height + ' m', pageWidth - 36, 40)
  c.translate((pageWidth - w) / 2, 64)
  draw(c, p, scale, -1, true, true)
  c.textAlign = 'center'
  c.font = '14px "Microsoft YaHei UI"'
  c.fillText(
    '左上角为原点　·　每大格 ' + Number(gridStep(p).toPrecision(6)) + ' m　·　扇形为演员位置推算的取景示意',
    w / 2,
    h + 42,
    pageWidth - 64,
  )
  const a = el('a')
  a.download = '机位走位图.png'
  a.href = sheet.toDataURL('image/png')
  a.click()
}

export function floor(ctx: StudioContext) {
  const { app, root, controls, rows, values, selected, signal } = ctx
  const p = plan(rows, values)
  const current = p.marks[selected]
  const viewport = el('div', '', 'floor-viewport')
  const frame = el('div', '', 'floor-frame')
  const board = el('canvas')
  board.tabIndex = 0
  board.setAttribute('aria-label', '机位俯视图，可拖动标记或编辑坐标')
  board.setAttribute('aria-describedby', 'floor-help')
  board.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowUp ArrowRight ArrowDown')
  const g = board.getContext('2d')!
  const bar = el('div', '', 'floor-readout'),
    info = el('b'),
    hint = el('small')
  hint.id = 'floor-help'
  hint.textContent = current.placed
    ? '拖动标记 · 方向键微调 0.1 m · Shift 加速'
    : '点按场地放置' + current.kind
  bar.append(info, hint)
  frame.append(board)
  viewport.append(frame)
  root.append(viewport, bar)
  const options = root.dataset
  controls.classList.add('floor-tools')
  for (const [key, label, path] of [
    ['sight', '视线', 'M2 12q10-16 20 0Q12 28 2 12M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
    ['grid', '网格', 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18'],
    ['snap', '吸附', 'M4 4h5v10a3 3 0 0 0 6 0V4h5v10a8 8 0 1 1-16 0zM4 8h5m6 0h5'],
  ]) {
    options[key] ??= String(key !== 'snap')
    const b = button(
      label,
      () => {
        options[key] = String(options[key] !== 'true')
        b.setAttribute('aria-pressed', options[key]!)
        paint()
      },
      path,
    )
    b.setAttribute('aria-pressed', options[key]!)
    if (key === 'snap') b.title = '拖动时吸附到半格 · ' + Number((gridStep(p) / 2).toPrecision(6)) + ' m'
    controls.append(b)
  }
  if (canDownload()) {
    const png = button('导出走位图', () => downloadPlan(p, values[0]), 'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5')
    png.disabled = !!p.issue
    png.title = p.issue || '导出全场 PNG，包含所有机位视线和网格'
    bar.append(png)
  }
  const chip = el('div', p.width + ' × ' + p.height + ' m', 'floor-size')
  viewport.append(chip)
  const relation = el('section', '', 'floor-relations')
  app.querySelector('#rows')!.append(relation)
  signal.addEventListener('abort', () => relation.remove())
  const related = p.views.filter((v) => current === v.camera || (current.kind === '演员' && current.placed))
  if (p.issue) relation.append(el('small', p.issue, 'floor-issue'))
  const overlaps = p.placed.filter((m) => m !== current && current.placed && distance(m, current) < 1e-8)
  if (overlaps.length)
    relation.append(
      el('small', '与' + overlaps.map((m) => m.name).join('、') + '重合，拖动当前标记分开。', 'floor-issue'),
    )
  if (related.length) {
    relation.append(el('h2', '视线与距离'))
    for (const v of related) {
      relation.append(el('small', v.camera.name + ' · ' + framing(v)))
      for (const ray of v.rays.filter((r) => current === v.camera || r.actor === current)) {
        const target = current === v.camera ? ray.actor : v.camera
        const row = button('', () => ctx.select(target.index), kinds[target.kind].path)
        row.append(
          el('span', target.name),
          el('small', ray.length ? bearing(ray.angle) : '重合'),
          el('b', round(ray.length) + ' m'),
        )
        row.title = '选中' + target.kind + ' ' + target.name + ' · 从机位指向演员'
        relation.append(row)
      }
    }
    relation.append(el('small', '按演员位置估算，图上方为 0°，顺时针计角。'))
  } else if (!p.issue && (!p.views.length || !p.cast.length)) {
    relation.append(el('small', '添加' + (!p.views.length ? '机位' : '演员') + '后可查看视线与距离。'))
  }
  if (!relation.childElementCount) relation.remove()
  app.querySelectorAll<HTMLElement>('#list button').forEach((b, i) => {
    const m = p.marks[i]
    const badge = el('span', '', 'floor-kind')
    badge.style.color = kinds[m.kind].color
    badge.append(icon(kinds[m.kind].path))
    b.prepend(badge)
    b.querySelector('small')!.textContent =
      m.kind + (m.placed ? ' · ' + round(m.x) + ', ' + round(m.y) + ' m' : ' · 待落点')
  })
  const trial = el('section', '', 'floor-trial')
  const trialHead = el('div')
  const auto = button('自动', () => {
    delete options.fov
    paint()
  })
  trialHead.append(el('h2', '取景试算'), auto)
  const angle = el('input')
  angle.type = 'range'
  angle.min = '1'
  angle.max = '179'
  angle.setAttribute('aria-label', '试算水平视角')
  const trialAngle = el('span')
  const result = el('small')
  trial.append(trialHead, trialAngle, angle, result, el('small', '仅预览 · 不写入草稿或交付图'))
  app.querySelector('#list')!.after(trial)
  signal.addEventListener('abort', () => trial.remove())
  angle.oninput = () => {
    options.fov = angle.value
    paint()
  }
  let scale = 1
  function paint(scene = p, index = selected) {
    const m = scene.marks[index]
    info.textContent = m.name + (m.placed ? '　X ' + round(m.x) + '　Y ' + round(m.y) + ' m' : ' · 待落点')
    info.style.color = kinds[m.kind].color
    frame.classList.toggle('no-grid', options.grid !== 'true')
    chip.textContent =
      scene.width +
      ' × ' +
      scene.height +
      ' m' +
      (options.snap === 'true' ? ' · 吸附 ' + Number((gridStep(scene) / 2).toPrecision(6)) + ' m' : '')
    const selectedView = scene.views.find((v) => v.camera.index === index) ?? scene.views[0]
    const fov = options.fov ? +options.fov : undefined
    trial.hidden = options.sight !== 'true' || !selectedView?.aimed
    if (!trial.hidden) {
      const degrees = fov ?? autoAngle(selectedView.spread)
      angle.value = String(degrees)
      trialAngle.textContent = '水平视角　' + degrees + '°'
      auto.setAttribute('aria-pressed', String(!fov))
      const outside = selectedView.rays.filter(
        (r) => !r.length || !within(selectedView.axis, r.angle, (degrees * tau) / 720),
      )
      result.textContent =
        selectedView.camera.name +
        ' · ' +
        (outside.length
          ? '未覆盖 ' + outside.map((r) => r.actor.name).join('、')
          : '覆盖 ' + selectedView.rays.length + ' 位演员')
      result.classList.toggle('floor-issue', !!outside.length)
    }
    draw(g, scene, scale, index, options.grid === 'true', options.sight === 'true', fov)
  }
  function resize() {
    const maxW = Math.max(1, viewport.clientWidth - 62),
      maxH = Math.max(1, viewport.clientHeight - 66)
    scale = Math.min(maxW / p.width, maxH / p.height)
    const w = scale * p.width,
      h = scale * p.height
    const ratio = Math.max(2, devicePixelRatio)
    board.width = Math.ceil(w * ratio)
    board.height = Math.ceil(h * ratio)
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    frame.style.width = w + 'px'
    frame.style.height = h + 'px'
    frame.querySelectorAll('span').forEach((tick) => tick.remove())
    const step = gridStep(p)
    for (const axis of ['x', 'y']) {
      const span = axis === 'x' ? p.width : p.height
      const count = Math.floor(span / step + 1e-6)
      const stride = Math.max(1, Math.ceil(31 / (scale * step)))
      for (let i = 0; i <= count; i += stride) {
        const tick = el('span', String(Number((i * step).toPrecision(6))), 'floor-' + axis)
        tick.style[axis === 'x' ? 'left' : 'top'] = i * step * scale + 'px'
        frame.append(tick)
      }
    }
    paint()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(viewport)
  signal.addEventListener('abort', () => observer.disconnect())
  resize()

  const focus = () => root.querySelector('canvas')?.focus({ preventScroll: true })
  const local = (event: PointerEvent) => {
    const rect = board.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * p.width,
      y: ((event.clientY - rect.top) / rect.height) * p.height,
    }
  }
  function hit(at: Point) {
    return p.placed
      .filter((m) => distance(m, at) * scale <= 22)
      .sort((a, b) => distance(a, at) - distance(b, at) || Number(b === current) - Number(a === current))[0]
  }
  function update(index: number, at: Point, snap: boolean) {
    const row = rows[index].slice()
    const percent = (v: number, max: number) => {
      const unit = gridStep(p) / 2
      const value = snap && options.snap === 'true' ? Math.round(v / unit) * unit : v
      const pct = clamp((value / max) * 100, 100)
      return String(snap && options.snap !== 'true' ? Math.round(pct) : Number(pct.toFixed(6)))
    }
    row[2] = percent(at.x, p.width)
    row[3] = percent(at.y, p.height)
    return row
  }
  function commit(index: number, row: Row) {
    if (rows[index][2] !== row[2] || rows[index][3] !== row[3]) {
      rows[index][2] = row[2]
      rows[index][3] = row[3]
      ctx.change(index)
    } else if (index !== selected) ctx.select(index)
    focus()
  }
  let drag: { id: number; mark: Mark; start: Point; next?: Row } | undefined
  function cancel() {
    if (!drag) return
    drag = undefined
    board.style.cursor = ''
    paint()
  }
  board.onpointerdown = (e) => {
    if (drag || e.button !== 0) return
    const start = local(e)
    const mark = hit(start) ?? (!current.placed ? current : undefined)
    if (!mark) return
    drag = { id: e.pointerId, mark, start }
    board.setPointerCapture(e.pointerId)
    board.style.cursor = 'grabbing'
    paint(p, mark.index)
  }
  board.onpointermove = (e) => {
    const at = local(e)
    if (!drag) {
      board.style.cursor = hit(at) ? 'grab' : current.placed ? 'default' : 'crosshair'
      return
    }
    const { id, mark, start } = drag
    if (e.pointerId !== id || (!drag.next && distance(start, at) * scale < 3)) return
    drag.next = update(
      mark.index,
      mark.placed ? { x: mark.x + at.x - start.x, y: mark.y + at.y - start.y } : at,
      true,
    )
    const preview = rows.slice()
    preview[mark.index] = drag.next
    paint(plan(preview, values), mark.index)
  }
  board.onpointerup = (e) => {
    if (e.pointerId !== drag?.id) return
    const { mark, next } = drag
    cancel()
    commit(mark.index, next ?? (mark.placed ? rows[mark.index] : update(mark.index, local(e), true)))
  }
  board.onpointercancel = board.onlostpointercapture = cancel
  board.onkeydown = (e) => {
    if (e.key === 'Escape' && drag) {
      e.preventDefault()
      cancel()
      return
    }
    if (drag || e.altKey || e.metaKey || e.ctrlKey) return
    const directions: Record<string, number[]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }
    const delta = directions[e.key]
    if (!delta) return
    e.preventDefault()
    const step = e.shiftKey ? 1 : 0.1
    const next = update(selected, { x: current.x + delta[0] * step, y: current.y + delta[1] * step }, false)
    if (current.placed) {
      const unchanged = delta[0] ? 3 : 2
      next[unchanged] = rows[selected][unchanged]
    }
    commit(selected, next)
  }
}
