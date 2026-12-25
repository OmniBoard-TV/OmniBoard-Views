import type { Row, StudioContext } from '../src/types'
import { button, el, pad, icon } from '../src/studio.ts'
import { clock } from '../src/tools.ts'

const seconds = (ms: number) => String(ms / 1000)
const ms = (s: string) => (s.trim() ? Math.round(Number(s) * 1000) : NaN)
const count = (text: string) => Array.from(text.replace(/\s/g, '')).length

// All validation and edits use integer milliseconds, including SRT boundaries.
export function review(rows: Row[], [offset, max]: string[]) {
  const shift = ms(offset)
  const limit = Number(max)
  const badOffset = !Number.isFinite(shift) || Math.abs(shift) >= 360000000
  const setting = badOffset
    ? '整体偏移须在 ±100 小时以内'
    : !Number.isFinite(limit) || limit <= 0
      ? '字/秒上限须大于 0'
      : ''
  let previous = 0
  const cues = rows.map(([a, b, source, translation], i) => {
    const start = ms(a) + shift,
      end = ms(b) + shift
    const length = Math.max(count(source), count(translation))
    const duration = end - start
    const rate = duration > 0 ? (length * 1000) / duration : 0
    const needed = Math.ceil((length * 1000) / limit)
    const earliest = previous
    const timing = !Number.isFinite(start + end)
      ? '请填写起止时间'
      : start < 0
        ? '偏移后早于零点'
        : end >= 360000000
          ? '结束时间须小于 100 小时'
          : duration <= 0
            ? '结束须晚于开始'
            : start < previous
              ? '与前文重叠 ' + seconds(previous - start) + ' 秒'
              : ''
    const error =
      timing ||
      (!length
        ? '请填写原文或译文'
        : [source, translation].some((s) => /\n\s*\n/.test(s.trim()))
          ? '请删除字幕内的空行'
          : '')
    if (Number.isFinite(end) && end < 360000000) previous = Math.max(previous, end)
    const fast = !setting && duration > 0 && duration < needed
    return { i, start, end, rate, needed, earliest, timing, error, fast }
  })
  return { shift, setting, badOffset, cues }
}

