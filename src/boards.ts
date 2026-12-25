import { el, button, pad } from './studio'
import { num, distinct, time } from './tools'
import type { Reference } from './references'
import { avatar, landscape, room, pack } from './scenery'
import type { Row } from './types'
type Board = {
  reference: Reference
  id: string
  root: HTMLElement
  rows: Row[]
  values: string[]
  selected: number
  select: (i: number) => void
  change: (i?: number) => void
}
export function drawBoard({ id, root, rows, values, selected, select, change, reference }: Board) {
  const row = rows[selected]
  const card = (i: number, css = 'card') => {
    const b = button('', () => select(i))
    b.className = css
    b.setAttribute('aria-pressed', String(i === selected))
    return b
  }
  function section(title: string, body: string) {
    const d = el('div', '', 'part')
    d.append(el('small', title), el('strong', body || '待填写'))
    return d
  }
  switch (id) {
    case 'series': {
      const map = el('div', '', 'story-map')
      rows.forEach(([conflict, turn, hook, link], i) => {
        const b = card(i)
        const top = el('span', '', 'tag')
        top.append(el('b', 'EP. ' + pad(i + 1)), el('span', link ? '回收第 ' + link + ' 集' : '新线索'))
        const chain = el('div', '', 'thread')
        chain.append(section('冲突', conflict), section('转折', turn), section('悬念', hook))
        b.append(top, chain)
        map.append(b)
      })
      root.append(map)
      break
    }
    case 'campaign': {
      const options = [0, 1, 2].map((i) => distinct(rows.map((r) => r[i])))
      const ad = el('div', '', 'ad')
      const content = el('div', '', 'copy')
      content.append(el('small', values[0] || '广告预览'), el('strong'), el('p'), el('span'))
      ad.append(reference(selected) ?? pack(), content)
      const controls = el('div', '', 'remix')
      const render = (j: number, v: string) => {
        content.children[j + 1].textContent = v || '待填写'
      }
      options.forEach((set, i) => {
        const group = el('div', '', 'options')
        group.append(el('small', ['开场', '证据', '行动'][i]))
        set.forEach((v, k) => {
          const b = button(pad(k + 1), () => {
            group.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
            render(i, v)
          })
          b.title = v
          b.setAttribute('aria-pressed', String(v === row[i].trim()))
          group.append(b)
        })
        render(i, row[i])
        controls.append(group)
      })
      root.append(ad, controls)
      break
    }
    case 'cast': {
      const sheet = el('div', '', 'sheet'),
        notes = el('div', '', 'bio')
      notes.append(
        el('small', 'CHARACTER   /   ' + pad(selected + 1)),
        el('h3', row[0] || '未命名角色'),
        section('外观', row[1]),
        section('性格', row[2]),
        section('随身道具', row[3]),
      )
      sheet.append(reference(selected) ?? avatar(selected), notes)
      root.append(sheet)
      const people = el('div', '', 'people')
      rows.forEach((r, i) => {
        const b = card(i)
        b.append(reference(i) ?? avatar(i), el('b', r[0] || '角色 ' + pad(i + 1)))
        people.append(b)
      })
      root.append(people)
      break
    }
    case 'comic': {
      const pages = el('div', '', 'people')
      for (const page of new Set(rows.map((r) => r[0]))) {
        const b = button('第 ' + (page || '?') + ' 页', () => select(rows.findIndex((r) => r[0] === page)))
        b.setAttribute('aria-pressed', String(page === row[0]))
        pages.append(b)
      }
      const paper = el('div', '', 'paper')
      rows.forEach(([page, shot, speech, width], i) => {
        if (page !== row[0]) return
        const panel = card(i, width.includes('宽') ? 'comic wide' : 'comic')
        panel.append(
          reference(i) ?? (i % 3 === 1 ? avatar(i) : landscape(i, i % 3 === 2)),
          el('span', shot || '空画格'),
        )
        if (speech) panel.append(el('strong', speech))
        paper.append(panel)
      })
      root.append(pages, paper)
      break
    }
    case 'continuity': {
      const prev = rows
        .slice(0, selected)
        .map((r) => r[0].trim())
        .lastIndexOf(row[0].trim())
      const next = rows.findIndex((r, i) => i > selected && r[0].trim() === row[0].trim())
      const pair = prev >= 0 ? [prev, selected] : [selected, next]
      const grid = el('div', '', 'compare')
      for (const i of pair) {
        if (i < 0) {
          grid.append(el('p', '暂无同场记录，新增同名场景可对照。'))
          continue
        }
        const b = card(i)
        b.append(
          reference(i) ?? room(rows[i][1].includes('夜'), rows[i][2].includes('左')),
          el('b', '#' + pad(i + 1) + '　' + rows[i][0]),
        )
        for (let j = 1; j < 4; j++) {
          const line = section(['', '光线', '道具', '服化'][j], rows[i][j])
          if (pair[1] >= 0 && rows[pair[0]][j].trim() !== rows[pair[1]][j].trim())
            line.classList.add('changed')
          b.append(line)
        }
        grid.append(b)
      }
      root.append(grid, el('small', '橙色标记表示同一场景的记录存在差异。'))
      break
    }
    case 'social': {
      const w = num(values[0], 1920),
        h = num(values[1], 1080)
      const rw = num(row[1], 1),
        rh = num(row[2], 1)
      const cw = Math.min(1, ((rw / rh) * h) / w),
        ch = Math.min(1, ((rh / rw) * w) / h)
      const frame = el('button', '', 'frame'),
        crop = el('div', '', 'crop')
      frame.setAttribute('aria-label', '调整取景焦点，也可使用方向键')
      const clamp = (p: number, max = 100) => Math.max(0, Math.min(max, p))
      const coord = (i: number) => clamp(Number.isFinite(+values[i]) ? +values[i] : 50)
      frame.style.aspectRatio = String(w / h)
      frame.style.maxWidth = String((390 * w) / h) + 'px'
      function position() {
        Object.assign(crop.style, {
          left: clamp(coord(2) - cw * 50, 100 * (1 - cw)) + '%',
          top: clamp(coord(3) - ch * 50, 100 * (1 - ch)) + '%',
          width: 100 * cw + '%',
          height: 100 * ch + '%',
        })
      }
      position()
      const update = (e: PointerEvent) => {
        const box = frame.getBoundingClientRect()
        values[2] = String(Math.round(clamp(((e.clientX - box.left) / box.width) * 100)))
        values[3] = String(Math.round(clamp(((e.clientY - box.top) / box.height) * 100)))
        position()
      }
      frame.onpointerdown = (e) => {
        frame.setPointerCapture(e.pointerId)
        update(e)
      }
      frame.onpointermove = (e) => {
        if (frame.hasPointerCapture(e.pointerId)) update(e)
      }
      frame.onpointerup = frame.onpointercancel = () => change()
      frame.onkeydown = (e) => {
        if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        const j = ['ArrowLeft', 'ArrowRight'].includes(e.key) ? 2 : 3
        values[j] = String(clamp(coord(j) + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1)))
        change()
        root.querySelector<HTMLButtonElement>('.frame')?.focus()
      }
      frame.append(reference(0) ?? landscape(0), crop)
      const versions = el('div', '', 'people')
      rows.forEach(([name, x, y], i) => {
        const b = card(i)
        b.append(el('strong', name || '未命名'), el('small', x + ' × ' + y))
        versions.append(b)
      })
      root.append(
        frame,
        el('small', '拖动取景框调整焦点   ·   ' + Math.round(cw * w) + ' × ' + Math.round(ch * h) + ' px'),
        versions,
      )
      break
    }
    case 'assets': {
      const kanban = el('div', '', 'kanban')
      for (const state of ['待选', '入选', '补拍']) {
        const col = el('div', '', 'column')
        col.append(el('b', state + '  ' + rows.filter((r) => r[2] === state).length))
        rows.forEach((r, i) => {
          if (r[2] !== state) return
          const b = card(i)
          b.append(el('small', r[1] || '未知类型'), el('strong', r[0] || '未命名'), el('span', r[3]))
          const s = el('select')
          s.setAttribute('aria-label', '移动素材 ' + pad(i + 1))
          for (const key of ['待选', '入选', '补拍']) s.append(new Option(key, key, false, state === key))
          s.onchange = () => {
            r[2] = s.value
            change(i)
          }
          const block = el('div', '', 'asset')
          block.append(b, s)
          col.append(block)
        })
        kanban.append(col)
      }
      root.append(kanban)
      break
    }
    case 'retake': {
      const track = el('div', '', 'ranges'),
        duration = num(values[1], 60)
      const scale = el('div', '', 'scale')
      for (let i = 0; i <= 4; i++) scale.append(el('small', time((duration * i) / 4)))
      track.append(scale)
      rows.forEach(([a, b, issue, action], i) => {
        const lane = card(i, 'lane')
        const strip = el('div', '', 'strip'),
          block = el('div')
        if (a.trim() && +a >= 0 && +b > +a && +b <= duration) {
          block.style.marginLeft = 100 * (+a / duration) + '%'
          block.style.width = 100 * ((+b - +a) / duration) + '%'
          strip.append(block)
        } else strip.textContent = '请检查入点和出点'
        lane.append(
          el('strong', pad(i + 1) + '    ' + issue),
          el('small', a + ' – ' + b + ' s'),
          strip,
          el('span', action),
        )
        track.append(lane)
      })
      root.append(track)
      break
    }
  }
}
