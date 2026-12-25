import { el, button, icon, pad } from './studio'
import { picture } from './scenery'
import type { Board } from './boards'

const attributes = [
  [
    '光线',
    'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  ],
  ['道具位置', 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10'],
  ['服化', 'M8 3a4 4 0 0 0 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5Z'],
]
export function continuity({ root, controls, rows, selected, reference, select, change }: Board) {
  const name = rows[selected][0].trim()
  const group = rows.flatMap((r, i) => (name && r[0].trim() === name ? [i] : []))
  const pos = group.indexOf(selected)
  const pair = pos > 0 ? [group[pos - 1], selected] : [selected, ...group.slice(1, 2)]
  const compare = el('div', '', 'compare'),
    table = el('div', '', 'matches')
  const slider = el('input')
  slider.type = 'range'
  slider.min = '0'
  slider.max = '100'
  slider.value = '50'
  slider.setAttribute('aria-label', '对照分界线')
  const apply = () => compare.style.setProperty('--split', slider.value + '%')
  slider.oninput = apply
  const split = button('并排', () => switchMode(false), 'M2 4h8v16H2zM14 4h8v16h-8z')
  const wipe = button('滑动对照', () => switchMode(true), 'M3 4h18v16H3zM12 1v22M6 12h3m6 0h3')
  function switchMode(on: boolean) {
    compare.classList.toggle('wipe', on)
    split.setAttribute('aria-pressed', String(!on))
    wipe.setAttribute('aria-pressed', String(on))
    slider.hidden = !on
    if (on) slider.focus()
    apply()
  }
  const diff = attributes.map(
    (_, j) => pair.length === 2 && rows[pair[0]][j + 1].trim() !== rows[pair[1]][j + 1].trim(),
  )
  const count = diff.filter(Boolean).length
  controls.append(
    el('b', pair.length === 1 ? '单场记录' : count ? count + ' 处差异' : '记录一致', 'difference'),
  )
  if (pair.length === 2) controls.append(split, wipe)
  for (const [side, i] of pair.entries()) {
    const frame = button('', () => select(i))
    frame.className = 'take'
    frame.setAttribute('aria-label', '选择场次 ' + pad(i + 1))
    const shot = picture(reference, i)
    frame.append(shot, el('span', (side ? 'B' : 'A') + '　场次 ' + pad(i + 1) + '　' + rows[i][0], 'slate'))
    const sample = shot.dataset.frame
    if (
      diff[1] &&
      ((sample === '3' && rows[i][2] === '信封在桌面右边') ||
        (sample === '4' && rows[i][2] === '信封在桌面左边'))
    ) {
      const ring = el('span', '', 'ring')
      ring.style.left = sample === '3' ? '79%' : '20%'
      ring.style.top = sample === '3' ? '79%' : '71%'
      frame.append(ring)
    }
    compare.append(frame)
  }
  if (pair.length === 1) compare.append(el('p', '再添加一条同名场次记录，即可对照前后变化。', 'waiting'))
  compare.append(slider)
  switchMode(false)
  attributes.forEach(([name, path], j) => {
    const line = el('div', '', 'match-line')
    const label = el('span', name)
    label.prepend(icon(path))
    line.append(label)
    for (const i of pair) {
      const field = el('input')
      field.value = rows[i][j + 1]
      field.placeholder = '填写记录'
      field.setAttribute('aria-label', pad(i + 1) + ' 场 ' + name)
      field.maxLength = 3500
      if (diff[j]) field.classList.add('changed')
      field.onchange = () => {
        if (rows[i][j + 1] !== field.value) {
          rows[i][j + 1] = field.value
          change(i)
        }
      }
      field.onkeydown = (e) => {
        if (e.key === 'Escape') {
          field.value = rows[i][j + 1]
          field.blur()
          e.stopPropagation()
        }
        if (e.key === 'Enter' && !e.isComposing) field.blur()
      }
      line.append(field)
    }
    if (diff[j]) line.append(el('b', '!', 'alert-dot'))
    table.append(line)
  })
  root.append(compare, table)
}
