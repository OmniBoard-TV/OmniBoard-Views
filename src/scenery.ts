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
export function bottle(index: number) {
  const angle = [-14, 0, 11][index % 3]
  return artwork(
    `<defs>${gradient('back', ['#877162', '#ebc49e', '#ffdebe'])}
 ${gradient('metal', ['#3b251d', '#805442', '#b9856a', '#98674d', '#56352a', '#331d18'], false)}
 ${gradient('gold', ['#865438', '#ffd69d', '#875b3e', '#fbc693'], false)}
 ${gradient('stone', ['#584335', '#a58065', '#eec399', '#bd9874'], false)}
 <filter id="shadow"><feGaussianBlur stdDeviation="12"/></filter></defs>
 <rect width="800" height="450" fill="url(#back)"/><path d="M110 0h94L4 450H0V225ZM415 0h298L492 450H206Z" fill="#fff1d6" opacity=".26"/>
 <ellipse cx="448" cy="430" rx="240" ry="28" fill="#453628" opacity=".3" filter="url(#shadow)"/>
 <path d="M240 370h330v110H240z" fill="url(#stone)"/><ellipse cx="405" cy="370" rx="165" ry="35" fill="#f6d9ba"/>
 <ellipse cx="400" cy="370" rx="85" ry="9" filter="url(#shadow)" fill="#442617"/>
 <g transform="rotate(${angle} 400 350)">
 <rect x="341" y="105" width="118" height="262" rx="29" fill="url(#metal)"/>
 <rect x="343" y="62" width="114" height="65" rx="16" fill="url(#metal)"/>
 <ellipse cx="400" cy="68" rx="53" ry="9" fill="#cb9679"/>
 <rect x="342" y="115" width="116" height="6" rx="2" fill="url(#gold)"/>
 <path d="M357 147v181" stroke="#ffd8b8" stroke-width="7" stroke-opacity=".2" stroke-linecap="round"/>
 <g fill="none" stroke="#f6dac1" stroke-width="2"><circle cx="401" cy="239" r="12"/><path d="M384 249l16-22 16 22z"/></g></g>
 <g fill="none" stroke="#fff8eb" stroke-opacity=".85"><path d="M230 80h-29v29m0 211v29h29m358-29v29h-29m0-269h29v29"/><path d="M450 158l71-48h139" stroke-dasharray="4 3"/><circle cx="450" cy="158" r="5"/></g>`,
    '商品拍摄构图示意',
  )
}
export function landscape(index: number, night = false) {
  const palette = night ? ['#111f39', '#535e85', '#ef9d87'] : ['#547a91', '#ebc6ae', '#f4dba8']
  const hills = Array.from({ length: 4 }, (_, k) => {
    let path = 'M0 470'
    for (let x = 0; x <= 820; x += 10) {
      const y =
        180 +
        k * 46 +
        Math.sin(x * 0.011 + k * 4 + index) * 47 +
        Math.cos(x * 0.029 + k) * 14 +
        6 * Math.cos(x * 0.23)
      path += ' L' + x + ' ' + Math.round(y)
    }
    return (
      '<path d="' +
      path +
      'V470Z" fill="' +
      ['#5e738c', '#3e596f', '#253f57', '#122436'][k] +
      '" opacity="' +
      (0.38 + k * 0.18) +
      '"/>'
    )
  }).join('')
  const city = Array.from({ length: 29 }, (_, i) => {
    const x = i * 29,
      y = Math.round(125 + 90 * (1 + Math.sin(i * 13)))
    return (
      '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="27" height="350" fill="#162038"/><path stroke="#89dcfc" stroke-opacity=".6" stroke-width="4" stroke-dasharray="3 11" d="M' +
      (x + 10) +
      ' ' +
      (y + 10) +
      'v130"/>'
    )
  }).join('')
  return artwork(
    `<defs>${gradient('sky', palette)}${gradient('lake', night ? ['#6d6784', '#162232'] : ['#afb6b6', '#2e5164'])}</defs>
 <rect width="800" height="450" fill="url(#sky)"/><circle cx="${520 - (index % 3) * 105}" cy="136" r="59" fill="#fff2ce" opacity=".92"/>${hills}
 ${night ? city : ''}
 <rect y="304" width="800" height="150" fill="url(#lake)"/>
 <g fill="none" stroke="#ffe7cb" stroke-width="1.2" opacity=".55">${Array.from({ length: 27 }, (_, j) => '<path d="M' + (480 - (index % 3) * 105 + Math.sin(j * 24) * 30) + ' ' + (305 + j * 5) + 'h' + (30 + 20 * Math.sin(j * 17)) + '"/>').join('')}</g>
 <path d="M0 372l174-24 121 102H0zM800 315l-110 46-118 89h228z" fill="#112031"/>
 <g fill="#0d1c2b" transform="translate(${(index % 3) * 54} 0)"><path d="M258 303h109l-28 14h-61zM305 235v69h-4zM298 246l-29 49h29zM309 258v37h40z"/></g>
 <path stroke="#232a39" fill="none" stroke-width="3" d="M151 107q12-2 19 9 4-14 19-12m16-23q10 0 13 7 3-10 13-9"/>`,
    '取景参考示意',
  )
}
export function avatar(n: number) {
  const tones = [
    ['#f9cda7', '#252f47', '#3c5776'],
    ['#d8e7d3', '#dadaca', '#90593d'],
    ['#cabfeb', '#452831', '#673f73'],
  ][n % 3]
  return artwork(
    `<rect width="360" height="400" fill="${tones[0]}"/><circle cx="180" cy="188" r="138" fill="none" stroke="white" stroke-width="2" opacity=".5"/><path d="M10 190h340M180 25v350" stroke="white" stroke-dasharray="4 8"/>
 <path d="M38 415Q41 302 142 287h76q105 22 109 128" fill="${tones[2]}"/>
 <path d="M142 223v75l38 38 38-38v-75" fill="#c58462"/><ellipse cx="180" cy="184" rx="86" ry="108" fill="#f1b992"/>
 <path fill="${tones[1]}" d="M95 200q-27-6-15-86l-14 7 26-48 55-13 39-33 7 16q96-7 82 109l-13 47-13-36-19-51-19 32-44-21-53 34z"/>
 <path d="M122 183q12-9 29-3M206 179q18-7 33 3M175 216l-6 10h12m-18 20q15 10 35-1" stroke="#573b37" stroke-width="4" fill="none" stroke-linecap="round"/>
 <g fill="#292138"><circle cx="140" cy="196" r="6"/><circle cx="219" cy="196" r="6"/></g>
 <path d="M141 284l39 52-41 30-27-64zm78 0-39 52 41 30 27-64z" fill="#ffffff" opacity=".58"/>
 ${n % 2 ? '<path d="M119 188h42v26h-42zM200 188h42v26h-42zM161 196h39" stroke="#453431" stroke-width="4" fill="none"/>' : ''}`,
    '角色示意图',
    '0 0 360 400',
  )
}
export function pack() {
  return artwork(
    `<defs>${gradient('bg', ['#e7bd90', '#9a674a'])}${gradient('bag', ['#b9bb96', '#878969', '#4e5343'], false)}</defs>
 <rect width="800" height="450" fill="url(#bg)"/><circle cx="542" cy="168" r="174" fill="#ffdaaa"/><path d="M0 350L800 250V450H0Z" fill="#ca9660"/>
 <ellipse cx="565" cy="364" rx="185" ry="23" fill="#492f2544"/><g transform="rotate(-7 550 240)">
 <path d="M510 164c-18-150 108-150 92 0m-68 0c0-88 50-88 52 0" stroke="#444434" stroke-width="14" fill="none"/>
 <path d="M424 110h232l49 252H396Z" fill="url(#bag)"/><path d="M426 111l-30 251h309l-49-251-23 33H450Z" stroke="#656950" stroke-width="6" fill="none"/>
 <path d="M442 203h202v101q-108 31-202 0Z" fill="#999c74" stroke="#e4d8a4" stroke-width="2" stroke-dasharray="6 4"/>
 <path d="M471 110v250m142-250v250" stroke="#53553e" stroke-width="16"/><rect x="509" y="221" width="62" height="30" rx="3" fill="#ece1be"/>
 <path d="M519 242l13-14 8 10 8-7 14 11" fill="none" stroke="#726648" stroke-width="3"/></g>`,
    '广告构图示例',
  )
}
export function room(shadow: boolean, left: boolean) {
  return artwork(
    `<rect width="800" height="450" fill="${shadow ? '#354968' : '#b87755'}"/>
 <rect x="118" y="0" width="346" height="267" fill="#5d3932"/><rect x="133" width="316" height="251" fill="${shadow ? '#6e8baa' : '#ffdda8'}"/><path d="M290 0v260M125 113h330" stroke="#59372e" stroke-width="13"/>
 <path d="M142 268l313-5 284 187H432Z" fill="#fff" opacity=".17"/>
 <path d="M628 0v80" stroke="#391f20" stroke-width="7"/><path d="M575 140q12-116 109 0" fill="#35313a"/>
 <path d="M130 310h551l95 140H25Z" fill="#744437"/><path d="M512 308v60h47v-60z" fill="#cfb699"/>
 <g transform="translate(${left ? 152 : 531} 382) skewX(-18)"><rect width="124" height="45" fill="#ffeac6"/><path d="M0 0l62 27L124 0" stroke="#af8062" stroke-width="3" fill="none"/></g>`,
    '场记布景参考',
  )
}
export function skyline() {
  const towers = Array.from({ length: 18 }, (_, i) => {
    const x = i * 51 - 40,
      y = 45 + Math.round(196 * Math.sin(i * 7.1) ** 2)
    return (
      '<path d="M' +
      x +
      ' 350V' +
      y +
      'l43-16v370Z" fill="#1e203f" stroke="#614a78" stroke-width="2"/><path stroke="#ff9977" stroke-width="3" stroke-dasharray="5 11" d="M' +
      (x + 9) +
      ' ' +
      (y + 5) +
      'v213m21-180v132"/>'
    )
  }).join('')
  return artwork(
    `<defs>${gradient('sunset', ['#544599', '#ff736e', '#ffd49b'])}</defs><rect width="800" height="450" fill="url(#sunset)"/><circle cx="445" cy="182" r="114" fill="#fff0bd"/>${towers}
 <path d="M0 50l180 180h80l101 120H0ZM800 70L644 180v58L429 350h371" fill="#14142e"/>
 <path d="M0 320h800v130H0Z" fill="#252c48"/><path d="M410 320L270 450M450 320l163 130M0 402l310-82M800 407l-251-87" stroke-width="4" stroke="#fb8c75"/>
 <path d="M38 119l97 84v39l-97-54zM746 139l-77 71v28l77-52z" fill="#f77f77"/>`,
    '游戏预告概念分镜',
  )
}
