import type { Row, StudioContext } from '../src/types.ts'
import { el, button, pad, icon, svgButtons } from '../src/studio.ts'
import { distinct, stat } from '../src/tools.ts'

const names = ['开场', '证据', '行动']
const codes = ['H', 'P', 'C']
const same = (a: Row, b: Row) => a.every((v, j) => v === b[j])
const clean = (row: Row) => row.map((v) => v.trim())
type Batch = { limit: string; picks: Row[]; manual: boolean }

// The second setting remains a plain number for automatic batches. Handpicked
// batches save exact copy so reordering or deleting a source cannot retarget it.
function readBatch(value: string): Batch {
  if (value.startsWith('{')) {
    try {
      const data = JSON.parse(value)
      if (
        typeof data.limit === 'string' &&
        Array.isArray(data.picks) &&
        data.picks.length <= 100 &&
        data.picks.every(
          (r: unknown) => Array.isArray(r) && r.length === 3 && r.every((s) => typeof s === 'string'),
        )
      ) {
        return { limit: data.limit, picks: data.picks, manual: true }
      }
    } catch {
      /* Invalid settings are reported by campaignOutput. */
    }
  }
  return { limit: value, picks: [], manual: false }
}

function campaign(rows: Row[], setting = '12') {
  const pools = names.map((_, i) => distinct(rows.map((r) => r[i])))
  const [hooks, proofs, actions] = pools
  const count = hooks.length * proofs.length * actions.length
  const { limit, picks, manual } = readBatch(setting)
  const max = Number(limit)
  const valid = Number.isInteger(max) && max >= 1 && max <= 100
  const id = (row: Row) => {
    const [h, p, c] = row.map((value, j) => pools[j].indexOf(value))
    return Math.min(h, p, c) < 0 ? '' : 'V' + pad((h * proofs.length + p) * actions.length + c + 1)
  }
  const auto = Array.from({ length: valid ? Math.min(max, count) : 0 }, (_, i) => [
    hooks[Math.floor(i / (proofs.length * actions.length))],
    proofs[Math.floor(i / actions.length) % proofs.length],
    actions[i % actions.length],
  ])
  const batch = manual ? picks : auto
  const issue = !valid
    ? '最多版本请填写 1 至 100 的整数'
    : picks.length > max
      ? '所选数量超过上限，请移除部分版本或调高最多版本'
      : picks.some((r) => !id(r))
        ? '入选文案已变动，请移除失效版本并重新选择'
        : manual && !picks.length
          ? '请选入版本，或恢复自动组合'
          : !count
            ? '请补充' + names.filter((_, j) => !pools[j].length).join('、') + '文案'
            : ''
  return { pools, count, id, picks, max, valid, limit, batch, issue, manual }
}

export function campaignOutput(rows: Row[], [name, setting]: string[]) {
  const { pools, count, id, batch, manual, issue } = campaign(rows, setting)
  const variants = [...new Map(batch.map((r) => [id(r), r])).entries()]
  const lines = variants.map(([key, row]) => {
    const source = row.map((s, j) => codes[j] + pad(pools[j].indexOf(s) + 1)).join(' / ')
    return key + '　' + source + '\n' + row.map((s, j) => names[j] + '　' + s).join('\n')
  })
  return {
    stats: [
      stat('开场', pools[0].length),
      stat('去重组合', count),
      stat(manual ? '手选交付' : '自动交付', issue ? 0 : lines.length),
    ],
    invalid: Boolean(issue),
    output: issue || [name, ...lines].filter(Boolean).join('\n\n'),
  }
}

type Trial = { axis: number; shared: Row; alternative?: string; snapshot: Row }
const trials = new WeakMap<Row, Trial>()

