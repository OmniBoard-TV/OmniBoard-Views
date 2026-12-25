// Each source is a full-bleed contact sheet of original demonstration frames.
const media: Record<string, [string, number[]]> = {
  storyboard: ['film', [0, 1, 2]],
  continuity: ['film', [3, 5, 4]],
  series: ['film', [8, 7, 6]],
  cast: ['film', [6, 7]],
  subtitle: ['film', [5, 2, 0]],
  social: ['film', [1]],
  retake: ['film', [6, 8, 5]],
  assets: ['film', [5, 8, 0]],
  product: ['commerce', [0, 1, 2]],
  campaign: ['commerce', [3, 2]],
  ugc: ['commerce', [3, 2, 1]],
  trailer: ['fantasy', [0, 1, 2]],
  mv: ['fantasy', [3]],
  comic: ['comic', [0, 1, 2, 3]],
}
export const sheetFor = (id: string) => media[id]?.[0]
export function sampleFrame(id: string, index: number) {
  const item = media[id]
  if (!item || index < 0) return
  const [sheet, frames] = item
  const n = sheet === 'film' ? 3 : 2,
    pos = frames[index % frames.length]
  const shot = document.createElement('span')
  shot.className = 'illustration still'
  shot.setAttribute('role', 'img')
  shot.setAttribute('aria-label', '示例画面')
  shot.style.setProperty('--cells', String(n))
  shot.style.setProperty('--sx', ((pos % n) * 100) / (n - 1) + '%')
  shot.style.setProperty('--sy', (Math.floor(pos / n) * 100) / (n - 1) + '%')
  shot.dataset.frame = String(pos)
  return shot
}
