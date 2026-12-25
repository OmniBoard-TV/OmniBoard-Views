import { el, button, icon, pad, svgButtons } from './studio'
import { picture } from './scenery'
import { checks, changes, sequence } from '../views/continuity.ts'
import type { Board } from './boards'
import type { Row } from './types'

const paths = [
  'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
  'M8 3a4 4 0 0 0 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5Z',
]
const photo = 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
const next = 'M4 12h16m-6-6 6 6-6 6'
const check = 'M5 12l4 4L19 6'

type Session = {
  pair?: Row[]
  wipe?: boolean
  split?: string
}
const sessions = new WeakMap<Row[], Session>()

function labelled(label: string, run: () => void, path: string) {
  const b = button('', run, path)
  b.title = label
  b.setAttribute('aria-label', label)
  return b
}

export function continuity(board: Board) {
  const { root, controls, rows, selected, select, change } = board
  const app = root.closest('main')!
  const get = (query: string) => app.querySelector<HTMLElement>(query)!
  get('#hint').textContent = window.omni
    ? '草稿需手动保存 · 参考图仅在本次预览中可用。'
    : 'Enter 确认 · Esc 取消修改 · 核对单按拍摄顺序导出，参考图仅供本次预览。'
  const session: Session = sessions.get(rows) ?? {}
  sessions.set(rows, session)
  const { records } = sequence(rows)
  const name = records[selected].scene
  const group = records.flatMap((r, i) => (name && name === r.scene ? [i] : []))
  const pos = group.indexOf(selected)
  const pinned = session.pair?.map((r) => rows.indexOf(r))
  const pair =
    pinned?.includes(selected) && pinned.every((i) => group.includes(i))
      ? pinned
      : pos > 0
        ? [group[pos - 1], selected]
        : [selected, ...group.slice(1, 2)]
  const [a, b] = pair
  const dual = pair.length === 2
  session.pair = dual ? pair.map((i) => rows[i]) : undefined
  const diff = dual ? changes(rows[a], rows[b]) : []
  const count = diff.filter(Boolean).length
  const table = el('div', '', 'matches')
  table.classList.toggle('solo', !dual)

  function focus(query: string) {
    root.querySelector<HTMLElement>(query)?.focus({ preventScroll: true })
  }
  function switchPair(first: number, second: number, index: number, query: string) {
    session.pair = [rows[first], rows[second]]
    select(index)
    focus(query)
  }
  function editScene() {
    if (app.classList.contains('focus')) get('#focus').click()
    if (!app.classList.contains('editing')) get('#edit').click()
    get('#rows input').focus()
  }
  function another() {
    if (!name) return editScene()
    if (rows.length >= 120) return get('#add').click()
    const index = rows.push([name, '', '', '']) - 1
    session.pair = [rows[group.at(-1)!], rows[index]]
    change(index)
    focus('[data-cell="1-1"]')
    get('#list [aria-current=true]').scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  app.querySelectorAll<HTMLElement>('#list > button').forEach((item, i) => {
    const role = pair.indexOf(i)
    const r = records[i]
    const mark = r.diff.filter(Boolean).length
    const meta = item.querySelector('small')!
    meta.textContent = mark
      ? mark + ' 处差异'
      : r.missing
        ? '待补录'
        : r.previous !== undefined
          ? '记录一致'
          : rows[i][1]
    if (mark) meta.className = 'flagged'
    if (role >= 0) item.append(el('span', role ? 'B' : 'A', 'pair-id'))
  })

  const info = el('div', '', 'scene-id')
  info.append(el('strong', name || '未命名场景'), el('small', name ? group.length + ' 次拍摄' : '待登记'))
  controls.append(info)
  const compare = drawMonitor(board, pair, diff, session, another)
  const tools = el('div', '', 'check-tools')
  tools.append(el('h3', '现场核对'))
  const missing = checks.filter((_, j) => pair.some((i) => !rows[i][j + 1].trim())).length
  if (dual) {
    const status = count ? count + ' 处差异' : missing ? missing + ' 项待补录' : '记录一致'
    let cursor = 0
    const jump = button(
      status,
      () => {
        const candidates = Array.from(table.querySelectorAll<HTMLInputElement>('input')).filter((cell) => {
          if (!cell.value.trim()) return true
          const [side, field] = cell.dataset.cell!.split('-').map(Number)
          return side === 1 && diff[field - 1] && rows[a][field].trim()
        })
        candidates[cursor++ % candidates.length]?.focus()
      },
      count ? 'M9 3H3v6m12-6h6v6M9 21H3v-6m12 6h6v-6M12 9v6m-3-3h6' : check,
    )
    jump.className = 'difference'
    jump.disabled = !count && !missing
    jump.title = jump.disabled ? '请另行确认参考图' : '逐项定位待核对记录'
    tools.append(jump)
  }
  const actions = el('div', '', 'scene-actions')
  const pending = records.flatMap((r, i) =>
    r.diff.some(Boolean) && !(pair.includes(i) && pair.includes(r.previous!)) ? [i] : [],
  )
  if (pending.length) {
    const index = pending.find((n) => n > (b ?? a)) ?? pending[0]
    const target = records[index]
    const jump = button(
      '下一组差异',
      () =>
        switchPair(target.previous!, index, index, '[data-cell="1-' + (target.diff.indexOf(true) + 1) + '"]'),
      next,
    )
    jump.title = target.scene + ' · 场次 ' + pad(index + 1)
    actions.append(jump)
  }
  if (dual) actions.append(button('续拍同场', another, svgButtons.add))
  tools.append(actions)

  const heads = el('div', '', 'check-head')
  heads.append(el('small', '核对项'))
  for (const [side, i] of pair.entries()) {
    const title = el('div', '', 'shot-label')
    title.append(el('b', side ? 'B' : 'A'))
    const shotName = (index: number) => '场次 ' + pad(index + 1)
    if (group.length > 2) {
      const pick = el('select')
      pick.setAttribute('aria-label', side ? '选择 B 场次' : '选择 A 场次')
      pick.dataset.pick = String(side)
      for (const n of group)
        if (n !== pair[1 - side]) pick.append(new Option(shotName(n), String(n), false, i === n))
      pick.onchange = () => {
        const n = +pick.value
        switchPair(side ? a : n, side ? n : b, n, '[data-pick="' + side + '"]')
      }
      title.append(pick)
    } else title.append(el('span', shotName(i)))
    if (dual) title.append(el('small', side ? '对照' : '基准'))
    heads.append(title)
    if (!side && dual)
      heads.append(
        labelled(
          '交换 A、B 场次',
          () => switchPair(b, a, b, '.check-head button'),
          'M3 8h18l-4-4m4 12H3l4 4',
        ),
      )
  }
  table.append(heads)
  checks.forEach((label, j) => {
    const field = j + 1
    const line = el('div', '', 'match-line')
    const caption = el('span', label)
    caption.prepend(icon(paths[j]))
    line.append(caption)
    if (diff[j]) caption.dataset.diff = pad(diff.slice(0, field).filter(Boolean).length)
    for (const [side, i] of pair.entries()) {
      const cell = el('input')
      const original = rows[i][field]
      cell.value = original
      cell.dataset.cell = side + '-' + field
      cell.placeholder = '填写记录'
      cell.maxLength = 3500
      cell.setAttribute('aria-label', pad(i + 1) + ' 场 ' + label)
      cell.title = original
      if (diff[j]) cell.className = 'changed'
      editCell(cell, rows[i], field, () => change(i), root, get('#state'))
      line.append(cell)
      if (!side && dual) {
        if (diff[j]) {
          const use = button('沿用 A', () => {
            const row = rows[b]
            row[field] = rows[a][field]
            change(b)
            focus('.match-line:nth-child(' + (field + 1) + ')')
          })
          use.append(icon(next))
          use.className = 'carry'
          use.disabled = !rows[a][field].trim()
          use.setAttribute('aria-label', '沿用 A 的' + label)
          use.title = use.disabled ? '请先补录 A' : '将 A 的' + label + '填入 B'
          line.append(use)
        } else {
          const mark = el('div', '', 'synced')
          mark.title = original.trim() ? '记录一致' : '均待补录'
          mark.append(icon(original.trim() ? check : 'M6 12h12'))
          line.append(mark)
        }
      }
    }
    line.tabIndex = -1
    table.append(line)
  })
  root.append(compare, tools, table)
}

function drawMonitor(
  { root, controls, rows, selected, reference, select }: Board,
  pair: number[],
  diff: boolean[],
  session: Session,
  another: () => void,
) {
  const dual = pair.length === 2
  const name = rows[selected][0].trim()
  const compare = el('div', '', 'compare')
  function choosePhoto(i: number) {
    if (i !== selected) select(i)
    root.closest('main')!.querySelector<HTMLInputElement>('.references input')!.click()
  }
  const split = button('并排', () => switchMode(false), 'M2 4h8v16H2zM14 4h8v16h-8z')
  const wipe = button('滑动对照', () => switchMode(true), 'M3 4h18v16H3zM12 1v22M6 12h3m6 0h3')
  const slider = el('input')
  slider.type = 'range'
  slider.value = session.split ?? '50'
  slider.setAttribute('aria-label', '对照分界线')
  function slide() {
    session.split = slider.value
    compare.style.setProperty('--split', slider.value + '%')
    slider.setAttribute('aria-valuetext', 'A ' + slider.value + '%，B ' + (100 - Number(slider.value)) + '%')
  }
  slider.oninput = slide
  function switchMode(on: boolean, interactive = true) {
    session.wipe = on
    compare.classList.toggle('wipe', on)
    split.setAttribute('aria-pressed', String(!on))
    wipe.setAttribute('aria-pressed', String(on))
    slider.hidden = !on
    for (const frame of compare.querySelectorAll<HTMLElement>('.take,.replace-photo')) frame.inert = on
    if (on && interactive) slider.focus()
  }
  const shots = pair.map((i) => picture(reference, i))
  const canWipe = dual && shots.every((s) => !s.classList.contains('empty-image'))
  if (canWipe) {
    const modes = el('div', '', 'modes')
    modes.append(split, wipe)
    controls.append(modes)
  }
  for (const [side, i] of pair.entries()) {
    const shot = shots[side]
    const empty = shot.classList.contains('empty-image')
    const frame = button('', () => {
      if (empty) choosePhoto(i)
      else {
        select(i)
        root.querySelector<HTMLElement>('.take[data-side="' + side + '"]')?.focus({ preventScroll: true })
      }
    })
    frame.className = 'take'
    frame.dataset.side = String(side)
    frame.setAttribute('aria-label', (empty ? '选参考图 · ' : '') + '选择场次 ' + pad(i + 1))
    const slate = el('span', '', 'slate')
    slate.append(el('b', side ? 'B' : 'A'), el('span', '场次 ' + pad(i + 1)))
    if (empty) shot.replaceChildren(icon(photo), el('b', '选参考图'), el('small', '仅用于本次对照'))
    frame.append(shot, slate)
    const sample = shot.dataset.frame
    if (
      diff[1] &&
      ((sample === '3' && rows[i][2] === '信封在桌面右边') ||
        (sample === '4' && rows[i][2] === '信封在桌面左边'))
    ) {
      const ring = el('span', '', 'ring')
      ring.style.left = sample === '3' ? '80.5%' : '20%'
      ring.style.top = sample === '3' ? '79%' : '71%'
      ring.append(el('b', pad(1 + Number(diff[0]))))
      ring.title = '定位道具记录'
      ring.onclick = (e) => {
        e.stopPropagation()
        root.querySelector<HTMLElement>('[data-cell="' + side + '-2"]')?.focus()
      }
      frame.append(ring)
    }
    compare.append(frame)
  }
  if (!dual) {
    const waiting = el('div', '', 'waiting')
    waiting.append(
      el('strong', name ? '准备下一次拍摄' : '开始第一条场记'),
      el('small', name ? '同名场景可逐项核对' : '同名场景会自动配对'),
      button(name ? '续拍同场' : '填写场景名', another, svgButtons.add),
    )
    compare.append(waiting)
  }
  for (const [side, i] of pair.entries()) {
    if (shots[side].classList.contains('empty-image')) continue
    const replace = labelled('更换场次 ' + pad(i + 1) + ' 参考图', () => choosePhoto(i), photo)
    replace.className = 'replace-photo'
    replace.dataset.side = String(side)
    compare.append(replace)
  }
  const handle = el('span', '', 'wipe-handle')
  handle.append(icon('M9 7l-5 5 5 5m6-10 5 5-5 5'))
  compare.append(slider, handle)
  slide()
  switchMode(canWipe && !!session.wipe, false)

  return compare
}

// Typing updates the draft immediately for Ctrl+S. Defer the redraw until a
// pointer click finishes so replacing the table cannot swallow the next action.
function editCell(
  cell: HTMLInputElement,
  row: Row,
  field: number,
  commit: () => void,
  root: HTMLElement,
  state: HTMLElement,
) {
  const initial = row[field]
  let dirty = false
  let pointer = false
  const refresh = () => {
    if (!cell.isConnected || !dirty || document.activeElement === cell) return
    const target = document.activeElement
    const nextCell = target instanceof HTMLElement && root.contains(target) && target.dataset.cell
    const carry = target?.closest('.carry')?.getAttribute('aria-label')
    commit()
    if (nextCell)
      root.querySelector<HTMLElement>('[data-cell="' + nextCell + '"]')?.focus({ preventScroll: true })
    if (carry) root.querySelector<HTMLElement>('[aria-label="' + carry + '"]')?.focus({ preventScroll: true })
  }
  cell.onfocus = () => {
    const controller = new AbortController()
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!dirty || event.target === cell) return
        pointer = true
        const up = () => {
          pointer = false
          setTimeout(refresh)
        }
        const stop = new AbortController()
        for (const key of ['pointerup', 'pointercancel'])
          document.addEventListener(
            key,
            () => {
              stop.abort()
              up()
            },
            { once: true, signal: stop.signal, capture: true },
          )
      },
      { signal: controller.signal, capture: true },
    )
    cell.onblur = (event) => {
      controller.abort()
      if (pointer || !dirty) return
      if (event.relatedTarget) setTimeout(refresh)
      else refresh()
    }
  }
  cell.oninput = () => {
    dirty = true
    row[field] = cell.value
    state.textContent = '未保存'
  }
  cell.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Escape' || e.key === 'Enter') {
      if (e.key === 'Escape') {
        row[field] = initial
        cell.value = initial
      }
      e.stopPropagation()
      cell.blur()
      root
        .querySelector<HTMLElement>('.match-line:nth-child(' + (field + 1) + ')')
        ?.focus({ preventScroll: true })
    }
  }
}
