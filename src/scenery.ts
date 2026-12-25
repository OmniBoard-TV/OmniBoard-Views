import type { Reference } from './references'
import { el } from './studio.ts'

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
export function motionArt(index: number, thumbnail = false) {
  // A shared illustrative sequence. Playback drives geometry through --phase, including while scrubbing.
  const scene = index % 3
  const layers = thumbnail ? 12 : 46
  const rays = Array.from({ length: layers }, (_, i) => {
    const u = i / layers
    if (scene === 0)
      return `<ellipse cx="400" cy="194" rx="${186 + 215 * u}" ry="${42 + 73 * u}" transform="rotate(${-19 + 41 * u} 400 194)" opacity="${0.82 - 0.74 * u}"/>`
    if (scene === 1)
      return `<path d="M-20 ${305 + u * 66} C198 ${342 - u * 298} 307 ${28 + u * 490} 492 ${178 + u * 38} S740 ${43 + u * 260} 853 ${21 + u * 9}" opacity="${1 - 0.67 * u}"/>`
    return `<ellipse cx="400" cy="213" rx="${124 + 188 * u}" ry="${156 - 79 * u}" transform="rotate(${u * 117} 400 213)" opacity="${0.2 + 0.66 * u}"/>`
  }).join('')
  const art = artwork(
    `<defs>
    ${gradient('sky', ['#050a18', '#101b41', '#202457', '#090e26'])}
    ${gradient('silk', ['#3338ad', '#6791fe', '#b7fcff', '#e3e8ff', '#be96fc', '#4651ba'], false)}
    <radialGradient id="halo"><stop stop-color="#deefff"/><stop offset=".25" stop-color="#6cbeff"/><stop offset=".45" stop-color="#4e67ff" stop-opacity=".52"/><stop offset="1" stop-color="#335fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="core" cx=".31" cy=".16" r=".84"><stop stop-color="#ffffff"/><stop offset=".12" stop-color="#aff1ff"/><stop offset=".36" stop-color="#4789fc"/><stop offset=".66" stop-color="#1b2eb2"/><stop offset=".82" stop-color="#282487"/><stop offset=".96" stop-color="#9a83ff"/><stop offset="1" stop-color="#fbeeff"/></radialGradient>
    <radialGradient id="rim"><stop offset=".7" stop-color="#a6dfff" stop-opacity="0"/><stop offset=".93" stop-color="#a6dfff" stop-opacity=".23"/><stop offset="1" stop-color="#e2faff"/></radialGradient>
    <pattern id="stars" width="137" height="101" patternUnits="userSpaceOnUse" fill="#bbdcff"><circle cx="21" cy="49" r=".9"/><circle cx="119" cy="23" r=".65"/><circle cx="59" cy="84" r=".6"/></pattern>
  </defs>
  <rect width="800" height="450" fill="url(#sky)"/>
  <rect width="800" height="450" fill="url(#stars)" opacity=".56"/>
  <ellipse cx="400" cy="188" rx="328" ry="270" fill="url(#halo)" opacity="${scene === 0 ? 1 : 0.48}"/>
  <g class="cf-strands" stroke="url(#silk)" stroke-width="${thumbnail ? 2.5 : 1.08}" fill="none">${rays}</g>
  ${
    scene === 0
      ? `<g class="cf-globe">
  <circle cx="400" cy="194" r="93" fill="url(#core)"/>
  <circle cx="400" cy="194" r="93" fill="url(#rim)"/>
  <ellipse cx="400" cy="194" rx="105" ry="44" transform="rotate(-27 400 194)" stroke="url(#silk)" stroke-width="1.5" fill="none"/>
  <path d="M325 138Q398 57 474 138Q408 76 325 138" fill="#fff" opacity=".65"/></g>`
      : ''
  }
  <g class="cf-tracer" fill="none" stroke="#ecffff" stroke-dasharray="1 99" stroke-linecap="round" stroke-width="4" opacity=".94">
  ${scene === 1 ? '<path d="M-20 305 C198 342 307 28 492 178 S740 43 853 21" pathLength="100"/>' : '<ellipse cx="400" cy="194" rx="238" ry="62" transform="rotate(-9 400 194)" pathLength="100"/>'}
  </g>`.replace(/(id="|url\(#)/g, '$1' + (thumbnail ? 'thumb' + index : 'screen')),
    '抽象动效示意',
  )
  art.classList.add(['cf-sphere', 'cf-wave', 'cf-ring'][scene])
  return art
}
