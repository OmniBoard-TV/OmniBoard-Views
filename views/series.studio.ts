import { button, el, icon, pad, svgButtons } from '../src/studio.ts'
import type { Row, StudioContext } from '../src/types.ts'

export const episode = (i: number) => 'EP.' + pad(i + 1)
const sourceOf = (link: string) => (/^\d+$/.test(link.trim()) ? Number(link) - 1 : -1)
const removed = '来源已删除'

// Drafts store one-based episode numbers. Resolve them against the old row identities first.
export function reorder(before: Row[], after: Row[]) {
  const positions = new Map(after.map((row, i) => [row, i + 1]))
  const previous = new Set(before)
  for (const row of after) {
    if (!row[3]) continue
    const source = before[sourceOf(row[3])]
    if (!previous.has(row))
      row[3] = '' // A copy cannot also claim the original payoff.
    else if (source) row[3] = positions.has(source) ? String(positions.get(source)) : removed
  }
}

export function analyze(rows: Row[]) {
  const open = new Set<number>()
  const incoming = new Map<number, number>()
  const outgoing = new Map<number, number>()
  const issues = new Map<number, string>()
  rows.forEach(([, , hook, link], i) => {
    if (hook.trim()) open.add(i)
    const from = sourceOf(link)
    if (!link.trim()) return
    if (!rows[from]) issues.set(i, link === removed ? removed : '来源集号无效')
    else if (from >= i) issues.set(i, '伏笔 ' + episode(from) + ' 须在本集之前')
    else if (!rows[from][2].trim()) issues.set(i, episode(from) + ' 没有悬念')
    else if (outgoing.has(from))
      issues.set(i, episode(from) + ' 已由 ' + episode(outgoing.get(from)!) + ' 回收')
    else {
      incoming.set(i, from)
      outgoing.set(from, i)
      open.delete(from)
    }
  })
  return { open, incoming, outgoing, issues }
}

type Links = ReturnType<typeof analyze>
const pencil = 'M3 17l-1 5 5-1L21 7l-4-4zM14 6l4 4'
const prompts = ['谁遇到了什么阻碍？', '哪件事改变了局面？', '留给下一集什么问题？']

function sourcePicker({ rows, selected, app, change }: StudioContext, links: Links) {
  const label = app.querySelector<HTMLLabelElement>('.cells label:last-child')!
  const picker = el('select')
  const issue = links.issues.get(selected)
  const row = rows[selected]
  picker.add(new Option('不回收前集悬念', ''))
  if (issue) {
    const invalid = new Option(issue + ' · 请重选', 'invalid')
    invalid.disabled = true
    picker.add(invalid)
    picker.setAttribute('aria-invalid', 'true')
  }
  rows.forEach(([, , hook], i) => {
    if (i >= selected || !hook.trim()) return
    const taken = links.outgoing.get(i)
    if (taken === undefined || taken === selected)
      picker.add(new Option(episode(i) + '　' + hook, String(i + 1)))
  })
  picker.value = issue ? 'invalid' : row[3].trim() ? String(Number(row[3])) : ''
  picker.disabled = picker.length === 1
  picker.onchange = () => {
    row[3] = picker.value
    change()
    app.querySelector<HTMLSelectElement>('.cells select')!.focus()
  }
  label.querySelector('input,select')!.replaceWith(picker)
  app
    .querySelectorAll<HTMLTextAreaElement>('.cells textarea')
    .forEach((input, k) => (input.placeholder = prompts[k]))
}

