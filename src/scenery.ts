import type { Reference } from './references'
import { el } from './studio'

export function picture(reference: Reference, i: number) {
  const node = reference(i)
  if (node) return node
  return el('span', '未选参考图', 'empty-image illustration')
}

// Only numeric drawing parameters are interpolated. Project text is rendered as DOM text nodes.
function artwork(content: string, label: string, view = '0 0 800 450') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('viewBox', view)
  s.setAttribute('role', 'img')
  s.setAttribute('aria-label', label)
  s.setAttribute('preserveAspectRatio', 'xMidYMid slice')
  s.classList.add('illustration')
  s.innerHTML = content
  return s
}
function gradient(name: string, colors: string[], vertical = true) {
  return (
    '<linearGradient id="' +
    name +
    '" x2="' +
    (vertical ? 0 : 1) +
    '" y2="' +
    (vertical ? 1 : 0) +
    '">' +
    colors.map((c, i) => '<stop offset="' + i / (colors.length - 1) + '" stop-color="' + c + '"/>').join('') +
    '</linearGradient>'
  )
}
export function motionArt(index: number) {
  const lines = Array.from({ length: 44 }, (_, i) => {
    const h = i * 3.65
    return (
      '<path d="M -40 ' +
      (240 + h) +
      ' C 130 ' +
      (190 - h * 0.15) +
      ' 214 ' +
      (480 - h) +
      ' 407 ' +
      (207 + h * 0.65) +
      ' S 650 ' +
      (110 + h * 1.6) +
      ' 856 ' +
      (43 + h * 0.9) +
      '" opacity="' +
      (0.22 + (0.77 * i) / 44) +
      '"/>'
    )
  }).join('')
  return artwork(
    `<defs>${gradient('arc', ['#553d97', '#9282fc', '#ffd3ff', '#9affed', '#2a7bdb'], false)}
 <radialGradient id="orb" cx="32%" cy="26%"><stop stop-color="#fff"/><stop offset=".29" stop-color="#ddd6ff"/><stop offset=".78" stop-color="#9080fa"/><stop offset="1" stop-color="#4d3cad"/></radialGradient>
 <radialGradient id="glow"><stop stop-color="#765bff" stop-opacity=".52"/><stop offset="1" stop-color="#241843" stop-opacity="0"/></radialGradient>
 <pattern width="24" height="24" id="dot" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#9893d4" opacity=".26"/></pattern></defs>
 <rect width="800" height="450" fill="#101022"/><rect width="800" height="450" fill="url(#dot)"/>
 <circle cx="438" cy="208" r="330" fill="url(#glow)"/>
 <g stroke="#c8c5fd" fill="none" opacity=".2" stroke-dasharray="3 6"><path d="M0 217h800M427 0v450"/><circle cx="427" cy="217" r="135"/><circle cx="427" cy="217" r="152"/></g>
 <g stroke="url(#arc)" stroke-width="1.6" fill="none" transform="translate(0 ${(-index % 3) * 14})">${lines}</g>
 <g class="orb"><circle cx="426" cy="195" r="54" fill="url(#orb)"/><circle cx="426" cy="195" r="69" fill="none" stroke="#eae5ff" stroke-opacity=".5"/></g>
 <g stroke="#e9e6ff" stroke-width="1.5"><path d="M93 93h14m-7-7v14m545 199h16m-8-8v16"/><circle cx="640" cy="157" r="5" fill="#d5fff5"/></g>`,
    '动态曲线示意',
  )
}