function parseSrt(input: string, bilingual: boolean) {
  const blocks = input
    .replace(/\r\n?/g, '\n')
    .trim()
    .split(/\n[ \t]*\n+/)
  if (blocks.length > 120) throw Error('一次最多导入 120 条，请分段导入。')
  return blocks.map((block, i) => {
    const lines = block.trim().split('\n')
    if (/^\d+$/.test(lines[0].trim())) lines.shift()
    const times =
      lines
        .shift()
        ?.trim()
        .split(/\s*-->\s*/) || []
    const fail = '第 ' + (i + 1) + ' 条'
    if (times.length !== 2 || !lines.length || lines.some((line) => /\d+:\d+:\d+[,.]\d+\s*-->/.test(line)))
      throw Error(fail + ' 格式有误，请检查时间码、字幕正文和条目间的空行。')
    const [start, end] = times.map((t) => {
      const m = /^(\d{1,2}):([0-5]\d):([0-5]\d)[,.](\d{1,3})$/.exec(t)
      if (!m) throw Error(fail + ' 的时间码格式应为 00:00:00,000。')
      return seconds((+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000 + +m[4].padEnd(3, '0'))
    })
    const row = [start, end, bilingual ? lines.shift()! : lines.join('\n'), bilingual ? lines.join('\n') : '']
    if (row.some((v) => v.length > 3500)) throw Error(fail + ' 超过 3500 字，请拆分。')
    return row
  })
}

function modal(ctx: StudioContext, title: string) {
  const dialog = el('dialog', '', 'sub-dialog')
  dialog.setAttribute('aria-label', title)
  dialog.append(el('h2', title))
  const nav = el('nav')
  nav.append(button('取消', () => dialog.close()))
  dialog.onclose = () => dialog.remove()
  ctx.signal.addEventListener('abort', () => dialog.remove(), { once: true })
  ctx.app.append(dialog)
  dialog.showModal()
  return { dialog, nav }
}

export function importButton(ctx: StudioContext) {
  return button(
    '导入 SRT',
    () => {
      const { dialog, nav } = modal(ctx, '导入 SRT 字幕')
      const file = el('input')
      file.type = 'file'
      file.accept = '.srt'
      file.setAttribute('aria-label', '选择 SRT 文件')
      const area = el('textarea')
      area.placeholder = '粘贴 SRT 内容\n\n1\n00:00:00,000 --> 00:00:02,000\n雨停了。\nThe rain stopped.'
      area.setAttribute('aria-label', 'SRT 内容')
      const mode = el('select')
      mode.setAttribute('aria-label', '字幕分行方式')
      mode.add(new Option('双语 · 首行原文，其余为译文', 'both'))
      mode.add(new Option('单语 · 保留原文换行', 'original'))
      if (ctx.rows.some((r) => r[2].trim()))
        mode.add(new Option('配对译文 · 按顺序覆盖译文，保留原时间', 'pair'))
      const note = el('small')
      note.setAttribute('role', 'status')
      let entries: Row[] = []
      const apply = button('确认导入', () => {
        if (!entries.length) return
        dialog.close()
        if (mode.value === 'pair') ctx.rows.forEach((r, i) => (r[3] = entries[i][2]))
        else {
          ctx.rows.splice(0, ctx.rows.length, ...entries)
          ctx.values[0] = '0'
        }
        ctx.change(0)
        ctx.app.querySelector('#list')?.scrollTo(0, 0)
        ctx.status('已导入 ' + entries.length + ' 条字幕，可撤销。')
      })
      function check(error = '') {
        apply.disabled = true
        entries = []
        note.textContent = error || '选择 UTF-8 文件或粘贴文本，最多 120 条。'
        if (!area.value.trim() || error) return
        try {
          entries = parseSrt(area.value, mode.value === 'both')
          const pair = mode.value === 'pair'
          if (pair && entries.length !== ctx.rows.length)
            throw Error('译文有 ' + entries.length + ' 条，须与原文 ' + ctx.rows.length + ' 条一致。')
          const mismatched =
            pair &&
            entries.some((row, i) => ms(row[0]) !== ms(ctx.rows[i][0]) || ms(row[1]) !== ms(ctx.rows[i][1]))
          note.textContent =
            entries.length +
            ' 条 · ' +
            (pair
              ? mismatched
                ? '时间码不同，将按顺序覆盖译文。'
                : '将覆盖现有译文。'
              : '将替换当前字幕，并将整体偏移归零。') +
            '可撤销。'
          apply.disabled = false
        } catch (e) {
          note.textContent = (e as Error).message
        }
      }
      file.onchange = async () => {
        const f = file.files?.[0]
        if (!f) return
        apply.disabled = area.disabled = mode.disabled = true
        try {
          if (f.size > 4 * 1024 * 1024) throw Error()
          const bytes = await f.arrayBuffer()
          if (file.files?.[0] !== f) return
          area.value = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
          check()
        } catch {
          area.value = ''
          check('无法读取，请使用 4 MB 以内的 UTF-8 SRT 文件。')
        } finally {
          area.disabled = mode.disabled = false
        }
      }
      area.oninput = mode.onchange = () => check()
      check()
      nav.append(apply)
      dialog.append(file, area, mode, note, nav)
      file.focus()
    },
    'M12 15V3m-5 5 5-5 5 5M4 14v6h16v-6',
  )
}

// Prefer the editor caret, then a word or punctuation boundary near the middle.
function halves(area: HTMLTextAreaElement) {
  const text = area.value
  let cut = area.selectionStart
  if (!cut || cut === text.length) {
    const chars = Array.from(text)
    const choices = chars.flatMap((c, i) =>
      i < chars.length - 1 && /[\s，。！？、；,.!?]/.test(c) ? [i + 1] : [],
    )
    const middle = chars.length / 2
    const point = choices.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0] ?? Math.ceil(middle)
    cut = chars.slice(0, point).join('').length
  }
  return [text.slice(0, cut).trim(), text.slice(cut).trim()]
}
function split(ctx: StudioContext) {
  const { app, rows, selected: i } = ctx
  const row = rows[i]
  const a = ms(row[0]),
    b = ms(row[1])
  const { dialog, nav } = modal(ctx, '拆分第 ' + pad(i + 1) + ' 条字幕')
  const fields = el('div', '', 'sub-pairs')
  const pair = [...app.querySelectorAll<HTMLTextAreaElement>('.cells textarea')].map((area, index) => {
    return halves(area).map((part, j) => {
      const label = el('label', (index ? '译文' : '原文') + (j ? ' · 后句' : ' · 前句'))
      const input = el('textarea')
      input.value = part
      input.maxLength = 3500
      label.append(input)
      fields.append(label)
      return input
    })
  })
  const boundary = el('label', '切分时间（秒）')
  const point = el('input')
  point.inputMode = 'decimal'
  point.value = seconds(Math.round((a + b) / 2))
  boundary.append(point)
  const note = el('small', '可先在原文或译文中放置光标，再打开拆句调整。')
  note.setAttribute('role', 'status')
  nav.append(
    button('确认拆分', () => {
      const time = ms(point.value)
      if (!(time > a && time < b)) {
        note.textContent = '切分时间须在 ' + row[0] + ' 和 ' + row[1] + ' 秒之间。'
        return
      }
      const [before, after] = [0, 1].map((n) => pair.map((fields) => fields[n].value.trim()))
      if (!before.join('') || !after.join('')) {
        note.textContent = '请为前后两句都填写内容。'
        return
      }
      dialog.close()
      rows.splice(i + 1, 0, [seconds(time), row[1], ...after])
      row.splice(1, 3, seconds(time), ...before)
      ctx.change(i + 1)
      app.querySelector('#list [aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      ctx.status('已拆分，前后两句共用原时间范围。')
    }),
  )
  dialog.append(fields, boundary, note, nav)
  pair[0][0].focus()
}

type Audit = ReturnType<typeof review>
function fixButton(ctx: StudioContext, audit: Audit) {
  const { rows, selected: i } = ctx
  const { cues, shift, setting } = audit
  const cue = cues[i]
  if (setting)
    return button('恢复设置', () => {
      if (audit.badOffset) ctx.values[0] = '0'
      else ctx.values[1] = '10'
      ctx.change()
    })
  if (!cue.timing && !cue.fast) return
  const start =
    Number.isFinite(cue.start) && cue.start < 360000000 ? Math.max(cue.start, cue.earliest) : cue.earliest
  const duration = cue.end - cue.start
  const valid = duration > 0 && duration < 360000000
  let end = start + Math.max(valid ? duration : 2000, cue.needed)
  const replacements = [[start, end]]
  // Only move neighbours whose existing interval would overlap the edit.
  for (const next of cues.slice(i + 1)) {
    if (!(next.start < end && next.end > next.start)) break
    const from = end
    end += next.end - next.start
    replacements.push([from, end])
  }
  if (!(end < 360000000)) return
  const label =
    !rows[i][0] && !rows[i][1]
      ? '自动定时'
      : cue.timing
        ? '修正时间'
        : '延长到 ' + seconds(cue.needed) + ' 秒'
  const count = replacements.length - 1
  return button(label + (count ? ' · 顺延 ' + count + ' 条' : ''), () => {
    replacements.forEach(([a, b], n) => rows[i + n].splice(0, 2, seconds(a - shift), seconds(b - shift)))
    ctx.change()
    ctx.status('已调整 ' + replacements.length + ' 条字幕时间，可撤销。')
  })
}

export function subtitleStudio(ctx: StudioContext) {
  const { app, root, rows, selected: i, signal } = ctx
  const audit = review(rows, ctx.values)
  const { cues, setting } = audit
  const current = cues[i]
  const row = rows[i]
  const pick = importButton(ctx)
  pick.className = 'sub-import'
  const list = app.querySelector('#list')!
  list.before(pick)
  const tools = el('div', '', 'sub-tools')
  app.querySelector('.cells')!.after(tools)
  signal.addEventListener(
    'abort',
    () => {
      pick.remove()
      tools.remove()
    },
    { once: true },
  )
  const time = (v: number) =>
    Number.isFinite(v) && v >= 0 && v < 360000000
      ? clock(v / 1000, true)
          .replace(',', '.')
          .replace(/^00:/, '')
      : '—'
  const pieces = root.querySelectorAll<HTMLButtonElement>('.track button')
  const items = list.querySelectorAll('button')
  const labels = rows.map(([, , source, translation], j) => {
    const cue = cues[j]
    const item = items[j]
    const label = item.querySelector('.item-label')!
    const stamp = time(cue.start) + ' – ' + time(cue.end)
    const detail = label.querySelector('small')!
    detail.textContent = stamp
    const alt = el('small', translation, 'sub-alt')
    detail.before(alt)
    const flag = cue.error ? '待修' : cue.fast ? '过快' : ''
    if (flag) {
      item.classList.add('sub-issue')
      item.querySelector('.index')!.append(el('small', flag))
      pieces[j].classList.add('sub-issue')
    }
    item.title = [source, translation, stamp, cue.error].filter(Boolean).join('\n')
    return {
      title: label.querySelector('b')!,
      alt,
      track: pieces[j].querySelector('span')!,
      source,
      translation,
    }
  })
  function syncLanguage() {
    const language = root.dataset.language || '双语'
    labels.forEach(({ title, alt, track, source, translation }) => {
      const text =
        language === '译文'
          ? translation || '待补译文'
          : source || (language === '双语' && translation) || '待填原文'
      title.textContent = track.textContent = text
      alt.hidden = language !== '双语' || !source || !translation
    })
    app.querySelector('#stage-name')!.textContent = language + '预览'
  }
  ctx.controls.addEventListener('click', syncLanguage, { signal })
  syncLanguage()

  const bar = root.querySelector('.timebar')!
  bar.firstElementChild!.textContent = '字幕轨道'
  bar.lastElementChild!.textContent = '共 ' + rows.length + ' 条'
  const status = el('div', '', 'sub-review')
  const reason = setting || current.error || (current.fast ? '阅读过快' : '')
  const rate = current.rate ? current.rate.toFixed(1) + ' 字/秒' : ''
  const detail = el('small', [reason || '时间正常', rate].filter(Boolean).join(' · '))
  detail.title = '按原文与译文中较长的一栏计算，不计空白'
  detail.prepend(icon(reason ? 'M12 3L2 21h20L12 3zM12 10v4m0 3h.01' : 'M4 12l5 5L20 6'))
  status.classList.toggle('sub-issue', !!reason)
  status.append(detail)
  const fix = fixButton(ctx, audit)
  if (fix) status.append(fix)
  else if (!reason) status.append(el('small', time(current.start) + ' → ' + time(current.end)))
  root.append(status)
  const stats = app.querySelectorAll<HTMLElement>('.stats div')
  for (const [k, issues] of [
    [1, cues.filter((c) => c.error)],
    [2, cues.filter((c) => c.fast)],
  ] as const) {
    if (!issues.length) continue
    const next = issues.find((c) => c.i > i) || issues[0]
    const jump = button('', () => ctx.select(next.i))
    jump.title = '定位到第 ' + (next.i + 1) + ' 条'
    jump.append(...stats[k].childNodes, icon('M9 6l6 6-6 6'))
    stats[k].append(jump)
  }

  const splitAt = button(
    '拆句',
    () => split(ctx),
    'M8 8l12 12M8 16L20 4M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  )
  splitAt.title = '在原文或译文内放置光标，可指定断句处'
  splitAt.disabled = rows.length >= 120 || !(ms(row[1]) - ms(row[0]) >= 2)
  for (const by of [-40, 40]) {
    const nudge = button(by < 0 ? '−1 帧' : '+1 帧', () => {
      row.splice(0, 2, seconds(ms(row[0]) + by), seconds(ms(row[1]) + by))
      ctx.change()
      app
        .querySelectorAll<HTMLButtonElement>('.sub-tools button')
        [by < 0 ? 0 : 1].focus({ preventScroll: true })
    })
    nudge.title = '整句平移 ' + by + ' 毫秒'
    nudge.disabled =
      !Number.isFinite(current.start + current.end) || current.start + by < 0 || current.end + by >= 360000000
    tools.append(nudge)
  }
  tools.append(el('small', '25 fps'), splitAt)
}