function enableSorting(ctx: StudioContext, cards: HTMLElement[]) {
  const { rows, change, status, root } = ctx
  let drag = -1
  function move(from: number, to: number) {
    if (from < 0 || from === to || !rows[to]) return
    const before = rows.slice()
    rows.splice(to, 0, ...rows.splice(from, 1))
    reorder(before, rows)
    change(to)
    root.querySelector<HTMLButtonElement>('.card[aria-pressed=true]')?.focus()
    status('已移至 ' + episode(to) + (analyze(rows).issues.size ? '，请检查回收顺序' : '，集号已同步'))
  }
  cards.forEach((card, i) => {
    const handle = card.querySelector<HTMLButtonElement>('.card')!
    handle.title = '拖动调整集序，或按 Alt + ← / →'
    handle.setAttribute('aria-keyshortcuts', 'Alt+ArrowLeft Alt+ArrowRight')
    handle.draggable = true
    handle.onkeydown = (e) => {
      if (!e.altKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      move(i, i + (e.key === 'ArrowLeft' ? -1 : 1))
    }
    handle.ondragstart = (e) => {
      drag = i
      e.dataTransfer!.effectAllowed = 'move'
      e.dataTransfer!.setData('text/plain', episode(i))
    }
    handle.ondragend = () => {
      drag = -1
      cards.forEach((item) => item.classList.remove('drop'))
    }
    card.ondragover = (e) => {
      if (drag < 0 || drag === i) return
      e.preventDefault()
      card.classList.add('drop')
    }
    card.ondragleave = (e) => {
      if (!card.contains(e.relatedTarget as Node | null)) card.classList.remove('drop')
    }
    card.ondrop = (e) => {
      e.preventDefault()
      move(drag, i)
    }
  })
}

export function enhance(ctx: StudioContext) {
  const { rows, selected, app, root, controls, select, change, status, signal } = ctx
  const links = analyze(rows)
  const cards = Array.from(root.querySelectorAll<HTMLElement>('.episode'))
  const map = root.querySelector<HTMLElement>('.story-map')!
  const empty = root.querySelector('p')!
  const [all, unresolved] = controls.querySelectorAll('button')
  const ledger = el('section', '', 'series-links')
  const list = app.querySelectorAll<HTMLButtonElement>('#list > button')
  const field = (k: number) => app.querySelectorAll<HTMLElement>('.cells textarea,.cells select')[k]
  const openEditor = () => {
    if (!app.classList.contains('editing')) app.querySelector<HTMLButtonElement>('#edit')!.click()
  }
  const edit = (i: number, k: number) => {
    if (i !== selected) select(i)
    openEditor()
    field(k).focus()
  }
  function jump(i: number) {
    root.dataset.scope = 'all'
    select(i)
    root.querySelector<HTMLButtonElement>('.card[aria-pressed=true]')!.focus()
  }
  function filter(pending: boolean) {
    root.dataset.scope = pending ? 'open' : 'all'
    all.setAttribute('aria-pressed', String(!pending))
    unresolved.setAttribute('aria-pressed', String(pending))
    cards.forEach((card, i) => (card.hidden = pending && !links.open.has(i)))
    ledger
      .querySelectorAll<HTMLElement>('.series-thread')
      .forEach((line) => (line.hidden = pending && !line.hasAttribute('data-open')))
    empty.hidden = !pending || !!links.open.size
    ledger.hidden = !ledger.querySelector('.series-thread:not([hidden])')
    map.hidden = !empty.hidden
  }

  sourcePicker(ctx, links)
  all.onclick = () => filter(false)
  unresolved.onclick = () => {
    filter(true)
    if (links.open.size && !links.open.has(selected)) {
      select([...links.open][0])
      controls.querySelector<HTMLButtonElement>('button[aria-pressed=true]')?.focus()
    }
  }
  app.querySelector('#add')!.addEventListener('click', () => filter(false), { capture: true, signal })
  list.forEach((item, i) => {
    item.onclick = () => jump(i)
  })
  const editButton = app.querySelector<HTMLButtonElement>('#edit')!
  editButton.lastChild!.textContent = '编辑本集'
  app.querySelector('#editor-name')!.textContent = '分集编辑'
  app.querySelector('#add')!.lastChild!.textContent = '加一集'
  if (ctx.values.some((v) => v.trim())) {
    const title = button('', () => {
      openEditor()
      app.querySelector<HTMLInputElement>('.fields input')!.focus()
    })
    title.className = 'series-title'
    title.append(
      el('b', ctx.values[0].trim() || '未命名短剧'),
      el('span', ctx.values[1].trim()),
      icon(pencil),
    )
    root.prepend(title)
  }
  const heading = el('div', '', 'series-heading')
  heading.append(el('h3', '悬念追踪'), el('small', '伏笔 → 回收'))
  ledger.append(heading)
  cards.forEach((card, i) => {
    const row = rows[i]
    const cover = card.querySelector<HTMLButtonElement>('.card')!
    const banner = cover.querySelector<HTMLElement>('.episode-cover')!
    cover.setAttribute('aria-label', '选中第 ' + (i + 1) + ' 集')
    cover.onclick = () => {
      select(i)
      root.querySelector<HTMLButtonElement>('.card[aria-pressed=true]')!.focus({ preventScroll: true })
    }
    const destination = links.outgoing.get(i)
    const statusLabel = links.issues.has(i)
      ? '需修正'
      : links.open.has(i)
        ? '待回收'
        : destination !== undefined
          ? episode(destination) + ' 回收'
          : '未设悬念'
    const badge = el('span', statusLabel, 'series-badge')
    badge.toggleAttribute('data-resolved', destination !== undefined)
    banner.append(badge)
    card.toggleAttribute('data-open', links.open.has(i))
    card.toggleAttribute('data-issue', links.issues.has(i))
    card.replaceChildren(cover)
    cover.replaceChildren(banner)
    ;['冲突', '反转', '悬念'].forEach((label, k) => {
      const beat = button('', () => edit(i, k))
      beat.className = 'part'
      beat.title = row[k].trim() || prompts[k]
      beat.append(el('small', label), el('strong', beat.title), icon(pencil))
      beat.classList.toggle('unwritten', !row[k].trim())
      card.append(beat)
    })
    if (links.issues.has(i)) {
      const fix = button(links.issues.get(i)! + ' · 修改', () => edit(i, 3))
      fix.className = 'series-error'
      card.append(fix)
    }
    if (!row[2].trim()) return
    const line = el('div', '', 'series-thread')
    const target = destination
    line.toggleAttribute('data-open', target === undefined)
    const origin = button('', () => jump(i))
    origin.append(el('b', episode(i)), el('span', row[2]))
    origin.title = '查看第 ' + (i + 1) + ' 集的伏笔 · ' + row[2]
    line.append(origin, el('i'))
    if (target !== undefined) {
      const to = button('', () => jump(target))
      to.append(el('b', episode(target)), el('span', rows[target][1].trim() || '反转待写'))
      to.title = '第 ' + (target + 1) + ' 集回收 · ' + rows[target][1]
      line.append(to)
    } else {
      const available = rows.flatMap((item, index) => (index > i && !item[3].trim() ? [index] : []))
      const next = (at: number) => {
        if (at === rows.length) {
          if (rows.length >= 120) return status('最多可编辑 120 集')
          rows.push(['', '', '', ''])
        }
        rows[at][3] = String(i + 1)
        root.dataset.scope = 'all'
        change(at)
        openEditor()
        root.querySelector('.card[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' })
        app
          .querySelector('#list [aria-current=true]')
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        field(rows[at][0].trim() ? 1 : 0).focus()
        status(episode(at) + ' 将回收 ' + episode(i) + ' 的悬念')
      }
      if (available.length) {
        const pick = el('select')
        pick.setAttribute('aria-label', '安排第 ' + (i + 1) + ' 集悬念的回收集')
        pick.add(new Option('选择回收集…', ''))
        for (const k of available) pick.add(new Option(episode(k) + '　' + rows[k][0], String(k)))
        if (rows.length < 120) pick.add(new Option('续写一集回收', String(rows.length)))
        pick.onchange = () => {
          if (pick.value) next(Number(pick.value))
        }
        line.append(pick)
      } else {
        const add = button('续写一集回收', () => next(rows.length), svgButtons.add)
        add.disabled = rows.length >= 120
        line.append(add)
      }
    }
    ledger.append(line)
  })
  root.append(ledger)
  enableSorting(ctx, cards)
  filter(root.dataset.scope === 'open' && links.open.has(selected))
}