export function campaignStudio(ctx: StudioContext) {
  const { rows, values, selected, root, controls, app, change, status, reference, signal } = ctx
  const source = rows[selected]
  const { pools, id, picks, limit, valid, max, issue, manual } = campaign(rows, values[1])
  const trial: Trial = trials.get(source) ?? { axis: 0, shared: [], snapshot: [...source] }
  if (!trials.has(source) && selected === 0 && picks[0] && id(picks[0])) {
    trial.shared = [...picks[0]]
    const other = picks.find((p) => id(p) && p.filter((s, j) => s !== trial.shared[j]).length === 1)
    if (other) {
      trial.axis = other.findIndex((s, j) => s !== trial.shared[j])
      trial.alternative = other[trial.axis]
    }
  }
  for (let j = 0; j < 3; j++) if (trial.snapshot[j] !== source[j]) trial.shared[j] = ''
  trial.snapshot = [...source]
  trials.set(source, trial)
  const { axis, shared } = trial
  const base = clean(source).map((v, j) =>
    pools[j].includes(shared[j]) ? shared[j] : v || pools[j][0] || '',
  )
  const test = [...base]
  const candidate = trial.alternative
  test[axis] =
    candidate && candidate !== base[axis] && pools[axis].includes(candidate)
      ? candidate
      : pools[axis].find((s) => s !== base[axis]) || ''
  const complete = Boolean(id(base))
  const current = (r: Row) => picks.some((p) => same(p, r))
  const refresh = (focus: string) => {
    campaignStudio(ctx)
    root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true })
  }
  function save(next?: Row[], cap = limit) {
    values[1] = next ? JSON.stringify({ limit: cap, picks: next }) : cap
    change()
  }
  function include(...entries: Row[]) {
    const next = [...picks]
    for (const r of entries) if (!next.some((p) => same(p, r))) next.push(r)
    if (!valid || next.length > max) {
      status('请先调高最多版本，最多可选 100 个。')
      app.querySelector<HTMLInputElement>('.fields label:last-child input')?.focus()
      return
    }
    save(next)
    status('已切换为手选交付 · 共 ' + next.length + ' 个版本')
  }
  const input = app.querySelector<HTMLInputElement>('.fields label:last-child input')!
  input.inputMode = 'numeric'
  input.placeholder = '1 – 100'
  input.setAttribute('aria-invalid', String(!valid || picks.length > max))
  if (manual) {
    input.value = limit
    input.oninput = () => {
      const cursor = input.selectionStart
      save(picks, input.value)
      const active = app.querySelector<HTMLInputElement>('.fields label:last-child input')!
      active.focus({ preventScroll: true })
      active.setSelectionRange(cursor, cursor)
    }
  }
  const toggle = (row: Row) => (current(row) ? save(picks.filter((p) => !same(p, row))) : include(row))
  const pair = button('选入这组 A/B', () => include(base, test), svgButtons.add)
  pair.disabled = !id(test) || !complete || (current(base) && current(test))
  pair.title = '只交付手选版本，可在下方恢复自动组合'
  pair.className = 'ab-include'
  const apply = button('应用此组合', () => {
    const index = rows.findIndex((r) => same(clean(r), test))
    if (index >= 0) {
      ctx.select(index)
      status('已定位相同组合，未重复添加。')
    } else if (!source.some((s) => s.trim())) {
      source.splice(0, 3, ...test)
      change()
    } else if (rows.length < 120) {
      rows.push([...test])
      change(rows.length - 1)
      app.querySelector('#list [aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      status('已将 B 另存为素材组合，保留原稿。')
    } else status('已达 120 行，请先整理素材。')
  })
  apply.disabled = !id(test) || same(test, clean(source))
  apply.title = '将 B 另存为素材组合，已有相同组合时直接定位'
  controls.replaceChildren(apply, pair)

  function edit(row: Row, j: number, isB: boolean) {
    const original = row[j]
    const adding = isB && j === axis && !original
    const owner =
      original && original !== source[j].trim() ? rows.findIndex((r) => r[j].trim() === original) : selected
    const dialog = el('dialog', '', 'ab-edit')
    const field = el('textarea')
    field.value = original
    field.maxLength = 3500
    field.setAttribute('aria-label', '修改' + names[j])
    const note = el(
      'small',
      adding
        ? '保留 A 的其余两项，另存为新素材。'
        : '修改素材 ' + pad(owner + 1) + '，使用它的版本会同步更新。',
    )
    const nav = el('nav')
    const updatesBatch = picks.some((p) => p[j] === original)
    const commit = button(adding ? '创建 B 版' : updatesBatch ? '保存并更新交付' : '保存文案', () => {
      const value = field.value.trim()
      if (!value || (isB && j === axis && value === base[j]) || (!isB && j === axis && value === test[j])) {
        note.textContent = '请填写文案，并保持 A、B 的测试项不同。'
        field.focus()
        return
      }
      if (adding) {
        if (rows.length >= 120) {
          note.textContent = '已达 120 行，请先整理素材。'
          return
        }
        const next = [...base]
        next[j] = value
        if (!rows.some((r) => same(clean(r), next))) rows.push(next)
      } else rows[owner][j] = value
      trial.snapshot = [...source]
      if (j === axis && isB) trial.alternative = value
      else shared[j] = value
      dialog.close()
      if (updatesBatch) {
        const next: Row[] = []
        for (const p of picks) {
          if (p[j] === original) p[j] = value
          if (!next.some((item) => same(item, p))) next.push(p)
        }
        save(next)
      } else change()
      root
        .querySelector<HTMLElement>('[data-copy=' + (isB ? 'B' : 'A') + j + ']')
        ?.focus({ preventScroll: true })
    })
    field.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing && !e.shiftKey) {
        e.preventDefault()
        commit.click()
      }
    }
    nav.append(
      button('取消', () => dialog.close()),
      commit,
    )
    dialog.append(el('h2', (adding ? '新增' : '编辑') + names[j]), field, note, nav)
    app.append(dialog)
    dialog.onclose = () => dialog.remove()
    signal.addEventListener('abort', () => dialog.remove(), { once: true })
    dialog.showModal()
    field.select()
  }

  function card(row: Row, isB: boolean) {
    const side = isB ? 'B' : 'A'
    const card = el('section', '', 'ab-card')
    const head = el('div', '', 'ab-head')
    const choose = button(
      current(row) ? '已选入' : '选入',
      () => toggle(row),
      current(row) ? 'M4 12l5 5L20 6' : svgButtons.add,
    )
    choose.disabled = !id(row)
    choose.setAttribute('aria-label', side + ' 版' + (current(row) ? '移出交付' : '选入交付'))
    choose.setAttribute('aria-pressed', String(current(row)))
    head.append(
      el('b', side),
      el('strong', isB ? '测试版' : '基准版'),
      el('small', id(row) || '待补充'),
      choose,
    )
    const ad = el('div', '', 'ad')
    const art = reference(selected)
    if (art) ad.append(art)
    const copy = el('div', '', isB ? 'copy ab-copy' : 'ab-copy')
    copy.append(el('small', values[0].trim() || '广告预览'))
    row.forEach((s, j) => {
      const text = el(
        (['strong', 'p', 'span'] as const)[j],
        s || (isB && j === axis ? '＋ 新增' : '填写') + names[j],
      )
      text.tabIndex = 0
      text.dataset.copy = side + j
      if (j === 0 && /[，、：]/.test(s)) text.dataset.phrase = ''
      text.setAttribute('role', 'button')
      text.setAttribute('aria-label', side + ' 版编辑' + names[j])
      text.title = (s || '') + ' · 点击编辑' + (j === axis ? '' : '两版共享的') + names[j]
      text.onclick = () => edit(row, j, isB)
      text.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          text.click()
        }
      }

      if (!s) text.classList.add('ab-placeholder')
      copy.append(text)
    })
    ad.append(copy)
    card.append(head, ad)
    return card
  }
  const views = el('div', '', 'ab-views')
  views.append(card(base, false), card(test, true))
  const matrix = el('div', '', 'ab-matrix')
  const heading = el('div', '', 'ab-config')
  heading.append(el('strong', '测试变量'))
  names.forEach((label, j) => {
    const tab = button(label, () => {
      if (j === axis) return
      trial.axis = j
      trial.alternative = undefined
      refresh('.ab-config button:nth-of-type(' + (j + 1) + ')')
    })
    tab.setAttribute('aria-pressed', String(axis === j))
    heading.append(tab)
  })
  heading.append(el('small', '点击画面文字编辑 · 其余两项同步'))
  matrix.append(heading)
  pools.forEach((pool, j) => {
    const group = el('div', '', 'options')
    const label = el('small', names[j])
    label.prepend(
      icon(
        axis === j
          ? 'M4 5h6l10 14m-4 0h4v-4M4 19h6l3-4m3-7 4-3h-4m4 0v4'
          : 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
      ),
    )
    group.append(label)
    pool.forEach((s, k) => {
      const b = button('', () => {
        if (j === axis) {
          if (s === base[j]) {
            if (!test[j]) {
              edit(test, j, true)
              return
            }
            shared[j] = test[j]
          }
          trial.alternative = s
        } else shared[j] = s
        refresh('[data-option="' + j + '-' + k + '"]')
      })
      b.dataset.option = j + '-' + k
      b.title = s + (j === axis ? (s === base[j] ? ' · 对调 A 和 B' : ' · 设为 B') : ' · 两版同步替换')
      const mark = j === axis ? (s === base[j] ? 'A' : s === test[j] ? 'B' : '') : ''
      b.append(el('small', codes[j] + pad(k + 1)), el('span', s))
      if (mark) b.append(el('b', mark, 'ab-' + mark))
      b.setAttribute('aria-pressed', String(s === test[j] || s === base[j]))
      group.append(b)
    })
    if (!pool.length || (axis === j && !test[j])) {
      const add = Boolean(pool.length)
      group.append(
        button(
          (add ? '新增 B 版' : '填写') + names[j],
          () => edit(add ? test : base, j, add),
          svgButtons.add,
        ),
      )
    }
    matrix.append(group)
  })
  root.replaceChildren(views, matrix)
  if (manual || issue) {
    const tray = el('div', '', 'ab-tray')
    tray.append(el('small', issue || '仅交付手选版本'))
    picks.forEach((r, i) => {
      const b = button((id(r) || '失效 ' + (i + 1)) + ' ×', () => save(picks.filter((_, k) => k !== i)))
      b.title = '移出 · ' + r.join(' / ')
      b.setAttribute('aria-label', '移出 ' + (id(r) || '失效版本 ' + (i + 1)))
      tray.append(b)
    })
    if (manual) tray.append(button('恢复自动组合', () => save()))
    views.after(tray)
  }
}
