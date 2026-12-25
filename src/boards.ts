import { el, button, pad } from './studio'
import { num, distinct, time } from './tools'
import type { Reference } from './references'
import { picture } from './scenery'
import { continuity } from './continuity'
import type { Row } from './types'
export type Board = {
  controls: HTMLElement
  reference: Reference
  id: string
  root: HTMLElement
  rows: Row[]
  values: string[]
  selected: number
  select: (i: number) => void
  change: (i?: number) => void
}
export function drawBoard(board: Board) {
  const { id, root, rows, values, selected, select, change, reference, controls } = board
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
      const all = button('全剧', () => filter(false)),
        unresolved = button('未回收', () => filter(true))
      const items: HTMLElement[] = []
      function filter(open: boolean) {
        all.setAttribute('aria-pressed', String(!open))
        unresolved.setAttribute('aria-pressed', String(open))
        items.forEach((x) => (x.hidden = open && !x.hasAttribute('data-open')))
        empty.hidden = items.some((x) => !x.hidden)
      }
      const empty = el('p', '没有待回收的悬念。')
      controls.append(all, unresolved)
      rows.forEach(([conflict, turn, hook, link], i) => {
        const ep = el('article', '', 'episode')
        const b = card(i)
        const banner = el('div', '', 'episode-cover')
        banner.append(picture(reference, i), el('b', 'EP. ' + pad(i + 1)))
        b.append(banner, section('冲突', conflict), section('反转', turn), section('悬念', hook))
        ep.append(b)
        const target = rows.findIndex((r, n) => n > i && +r[3] === i + 1)
        const prev = +link - 1
        if (hook && target < 0) {
          ep.dataset.open = ''
          ep.append(el('small', '悬念待回收', 'pending'))
        }
        if (target >= 0) ep.append(button('第 ' + (target + 1) + ' 集回收 →', () => select(target)))
        if (rows[prev] && prev < i)
          ep.append(button('← 查看第 ' + (prev + 1) + ' 集的伏笔', () => select(prev)))
        map.append(ep)
        items.push(ep)
      })
      root.append(map, empty)
      filter(false)
      break
    }
    case 'campaign': {
      const options = [0, 1, 2].map((i) => distinct(rows.map((r) => r[i])))
      const ad = el('div', '', 'ad')
      const content = el('div', '', 'copy')
      content.append(el('small', values[0] || '广告预览'), el('strong'), el('p'), el('span'))
      ad.append(picture(reference, selected), content)
      const selection = row.slice(0, 3)
      const apply = button('应用此组合', () => {
        row.splice(0, 3, ...selection)
        change()
      })
      apply.disabled = true
      controls.append(apply)
      const remix = el('div', '', 'remix')
      const render = (j: number, v: string) => {
        content.children[j + 1].textContent = v || '待填写'
      }
      options.forEach((set, i) => {
        const group = el('div', '', 'options')
        group.append(el('small', ['开场', '证据', '行动'][i]))
        set.forEach((v, k) => {
          const b = button(pad(k + 1) + '　' + v, () => {
            group.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
            selection[i] = v
            render(i, v)
            apply.disabled = selection.every((value, index) => value === row[index])
          })
          b.title = v
          b.setAttribute('aria-pressed', String(v === row[i].trim()))
          group.append(b)
        })
        render(i, row[i])
        remix.append(group)
      })
      root.append(ad, remix)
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
      sheet.append(picture(reference, selected), notes)
      root.append(sheet)
      const people = el('div', '', 'people')
      rows.forEach((r, i) => {
        const b = card(i)
        b.append(picture(reference, i), el('b', r[0] || '角色 ' + pad(i + 1)))
        people.append(b)
      })
      const contact = el('div', '', 'lineup')
      rows.forEach((r, i) => {
        const face = card(i)
        face.append(picture(reference, i), el('strong', r[0] || '未命名'), el('span', r[1]))
        contact.append(face)
      })
      const solo = button('个人档案', () => show(false)),
        both = button('角色对照', () => show(true))
      function show(wide: boolean) {
        solo.setAttribute('aria-pressed', String(!wide))
        both.setAttribute('aria-pressed', String(wide))
        sheet.hidden = people.hidden = wide
        contact.hidden = !wide
      }
      controls.append(solo, both)
      root.append(people, contact)
      show(false)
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
        panel.append(picture(reference, i), el('span', shot || '空画格'))
        if (speech) panel.append(el('strong', speech))
        paper.append(panel)
      })
      const speech = button('对白', () => {
        paper.classList.toggle('silent')
        speech.setAttribute('aria-pressed', String(!paper.classList.contains('silent')))
      })
      speech.setAttribute('aria-pressed', 'true')
      controls.append(speech)
      root.append(pages, paper)
      break
    }
    case 'continuity': {
      continuity(board)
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
      const renders: (() => void)[] = []
      function position() {
        renders.forEach((refresh) => refresh())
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
      frame.append(picture(reference, 0), crop)
      const versions = el('div', '', 'people')
      rows.forEach(([name, x, y], i) => {
        const b = card(i)
        const mini = el('div', '', 'rendition')
        const ratio = num(x, 1) / num(y, 1)
        mini.style.aspectRatio = String(ratio)
        const image = picture(reference, 0)
        const width = Math.min(1, (ratio * h) / w),
          height = Math.min(1, w / (ratio * h))
        const sync = () =>
          Object.assign(image.style, {
            position: 'absolute',
            width: 100 / width + '%',
            height: 100 / height + '%',
            left: -clamp(coord(2) - width * 50, 100 * (1 - width)) / width + '%',
            top: -clamp(coord(3) - height * 50, 100 * (1 - height)) / height + '%',
          })
        renders.push(sync)
        sync()
        mini.append(image)
        const result = el('div', '', 'output-frame')
        result.append(mini)
        b.append(result, el('strong', name || '未命名'), el('small', x + ' × ' + y))
        versions.append(b)
      })
      controls.append(
        button('焦点居中', () => {
          values[2] = values[3] = '50'
          change()
        }),
      )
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
        col.ondragover = (e) => {
          if (e.dataTransfer?.types.includes('application/x-view-asset')) {
            e.preventDefault()
            col.classList.add('receiving')
          }
        }
        col.ondragleave = () => col.classList.remove('receiving')
        col.ondrop = (e) => {
          e.preventDefault()
          col.classList.remove('receiving')
          const source = e.dataTransfer?.getData('application/x-view-asset')
          if (source && /^\d+$/.test(source) && rows[+source]) {
            rows[+source][2] = state
            change(+source)
          }
        }
        col.append(el('b', state + '  ' + rows.filter((r) => r[2] === state).length))
        rows.forEach((r, i) => {
          if (r[2] !== state) return
          const b = card(i)
          b.draggable = true
          b.ondragstart = (e) => e.dataTransfer?.setData('application/x-view-asset', String(i))
          const thumb = picture(reference, i)
          b.append(thumb, el('small', r[1] || '未知类型'), el('strong', r[0] || '未命名'), el('span', r[3]))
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
      const dense = button('紧凑列表', () => {
        kanban.classList.toggle('dense')
        dense.textContent = kanban.classList.contains('dense') ? '缩略图' : '紧凑列表'
      })
      controls.append(dense)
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
      const clip = el('div', '', 'retake-frame')
      clip.append(
        picture(reference, selected),
        el('span', 'IN  ' + row[0] + 's     /     OUT  ' + row[1] + 's'),
        el('strong', row[2]),
      )
      controls.append(
        button('前移 0.1 秒', () => nudge(-0.1)),
        button('后移 0.1 秒', () => nudge(0.1)),
      )
      function nudge(by: number) {
        if (!row[0] || !row[1] || !(+row[0] >= 0 && +row[1] > +row[0] && +row[1] <= duration)) return
        const move = Math.min(duration - +row[1], Math.max(-Number(row[0]), by))
        for (const k of [0, 1]) row[k] = String(Math.round((Number(row[k]) + move) * 1000) / 1000)
        change()
      }
      root.append(clip, track)
      break
    }
  }
}
