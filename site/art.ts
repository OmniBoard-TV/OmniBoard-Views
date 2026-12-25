// Geometric covers are generated entirely from the catalog index.
const palettes = [
  ['#2529da', '#dbfc63'],
  ['#ffd2bc', '#a33613'],
  ['#172f2e', '#c3eec9'],
  ['#d9cffd', '#481088'],
  ['#edfe93', '#2c3913'],
  ['#182343', '#8ee2ff'],
  ['#f6cde0', '#922355'],
  ['#eae5d9', '#111321'],
  ['#b9d9ee', '#0c384c'],
  ['#2e153c', '#ffad6e'],
  ['#ffe694', '#7a2905'],
  ['#c8e9e7', '#004c39'],
  ['#1e1c24', '#e2b0ff'],
  ['#ffb498', '#681606'],
  ['#c9d0ff', '#1b277b'],
  ['#301e16', '#ffd6a6'],
  ['#cde6a0', '#284f27'],
  ['#683a68', '#fee3ff'],
]
function many(n: number, draw: (i: number) => string) {
  return Array.from({ length: n }, (_, i) => draw(i)).join('')
}
export function art(index: number) {
  const [bg, ink] = palettes[index % palettes.length]
  const shapes = [
    () =>
      many(
        26,
        (i) =>
          '<rect x="-95" y="-56" width="190" height="112" rx="12" transform="rotate(' +
          i * 4 +
          ') scale(' +
          (1 - i * 0.027) +
          ')"/>',
      ),
    () =>
      many(17, (i) => '<ellipse rx="60" ry="21" cy="' + (47 - i * 5.2) + '" transform="rotate(-23)"/>') +
      '<path d="M-96 -42h24m-12-12v24M85 20v28m-14-14h28"/>',
    () =>
      many(
        5,
        (i) =>
          '<g transform="translate(' +
          (i * 26 - 52) +
          ' ' +
          (28 - i * 14) +
          ')"><rect fill="' +
          bg +
          '" x="-44" y="-30" width="88" height="60" rx="3"/><path d="M-34 -20h14M34 20H20M-7 -9L7 0 -7 9Z"/></g>',
      ),
    () =>
      many(
        13,
        (i) => '<path d="M-82 32 Q-41 -80 0 0 T82 -32" transform="translate(0 ' + (i * 6 - 36) + ')"/>',
      ),
    () =>
      many(33, (i) => {
        const h = 7 + 42 * Math.abs(Math.sin(i * 0.45)) * Math.sin(i * 0.095)
        return '<path stroke-width="3" d="M' + (i * 6 - 96) + ' ' + -h + 'v' + 2 * h + '"/>'
      }),
    () => many(15, (i) => '<circle cx="' + (i * 7 - 49) + '" cy="0" r="43" transform="rotate(-18)"/>'),
    () =>
      many(
        3,
        (i) =>
          '<g transform="translate(' +
          (i * 54 - 54) +
          ' 0)"><circle cy="-22" r="22"/><path d="M-26 35 Q0 -20 26 35Z"/></g>',
      ),
    () =>
      '<g transform="skewX(-12)"><path stroke-width="5" d="M-80 -52h160v104H-80ZM0 -52L-18 52M0 -9h80"/><circle cx="-38" cy="-6" r="14"/><path d="M19 20h39M19 30h25"/></g>',
    () =>
      many(
        22,
        (i) =>
          '<circle cx="0" cy="0" r="' +
          (i * 2.9 + 5) +
          '" stroke-dasharray="96 24" transform="rotate(' +
          i * 11 +
          ')"/>',
      ),
    () => many(21, (i) => '<ellipse rx="19" ry="68" transform="rotate(' + i * 8.57 + ')"/>'),
    () =>
      many(
        5,
        (i) => '<path stroke-width="5" d="M-69 ' + (i * 18 - 36) + 'h' + (i % 2 ? 80 : 118) + 'm6 0h19"/>',
      ),
    () =>
      many(
        14,
        (i) =>
          '<path d="M-88 35 Q0 -100 88 35Z" transform="rotate(' +
          (i * 2 - 14) +
          ') scale(' +
          (1 - i * 0.05) +
          ')"/>',
      ),
    () => many(10, (i) => '<path d="M-26 -55L51 0 -26 55Z" transform="translate(' + (i * 9 - 47) + ' 0)"/>'),
    () =>
      many(9, (i) => '<rect x="-70" y="-38" width="140" height="76" transform="rotate(' + i * 11.25 + ')"/>'),
    () =>
      many(
        28,
        (i) =>
          '<circle cx="' +
          ((i % 7) * 24 - 72) +
          '" cy="' +
          (Math.floor(i / 7) * 24 - 36) +
          '" r="' +
          ((i % 4) * 2 + 4) +
          '"/>',
      ),
    () =>
      many(
        10,
        (i) =>
          '<path d="M-60 -42h120 M0 -42v94" stroke-width="3" transform="translate(' +
          (i * 4 - 18) +
          ' ' +
          (i * 3 - 15) +
          ')"/>',
      ),
    () =>
      '<path d="M-70 52L-11 -49L66 26Z" stroke-dasharray="4 4"/><circle cx="-11" cy="-49" r="12"/><circle cx="66" cy="26" r="12"/><path d="M-70 52l30 -9 -19 -18Z" fill="' +
      ink +
      '"/>',
    () =>
      many(
        13,
        (i) =>
          '<rect x="' +
          (i * 11 - 68) +
          '" y="' +
          (Math.cos(i * 0.6) * 28 - 22) +
          '" rx="4" width="8" height="44"/>',
      ),
  ]
  return (
    '<svg aria-hidden="true" viewBox="-180 -90 360 180" style="background:' +
    bg +
    '" preserveAspectRatio="xMidYMid meet"><g fill="none" stroke="' +
    ink +
    '" stroke-width="1.6">' +
    shapes[index % shapes.length]() +
    '</g></svg>'
  )
}
