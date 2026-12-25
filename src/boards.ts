import { el, button, pad } from './studio'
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
  const { id, root, rows, selected, select, reference, controls } = board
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
    case 'continuity': {
      continuity(board)
      break
    }
  }
}
