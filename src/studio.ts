import type { Row } from './types'
const tools = {
  'code-film': ['动效编排', '镜头', '节奏预演', 'cut', '#bba5ff', 'M8 5L2 12l6 7M16 5l6 7-6 7M14 3l-4 18'],
  product: [
    '拍摄清单',
    '卖点',
    '灯光与机位',
    'cut',
    '#ffbf88',
    'M4 7l8-4 8 4v10l-8 4-8-4ZM4 7l8 4 8-4M12 11v10',
  ],
  storyboard: ['分镜序列', '镜头', '分镜监视器', 'cut', '#8dd9f0', 'M3 4h18v16H3zM3 9h18M9 9v11M5 6h2m3 0h2'],
  series: ['剧集目录', '集', '剧情脉络', 'board', '#d5adff', 'M3 6h6v5H3zM15 13h6v5h-6zM9 8h7v5M6 11v5h9'],
  ugc: ['提词稿', '段落', '滚动排练', 'read', '#a9e6b6', 'M4 5h16v12H4zM8 21h8M12 17v4M8 9h8M8 13h5'],
  campaign: [
    '创意素材',
    '组合',
    '变体对照',
    'board',
    '#ffbc92',
    'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  ],
  cast: [
    '角色目录',
    '角色',
    '人物档案',
    'read',
    '#fbbca4',
    'M7 8a5 5 0 1 0 10 0 5 5 0 1 0-10 0M3 21q1-7 9-7t9 7',
  ],
  comic: ['画格顺序', '画格', '分格排版', 'board', '#ffe085', 'M3 3h18v18H3zM3 10h18M14 10l-4 11'],
  continuity: ['场次记录', '场记', '前后场对照', 'board', '#ffbe86', 'M3 4h7v16H3zM14 4h7v16h-7zM7 12h10'],
  mv: ['段落编排', '乐段', '节拍监视器', 'cut', '#acafff', 'M3 10v4m4-9v14m5-17v20m5-16v12m4-8v4'],
  subtitle: ['字幕列表', '字幕', '双语预览', 'cut', '#9cd4ff', 'M3 4h18v16H3zM6 12h3m3 0h6M6 16h7m3 0h2'],
  lesson: [
    '课程大纲',
    '步骤',
    '演示课件',
    'read',
    '#a1dec3',
    'M2 8l10-5 10 5-10 5zM6 11v6l6 3 6-3v-6M22 8v8',
  ],
  trailer: [
    '剪辑清单',
    '片段',
    '预告片段',
    'cut',
    '#ffac85',
    'M3 4h18v16H3zM8 4v16M16 4v16M3 9h5m8 0h5M3 15h5m8 0h5',
  ],
  social: ['输出版本', '画幅', '安全取景', 'board', '#a6dfff', 'M6 2v16h16M2 6h16v16M10 10h4v4h-4z'],
  assets: ['素材目录', '素材', '选片看板', 'board', '#9ee3d4', 'M3 5h6l2 3h10v12H3zM7 13h10M7 16h5'],
  'title-motion': ['标题序列', '标题', '字效预演', 'cut', '#e5cca3', 'M3 8V4h18v4M12 4v16M8 20h8'],
  blocking: [
    '调度对象',
    '标记',
    '俯视场地',
    'board',
    '#98dec4',
    'M3 3h18v18H3zM8 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 14l-2 4h4z',
  ],
  retake: ['重拍清单', '区间', '区间核对', 'board', '#f8ab9e', 'M3 6v12m18-12v12M3 12h18M8 9h7v6H8z'],
} as const
export function studio(id: string) {
  const [list, unit, stage, mode, accent, path] = tools[id as keyof typeof tools]
  return { list, unit, stage, mode, accent, path }
}
export function caption(id: string, row: Row) {
  const title = row[id === 'comic' ? 1 : ['subtitle', 'retake'].includes(id) ? 2 : 0]
  return title?.trim() || '暂未填写'
}
export function icon(path: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const line = document.createElementNS(svg.namespaceURI, 'path')
  line.setAttribute('d', path)
  svg.append(line)
  return svg
}
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', css = '') {
  const item = document.createElement(tag)
  item.className = css
  item.textContent = text
  return item
}
export function button(label: string, click: () => void, path?: string) {
  const b = el('button', label)
  if (path) b.prepend(icon(path))
  b.onclick = click
  return b
}
export const pad = (n: number) => String(n).padStart(2, '0')
export const svgButtons = {
  sample: 'M12 2l2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7z',
  save: 'M4 3h13l4 4v14H4zM8 3v6h8V3M8 21v-8h9v8',
  send: 'M4 4h8M4 4v16h16v-8M11 13L21 3M14 3h7v7',
  add: 'M12 4v16M4 12h16',
  expand: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  copy: 'M8 8h12v13H8zM4 16V3h11',
  remove: 'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
  settings: 'M3 7h7m4 0h7M3 17h12m4 0h2M10 4h4v6h-4zM15 14h4v6h-4z',
  play: 'M7 4l12 8-12 8z',
  pause: 'M8 5v14M16 5v14',
}
