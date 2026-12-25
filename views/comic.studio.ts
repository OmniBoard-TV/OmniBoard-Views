import { button, el, icon, pad, svgButtons } from '../src/studio.ts'
import { num } from '../src/tools.ts'
import type { Row, StudioContext } from '../src/types.ts'

const pageOf = (r: Row) => r[0].trim() || '1'
export const isWide = (r: Row) => !r[3].trim() || r[3].includes('宽')
export const dialogueLimit = (s: string) => Math.max(1, Math.floor(num(s, 24)))
export function folio(rows: Row[]) {
  const pages = new Map<string, number[]>()
  rows.forEach((r, i) => {
    const page = pageOf(r)
    if (!pages.has(page)) pages.set(page, [])
    pages.get(page)!.push(i)
  })
  return [...pages].sort(([a], [b]) => a.localeCompare(b, 'zh-CN', { numeric: true }))
}

const bubblePath = 'M5 17a9 8 0 1 1 4 2l-6 2zM8 10h8M8 14h4'
const pencil = 'M4 16L17 3l4 4L8 20l-5 1ZM14 6l4 4'
const splitPath = 'M3 4h18v16H3zM12 4v16'
const widePath = 'M3 5h18v14H3zM7 12h10'

function editText(ctx: StudioContext, anchor: HTMLElement, i: number, field: 1 | 2) {
  const { app, rows, values, signal } = ctx
  const row = rows[i]
  const title = field === 1 ? '画格动作' : '气泡对白'
  const modal = el('dialog', '', 'comic-editor')
  modal.setAttribute('aria-label', '编辑' + title)
  const input = el('textarea')
  input.maxLength = 3500
  input.value = row[field]
  input.placeholder = '输入' + title
  input.setAttribute('aria-label', title)
  const meter = el('small')
  const heading = el('div', '', 'comic-line')
  heading.append(el('b', title), meter)
  const limit = dialogueLimit(values[1])
  function count() {
    const length = Array.from(input.value).length
    meter.textContent = length + (field === 2 ? ' / ' + limit : '') + ' 字'
    meter.classList.toggle('comic-alert', field === 2 && length > limit)
  }
  count()
  input.oninput = count
  function finish() {
    modal.close()
    if (row[field] !== input.value) {
      row[field] = input.value
      ctx.change(i)
      ctx.root.querySelector<HTMLElement>('.comic[aria-pressed=true]')?.focus({ preventScroll: true })
    }
  }
  input.onkeydown = (event) => {
    if (!event.isComposing && event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      finish()
    }
  }
  const actions = el('nav')
  actions.append(
    el('small', 'Shift + Enter 换行'),
    button('取消', () => modal.close()),
    button('应用', finish),
  )
  modal.append(heading, input, actions)
  app.append(modal)
  modal.onclose = () => modal.remove()
  signal.addEventListener('abort', () => modal.remove(), { once: true })
  modal.showModal()
  const box = anchor.getBoundingClientRect()
  const fit = (n: number, max: number) => Math.max(10, Math.min(n, max - 10))
  modal.style.left = fit(box.x + box.width / 2 - modal.offsetWidth / 2, innerWidth - modal.offsetWidth) + 'px'
  modal.style.top =
    fit(box.y + box.height / 2 - modal.offsetHeight / 2, innerHeight - modal.offsetHeight) + 'px'
  input.select()
}

