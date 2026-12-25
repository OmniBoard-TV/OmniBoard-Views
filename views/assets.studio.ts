import type { Row, StudioContext } from '../src/types'
import { el, button, icon, pad } from '../src/studio.ts'
import { distinct } from '../src/tools.ts'

export const states = ['待选', '入选', '补拍'] as const
type State = (typeof states)[number]
export const stateOf = (s: string) => states.find((x) => x === s.trim()) ?? states[0]

export function inventory(rows: Row[], target: string) {
  const named = rows.filter((r) => r[0].trim())
  const chosen = named.filter((r) => stateOf(r[2]) === '入选').length
  const retakes = named.filter((r) => stateOf(r[2]) === '补拍').length
  const goal = Number.isSafeInteger(+target) && +target > 0 ? +target : 0
  return { named, chosen, retakes, goal, gap: Math.max(0, goal - chosen) }
}

function session() {
  return {
    query: '',
    type: '',
    stage: '',
    dense: false,
    review: false,
    checked: new Set<Row>(),
    scroll: 0,
    current: undefined as Row | undefined,
  }
}
const workspaces = new WeakMap<HTMLElement, ReturnType<typeof session>>()
const kind = (row: Row) => row[1].trim() || '未分类'
const label = (row: Row) => row[0].trim() || '未命名素材'
const mime = 'application/x-view-asset'
const zoom = 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M9 9h6v6H9z'

function dropdown(name: string, options: readonly string[], value: string) {
  const node = el('select')
  node.setAttribute('aria-label', name)
  for (const key of options) node.add(new Option(key, key, false, key === value))
  return node
}