export function comicStudio(ctx: StudioContext) {
  const { app, root, controls, rows, values, selected, change, select, status, signal, reference } = ctx
  const current = rows[selected]
  const activePage = pageOf(current)
  const pages = folio(rows)
  const order = pages.flatMap(([, indices]) => indices)
  const active = order.indexOf(selected)
  const limit = dialogueLimit(values[1])
  const dense = (i: number) => Array.from(rows[i][2]).length > limit
  const blank = (i: number) => !rows[i][1].trim() && !rows[i][2].trim()
  const number = (i: number) => pad(order.indexOf(i) + 1)
  const nextPage = String(
    1 + Math.max(0, ...pages.map(([key]) => (/^\d{1,12}$/.test(key) ? Number(key) : 0))),
  )
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => app.querySelector<T>(selector)!
  const canAdd = (n: number) => {
    if (rows.length + n <= 120) return true
    status('最多 120 格，请先分章处理。')
    return false
  }
  function reveal() {
    get('#list [aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    get('.comic[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' })
  }
  function go(i: number) {
    select(i)
    reveal()
  }
  function insert(page: string, at: number, width: string) {
    if (!canAdd(1)) return
    rows.splice(at, 0, [page, '', '', width])
    change(at)
    reveal()
    if (app.classList.contains('focus'))
      get<HTMLButtonElement>('.comic[aria-pressed=true] :is(.comic-action,.comic-placeholder)').click()
    else get<HTMLTextAreaElement>('.cells textarea').focus({ preventScroll: true })
  }
  function move(from: number, page: string, to?: number) {
    const row = rows[from]
    if (from === to || (to === undefined && page === pageOf(row))) return
    rows.splice(from, 1)
    row[0] = page
    const at = to ?? rows.length
    rows.splice(at, 0, row)
    change(at)
    reveal()
    status('已移至第 ' + page + ' 页')
  }
  function split() {
    const chars = Array.from(current[2])
    const extra = Math.ceil(chars.length / limit) - 1
    if (extra <= 0 || !canAdd(extra)) return
    const parts: Row[] = []
    for (let start = limit; start < chars.length; start += limit)
      parts.push([activePage, current[1], chars.slice(start, start + limit).join(''), '窄'])
    current[2] = chars.slice(0, limit).join('')
    rows.splice(selected + 1, 0, ...parts)
    change()
    status('已按字数拆为 ' + (extra + 1) + ' 格，可分别修改动作。')
  }

  // Keep existing row identities so sample artwork and local references travel with each panel.
  let dragging = -1
  function dragSource(node: HTMLElement, i: number) {
    node.draggable = true
    node.ondragstart = (e) => {
      dragging = i
      e.dataTransfer?.setData('text/plain', number(i))
      if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
    }
    node.ondragend = () => {
      dragging = -1
    }
  }
  function target(node: HTMLElement, page: string, to?: number) {
    node.ondragover = (e) => {
      if (dragging < 0 || dragging === to) return
      e.preventDefault()
      node.classList.add('comic-drop')
    }
    node.ondragleave = () => node.classList.remove('comic-drop')
    node.ondrop = (e) => {
      node.classList.remove('comic-drop')
      if (dragging < 0) return
      e.preventDefault()
      move(dragging, page, to)
    }
  }

  const list = get('#list')
  const cards = [...list.querySelectorAll('button')]
  order.forEach((i) => {
    const item = cards[i]
    const row = rows[i]
    item.querySelector('.index')!.textContent = number(i)
    item.querySelector('small')!.textContent =
      '第 ' +
      pageOf(row) +
      ' 页 · ' +
      (isWide(row) ? '宽格' : '窄格') +
      (dense(i) ? ' · 超限' : blank(i) ? ' · 空格' : '')
    if (dense(i) || blank(i)) item.querySelector('small')!.classList.add('comic-alert')
    item.onclick = () => go(i)
    item.title = '拖动画格调整顺序，拖到页签可跨页移动'
    dragSource(item, i)
    target(item, pageOf(row), i)
    list.append(item)
  })
  get('.position').textContent = '画格 ' + number(selected)
  get('#add').addEventListener(
    'click',
    (e) => {
      e.stopImmediatePropagation()
      insert(activePage, selected + 1, '窄')
    },
    { capture: true, signal },
  )
  const tools = get('.row-tools').querySelectorAll('button')
  for (const [k, by] of [-1, 1].entries()) {
    const neighbor = order[active + by]
    tools[k].disabled = neighbor === undefined
    tools[k].onclick = () => move(selected, pageOf(rows[neighbor]), neighbor)
    tools[k].title =
      neighbor !== undefined && pageOf(rows[neighbor]) !== activePage
        ? '移入第 ' + pageOf(rows[neighbor]) + ' 页'
        : tools[k].textContent!
  }

  const fields = get('.cells').children
  const pageSelect = el('select')
  for (const [name] of pages) pageSelect.add(new Option(name, name))
  pageSelect.add(new Option('移至新页', nextPage))
  pageSelect.value = activePage
  pageSelect.title = '移动本格到其他页'
  pageSelect.onchange = () => move(selected, pageSelect.value)
  fields[0].replaceChildren('页码', pageSelect)
  const widths = el('div', '', 'comic-widths')
  for (const width of ['宽', '窄']) {
    const b = button(
      width + '格',
      () => {
        current[3] = width
        change()
      },
      width === '宽' ? widePath : splitPath,
    )
    b.setAttribute('aria-label', width + '格')
    b.setAttribute('aria-pressed', String(isWide(current) === (width === '宽')))
    widths.append(b)
  }
  const layout = el('div', '版式', 'comic-layout')
  layout.setAttribute('role', 'group')
  layout.setAttribute('aria-label', '版式（宽 / 窄）')
  layout.append(widths)
  fields[3].replaceWith(layout)
  const meter = el('small', Array.from(current[2]).length + ' / ' + limit + ' 字', 'comic-count')
  meter.setAttribute('aria-hidden', 'true')
  if (dense(selected)) meter.classList.add('comic-alert')
  fields[2].querySelector('.comic-count')?.remove()
  fields[2].append(meter)
  get('.record').querySelector('.comic-split')?.remove()
  if (dense(selected)) {
    const b = button(
      '按上限拆为 ' + Math.ceil(Array.from(current[2]).length / limit) + ' 格',
      split,
      splitPath,
    )
    b.className = 'comic-split'
    get('.row-tools').before(b)
  }

  controls.replaceChildren()
  root.replaceChildren()
  const pagesBar = el('div', '', 'comic-pages')
  const tabs = el('div', '', 'people')
  const add = button('新建页', () => insert(nextPage, rows.length, '宽'), svgButtons.add)
  add.title = '新建一页，或拖动画格到这里另起一页'
  target(add, nextPage)
  pagesBar.append(tabs, add)
  root.append(pagesBar)
  function toggle(label: string, key: string, path: string, on: boolean) {
    const control = button(
      label,
      () => {
        const enabled = control.getAttribute('aria-pressed') !== 'true'
        root.dataset[key] = String(enabled)
        control.setAttribute('aria-pressed', String(enabled))
        if (key === 'read') {
          select(selected)
          reveal()
        } else root.classList.toggle('no-' + key, !enabled)
      },
      path,
    )
    control.setAttribute('aria-pressed', String(on))
    controls.append(control)
  }
  const reading = root.dataset.read === 'true'
  toggle('对白', 'speech', bubblePath, root.dataset.speech !== 'false')
  toggle('标注', 'notes', pencil, root.dataset.notes !== 'false')
  toggle('连读', 'read', 'M3 4h18v6H3zM3 14h18v6H3z', reading)
  for (const [page, indices] of pages) {
    const tab = button('第 ' + page + ' 页', () => go(indices[0]))
    tab.setAttribute('aria-pressed', String(page === activePage))
    tab.append(el('small', indices.length + ' 格'))
    target(tab, page)
    tabs.append(tab)
    if (!reading && page !== activePage) continue
    const paper = el('div', '', 'paper')
    if (reading) {
      const pageName = el('div', '第 ' + page + ' 页', 'comic-page-name')
      paper.append(pageName)
    }
    let half = false
    indices.forEach((i, pos) => {
      const row = rows[i]
      const wide = isWide(row)
      const panel = el('div', '', 'comic' + (wide ? ' wide' : ''))
      panel.tabIndex = 0
      panel.setAttribute('role', 'group')
      panel.setAttribute('aria-label', '画格 ' + number(i))
      panel.setAttribute('aria-current', String(i === selected))
      panel.setAttribute('aria-pressed', String(i === selected))
      panel.onclick = () => go(i)
      panel.onkeydown = (event) => {
        if (event.target !== panel) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          go(i)
          get('.comic[aria-pressed=true]').focus({ preventScroll: true })
        }
      }
      dragSource(panel, i)
      target(panel, page, i)
      const art = reference(i)
      if (art) panel.append(art)
      else {
        const placeholder = button(row[1].trim() || '写下画格动作', () => {}, pencil)
        placeholder.className = 'comic-placeholder' + (row[2] ? ' has-speech' : '')
        placeholder.onclick = (e) => {
          e.stopPropagation()
          editText(ctx, placeholder, i, 1)
        }
        panel.append(placeholder)
      }
      const action = button(row[1] || '添加动作', () => {})
      action.className = 'comic-action'
      action.title = '编辑动作 · ' + row[1]
      action.onclick = (e) => {
        e.stopPropagation()
        editText(ctx, action, i, 1)
      }
      const speech = button('', () => {})
      speech.className = 'comic-dialogue'
      speech.setAttribute('aria-label', '编辑气泡 ' + number(i))
      speech.title = row[2] || '添加对白'
      speech.onclick = (e) => {
        e.stopPropagation()
        editText(ctx, speech, i, 2)
      }
      if (row[2]) speech.append(el('strong', row[2]))
      else {
        speech.classList.add('comic-add')
        speech.append(icon(svgButtons.add), '对白')
      }
      panel.append(el('b', number(i), 'comic-id'), speech)
      if (art) panel.append(action)
      if (dense(i)) panel.append(el('small', '超限', 'comic-flag'))
      paper.append(panel)
      half = !wide && !half
      if (half && (pos === indices.length - 1 || isWide(rows[indices[pos + 1]]))) {
        const slot = button('补一格', () => insert(page, i + 1, '窄'), svgButtons.add)
        slot.className = 'comic-slot'
        paper.append(slot)
        half = false
      }
    })
    root.append(paper)
  }
  const tab = tabs.querySelector<HTMLElement>('[aria-pressed=true]')!
  tabs.scrollLeft = tab.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2
  const issues = order.filter((i) => blank(i) || dense(i))
  const guide = el('div', '', 'comic-guide')
  guide.append(icon(pencil), el('small', '点按气泡或动作编辑 · 拖动画格调序，拖到页签换页'))
  if (issues.length) {
    const next = issues.find((i) => order.indexOf(i) > active) ?? issues[0]
    guide.append(button((blank(next) ? '空画格' : '对白超限') + ' · ' + number(next) + ' ↗', () => go(next)))
  }
  root.append(guide)
}