export function assetStudio(ctx: StudioContext) {
  const { app, root, controls, rows, selected, signal } = ctx
  const current = rows[selected]
  const prior = workspaces.get(app)
  const ui = prior?.current && rows.includes(prior.current) ? prior : session()
  workspaces.set(app, ui)
  const types = distinct(rows.map(kind)).sort()
  const matches = (row: Row) =>
    (!ui.type || kind(row) === ui.type) &&
    (!ui.stage || stateOf(row[2]) === ui.stage) &&
    [row[0], row[3]].some((v) => v.toLowerCase().includes(ui.query.trim().toLowerCase()))
  function reset() {
    ui.query = ui.stage = ui.type = ''
    ui.checked.clear()
    ui.scroll = 0
  }
  // Directory jumps and additions should reveal the requested item even under an old filter.
  const jumped = ui.current !== current
  if ((jumped && !matches(current)) || (ui.type && !types.includes(ui.type))) reset()
  ui.current = current
  for (const row of ui.checked) if (!rows.includes(row) || !matches(row)) ui.checked.delete(row)

  const field = (selector: string) => app.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!
  function edit(i: number, selector: string) {
    if (i !== selected) ctx.select(i)
    if (!app.classList.contains('editing')) app.querySelector<HTMLButtonElement>('#edit')!.click()
    const input = field(selector)
    input.focus()
    input.select()
  }
  const goalField = '.fields label:last-child input'
  field(goalField).inputMode = 'numeric'
  const { chosen, goal, gap } = inventory(rows, ctx.values[1])
  const meter = button(
    goal
      ? '交付目标　' + chosen + ' / ' + goal + (gap ? '　还差 ' + gap + ' 项' : '　已达标')
      : '设置交付目标',
    () => edit(selected, goalField),
  )
  meter.className = 'asset-goal'
  meter.title = '修改目标数量'
  const bar = el('progress')
  bar.max = goal || 1
  bar.value = goal ? chosen : 0
  meter.append(bar)
  bar.setAttribute('aria-hidden', 'true')
  const stats = app.querySelector('.stats')!
  stats.append(meter)
  const noteSelector = '.cells label:last-child textarea'
  function frame(i: number) {
    const image = ctx.reference(i)
    if (image?.tagName !== 'IMG' && /^(audio|sound|声音|音频)$/i.test(ctx.rows[i][1].trim())) {
      const tile = el('span', '', 'illustration sound-tile')
      tile.append(icon('M2 10v4M6 6v12M10 2v20M14 8v8M18 4v16M22 10v4'), el('span', '音频素材'))
      return tile
    }
    if (image) return image
    const empty = el('span', '暂无参考图', 'empty-image illustration')
    empty.prepend(icon('M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6M16 8h.1'))
    return empty
  }
  const restoreFocus = (selector: string) =>
    root.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
  const results = () => rows.flatMap((row, i) => (matches(row) ? [i] : []))
  function openReview(i: number) {
    ui.review = true
    ctx.select(i)
    restoreFocus('.asset-review')
  }
  function move(items: number[], state: State, index = items[0]) {
    for (const i of items) {
      rows[i][2] = state
      ui.checked.delete(rows[i])
    }
    // Moving out of a filtered group must not reveal unrelated items.
    if (!matches(rows[index])) ui.current = rows[index]
    ctx.change(index)
    if (ui.review)
      app.querySelector('#list [aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    ctx.status(items.length + ' 项已移至「' + state + '」')
  }

  if (ui.review) {
    const visible = results()
    const pos = visible.indexOf(selected)
    const view = el('div', '', 'asset-review')
    view.tabIndex = -1
    view.setAttribute('aria-label', '逐项看片')
    const back = button(
      ui.dense ? '返回列表' : '返回看板',
      () => {
        ui.review = false
        ctx.select(selected)
        restoreFocus('.asset .card[aria-pressed=true]')
      },
      'M20 12H4m7-7-7 7 7 7',
    )
    controls.append(back)
    const side = el('div', '', 'review-info')
    const nav = el('nav')
    const previous = button('上一项', () => openReview(visible[pos - 1]))
    const next = button('下一项', () => openReview(visible[pos + 1]))
    previous.disabled = pos <= 0
    next.disabled = pos < 0 || pos === visible.length - 1
    nav.append(previous, el('small', pos < 0 ? '已移出筛选' : pos + 1 + ' / ' + visible.length), next)
    const mark = el('div', '', 'review-actions')
    states.forEach((state, j) => {
      const b = button(state, () => {
        const nextIndex = visible[pos + 1] ?? (ui.stage && ui.stage !== state ? visible[pos - 1] : undefined)
        if (nextIndex === undefined && ui.stage && ui.stage !== state) ui.review = false
        move([selected], state, nextIndex ?? selected)
        restoreFocus('.asset-review')
      })
      b.dataset.state = state
      b.setAttribute('aria-pressed', String(stateOf(current[2]) === state))
      b.prepend(el('kbd', String(j + 1)))
      mark.append(b)
    })
    side.append(
      nav,
      el('small', pad(selected + 1) + '　/　' + kind(current)),
      el('h3', label(current)),
      el('p', current[3] || '暂无备注'),
      button('修改备注', () => edit(selected, noteSelector)),
      mark,
      el('small', '← → 切换素材，按 1 / 2 / 3 标记并前进'),
    )
    app.querySelector('#stage-name')!.textContent = '素材审阅'
    const preview = frame(selected)
    if (preview.classList.contains('empty-image')) {
      preview.append(
        button('添加本机参考图', () => app.querySelector<HTMLInputElement>('.references input')!.click()),
      )
    }
    view.append(preview, side)
    root.replaceChildren(view)
    document.addEventListener(
      'keydown',
      (e) => {
        if (
          e.defaultPrevented ||
          e.isComposing ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey ||
          document.querySelector('dialog[open]') ||
          app.classList.contains('editing') ||
          (e.target instanceof Element && e.target.matches('input,textarea,select'))
        )
          return
        const action =
          e.key === 'ArrowLeft'
            ? previous
            : e.key === 'ArrowRight'
              ? next
              : e.key === 'Escape'
                ? back
                : mark.querySelectorAll('button')[Number(e.key) - 1]
        if (action) {
          e.preventDefault()
          action.click()
        }
      },
      { signal, capture: true },
    )
    return
  }

  const tools = el('div', '', 'asset-tools')
  const search = el('input')
  search.type = 'search'
  search.placeholder = '搜索素材名或备注'
  search.setAttribute('aria-label', search.placeholder)
  search.value = ui.query
  const type = dropdown('筛选素材类型', types, ui.type)
  const stage = dropdown('筛选素材状态', states, ui.stage)
  type.prepend(new Option('全部类型', '', false, !ui.type))
  stage.prepend(new Option('全部状态', '', false, !ui.stage))
  const clear = button('重置筛选', () => {
    reset()
    search.value = type.value = stage.value = ''
    draw()
    search.focus()
  })
  const bulk = el('div', '', 'asset-bulk')
  const board = el('div', '', 'kanban')
  const count = el('small')
  count.setAttribute('role', 'status')
  tools.append(search, type, stage, clear, count, bulk)
  const review = button('逐项看片', () => openReview(matches(current) ? selected : results()[0]), zoom)
  const toggle = button('', () => {
    ui.dense = !ui.dense
    ui.scroll = 0
    draw()
  })
  controls.append(toggle, review)
  root.replaceChildren(tools, board)
  function filter() {
    reset()
    ui.query = search.value
    ui.type = type.value
    ui.stage = stage.value
    draw()
  }
  search.oninput = type.onchange = stage.onchange = filter
  function draw() {
    toggle.replaceChildren(
      icon(
        ui.dense
          ? 'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v5H3zM14 15h7v5h-7z'
          : 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
      ),
      ui.dense ? '缩略图' : '紧凑列表',
    )
    board.classList.toggle('dense', ui.dense)
    board.replaceChildren()
    const visible = results()
    clear.hidden = !(ui.type || ui.query || ui.stage)
    count.textContent = visible.length + ' / ' + rows.length + ' 项'
    review.disabled = !visible.length
    const checks = new Map<number, HTMLInputElement>()
    const all = el('input')
    all.type = 'checkbox'
    all.setAttribute('aria-label', '全选筛选结果')
    const caption = el('label')
    caption.append(all, el('span', '全选'))
    const moves = el('div', '', 'asset-moves')
    const selectedItems = () => visible.filter((i) => ui.checked.has(rows[i]))
    for (const state of states) {
      const b = button('移至' + state, () => move(selectedItems(), state))
      b.dataset.state = state
      moves.append(b)
    }
    const tip = el('small', '拖动卡片换列 · 勾选可批量移动')
    bulk.replaceChildren(caption, moves, tip)
    function sync() {
      const n = ui.checked.size
      all.checked = n > 0 && n === visible.length
      all.indeterminate = n > 0 && n < visible.length
      caption.lastElementChild!.textContent = n ? '已选 ' + n : '全选'
      moves.hidden = !n
      tip.hidden = !!n || ui.dense
      for (const [i, box] of checks) box.checked = ui.checked.has(rows[i])
    }
    all.onchange = () => {
      ui.checked.clear()
      if (all.checked) for (const i of visible) ui.checked.add(rows[i])
      sync()
    }
    bulk.hidden = !visible.length
    if (!visible.length) {
      board.append(el('p', '没有符合条件的素材，请调整或重置筛选。'))
      return
    }
    function asset(i: number) {
      const row = rows[i],
        state = stateOf(row[2]),
        id = pad(i + 1)
      const item = el('div', '', 'asset')
      item.dataset.state = state
      const card = button('', () => (row[0].trim() ? openReview(i) : edit(i, '.cells textarea')))
      card.className = 'card'
      card.setAttribute('aria-pressed', String(i === selected))
      card.title = '查看 ' + label(row)
      const name = el('strong', row[0].trim() || '点击填写素材名')
      if (!ui.dense) card.append(frame(i))
      card.append(el('small', id + '　' + kind(row)), name)
      card.draggable = !ui.dense
      card.ondragstart = (e) => {
        if (!e.dataTransfer) return
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData(mime, String(i))
      }
      const box = el('input')
      box.type = 'checkbox'
      box.setAttribute('aria-label', '勾选素材 ' + id)
      box.onchange = () => {
        if (box.checked) ui.checked.add(row)
        else ui.checked.delete(row)
        sync()
      }
      checks.set(i, box)
      const location = dropdown('移动素材 ' + id, states, state)
      location.onchange = () => {
        move([i], stateOf(location.value))
        restoreFocus('select[aria-label="移动素材 ' + id + '"]')
      }
      const note = button('', () => edit(i, noteSelector), 'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3')
      note.className = 'asset-note'
      note.append(el('span', row[3] || (state === '补拍' ? '填写补拍要求' : '添加备注')))
      note.title = row[3] || '编辑备注'
      note.setAttribute('aria-label', '编辑备注 ' + id)
      item.append(card, box, note, location)
      return item
    }
    if (ui.dense) board.append(...visible.map(asset))
    else
      for (const state of states) {
        const group = visible.filter((i) => stateOf(rows[i][2]) === state)
        const col = el('div', '', 'column')
        col.dataset.state = state
        const heading = el('h3', state)
        heading.append(el('small', String(group.length)))
        col.append(heading, ...group.map(asset))
        if (!group.length) col.append(el('p', '拖入素材以标记为' + state))
        col.ondragover = (e) => {
          if (!e.dataTransfer?.types.includes(mime)) return
          e.preventDefault()
          col.classList.add('receiving')
        }
        col.ondragleave = (e) => {
          if (!(e.relatedTarget instanceof Node && col.contains(e.relatedTarget)))
            col.classList.remove('receiving')
        }
        col.ondrop = (e) => {
          e.preventDefault()
          col.classList.remove('receiving')
          const key = e.dataTransfer?.getData(mime)
          if (!key || !/^\d+$/.test(key) || !visible.includes(+key)) return
          move(ui.checked.has(rows[+key]) ? selectedItems() : [+key], state, +key)
        }
        board.append(col)
      }
    sync()
    board.scrollTop = ui.scroll
  }
  draw()
  signal.addEventListener('abort', () => {
    ui.scroll = board.scrollTop
  })
  if (jumped && board.scrollHeight > board.clientHeight) {
    const active = board.querySelector<HTMLElement>('[aria-pressed=true]')
    if (active) {
      const y = active.getBoundingClientRect().top - board.getBoundingClientRect().top
      if (y < 40 || y + active.offsetHeight > board.clientHeight) board.scrollTop += y - 44
    }
  }
}
