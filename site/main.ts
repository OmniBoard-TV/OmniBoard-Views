import { setupSubmission } from './contribute'
import { art } from './art'
import type { Item, Registry } from '../src/types'
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const make = <T extends keyof HTMLElementTagNameMap>(tag: T, text = '', css = '') => {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = css
  return el
}
const grid = byId('grid'),
  results = byId('results'),
  query = byId<HTMLInputElement>('query')
const dialog = byId<HTMLDialogElement>('detail'),
  saved = byId('saved')
type Archive = { catalog: Registry; files: Record<string, string>; previews: Record<string, string> }
const archive: Archive | undefined = (window as Window & { viewArchive?: Archive }).viewArchive
const repo = 'https://github.com/OmniBoard-TV/OmniBoard-Views'
let all: Item[] = [],
  category = '全部',
  onlySaved = false
const favorites = new Set<string>()
try {
  for (const id of JSON.parse(localStorage.getItem('views:stars') || '[]')) favorites.add(id)
} catch {}
const hosted = location.protocol === 'https:' && !archive
setupSubmission(() => all, hosted)
if (!hosted) {
  document
    .querySelectorAll<HTMLAnchorElement>('a[href^="https://github.com/"]')
    .forEach((a) => (a.hidden = true))
  byId('src').hidden = true
}
function showPreview(container: HTMLElement, item: Item, full = false) {
  const img = make('img')
  const file = item.sha256 + (full ? '.jpg' : '-cover.jpg')
  const fallback = () => {
    container.innerHTML = art(all.indexOf(item))
  }
  const url = archive ? archive.previews[file] : 'previews/' + file
  if (!url || !/^[a-f0-9]{64}$/.test(item.sha256)) return fallback()
  img.alt = item.name + (full ? ' · 完整界面' : ' · 工作区')
  img.decoding = 'async'
  if (!full) img.loading = 'lazy'
  img.onerror = () => {
    if (container.contains(img)) fallback()
  }
  img.src = url
  container.replaceChildren(img)
}
function setupShowcase() {
  const area = byId('switches')
  const feature = document.querySelector<HTMLAnchorElement>('.feature')!
  const title = byId<HTMLAnchorElement>('feature-title')
  const entries = ['code-film', 'product', 'storyboard', 'cast']
    .map((id) => all.find((i) => i.id === id))
    .filter((item): item is Item => !!item)
  function select(item: Item) {
    feature.href = title.href = '#' + item.id
    feature.setAttribute('aria-label', '查看' + item.name)
    title.textContent = item.name + ' ↗'
    showPreview(byId('art'), item, true)
    for (const b of area.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.id === item.id))
  }
  area.replaceChildren(
    ...entries.map((item) => {
      const b = make('button')
      b.dataset.id = item.id
      b.title = item.name
      b.setAttribute('aria-label', '展示' + item.name)
      b.onclick = () => select(item)
      return b
    }),
  )
  if (entries.length) select(entries[0])
}
function render() {
  const q = query.value.trim().toLowerCase()
  const filtered = all.filter(
    (item) =>
      (category === '全部' || item.category === category) &&
      (!onlySaved || favorites.has(item.id)) &&
      [item.name, item.author, item.description, item.category, item.id, ...item.tags]
        .join(' ')
        .toLowerCase()
        .includes(q),
  )
  byId('total').textContent = filtered.length + ' / ' + all.length
  results.replaceChildren()
  if (!filtered.length) {
    const reset = make('button', '查看全部')
    reset.onclick = () => {
      query.value = ''
      category = '全部'
      onlySaved = false
      render()
    }
    results.append(onlySaved ? '没有匹配的收藏。 ' : '未找到匹配的视图。 ', reset)
  }
  saved.setAttribute('aria-pressed', String(onlySaved))
  saved.textContent = (onlySaved ? '♥' : '♡') + ' 收藏 ' + favorites.size
  byId('filters').replaceChildren(
    ...['全部', ...new Set(all.map((x) => x.category))].map((tag) => {
      const b = make('button', tag)
      b.setAttribute('aria-pressed', String(category === tag))
      b.onclick = () => {
        category = tag
        render()
        Array.from(byId('filters').children)
          .find((x) => x.textContent === tag)
          ?.scrollIntoView({ block: 'nearest' })
      }
      return b
    }),
  )
  grid.replaceChildren(
    ...filtered.map((item) => {
      const card = make('article'),
        link = make('a'),
        cover = make('div', '', 'art'),
        copy = make('div', '', 'copy')
      showPreview(cover, item)
      link.href = '#' + item.id
      const line = make('div', '', 'card-label')
      line.append(
        make('b', item.category),
        make('span', (item.official ? '官方' : '社区') + ' · ' + item.author),
      )
      copy.append(line, make('h3', item.name), make('p', item.description))
      link.append(cover, copy)
      const star = make('button', favorites.has(item.id) ? '♥' : '♡', 'heart')
      star.setAttribute('aria-label', '收藏' + item.name)
      star.setAttribute('aria-pressed', String(favorites.has(item.id)))
      star.onclick = () => {
        if (favorites.has(item.id)) favorites.delete(item.id)
        else favorites.add(item.id)
        try {
          localStorage.setItem('views:stars', JSON.stringify([...favorites]))
        } catch {}
        render()
      }
      const actions = make('div', '', 'card-tools')
      const more = make('a', '查看详情 ↗')
      more.href = link.href
      const download = make('button', '下载 ↓')
      download.setAttribute('aria-label', '下载' + item.name)
      const feedback = make('span')
      feedback.setAttribute('role', 'status')
      download.onclick = () => void downloadItem(item, download, feedback)
      actions.append(more, feedback, download)
      card.append(link, star, actions)
      return card
    }),
  )
}
async function verified(item: Item) {
  let data: ArrayBuffer
  if (archive) {
    data = new TextEncoder().encode(archive.files[item.file]).buffer
  } else {
    const res = await fetch(item.file)
    if (!res.ok) throw Error()
    data = await res.arrayBuffer()
  }
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
  if (digest !== item.sha256 || data.byteLength !== item.bytes) throw Error()
  return data
}
async function downloadItem(
  item: Item,
  button: HTMLButtonElement,
  message: HTMLElement,
  active = () => true,
) {
  button.disabled = true
  message.textContent = '校验中…'
  try {
    const data = await verified(item)
    if (!active()) return
    const link = make('a')
    link.download = item.name + '.html'
    link.href = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    message.textContent =
      message.id === 'message' ? '已校验，请在桌面项目顶部点「＋」→「导入视图」。' : '已校验'
  } catch {
    if (active()) message.textContent = '下载失败，请重试'
  } finally {
    if (active()) button.disabled = false
  }
}
function route() {
  const item = all.find((x) => x.id === location.hash.slice(1))
  if (!item) {
    dialog.close()
    return
  }
  byId('title').textContent = item.name
  byId('desc').textContent = item.description
  showPreview(byId('detail-art'), item, true)
  byId('byline').textContent = [
    item.official ? '官方' : '社区',
    item.author,
    'v' + item.version,
    item.license,
  ].join('  /  ')
  byId('tags').textContent = item.tags.map((t) => '#' + t).join('　')
  byId('permissions').textContent =
    '可读取画布文字和节点，保存本机草稿、定位节点，写入须确认。连接开发者服务后可访问额外项目数据。请先检查源码。'
  byId('digest').textContent = 'SHA-256 · ' + item.sha256
  byId<HTMLAnchorElement>('src').href =
    repo +
    '/blob/main/' +
    (item.official ? 'views/' + item.id + '.ts' : 'community/' + item.id + '/index.html')
  const message = byId('message'),
    button = byId<HTMLButtonElement>('download')
  message.textContent = ''
  const stage = byId('stage'),
    demo = byId<HTMLButtonElement>('demo')
  const source = byId<HTMLDetailsElement>('source')
  source.open = false
  byId('code').textContent = ''
  stage.replaceChildren()
  dialog.classList.remove('testing')
  demo.hidden = !item.official
  demo.textContent = '试用示例'
  const current = () => dialog.open && location.hash === '#' + item.id
  source.ontoggle = async () => {
    if (!source.open) return
    try {
      const bytes = await verified(item)
      if (current()) byId('code').textContent = new TextDecoder().decode(bytes)
    } catch {
      if (current()) byId('code').textContent = '读取或校验失败，请重试。'
    }
  }
  demo.onclick = async () => {
    if (stage.childElementCount) {
      stage.replaceChildren()
      dialog.classList.remove('testing')
      demo.textContent = '试用示例'
      return
    }
    if (!item.official) return
    try {
      const bytes = await verified(item)
      if (!current()) return
      const frame = make('iframe')
      frame.title = item.name + ' · 示例试用'
      frame.sandbox.add('allow-scripts')
      frame.referrerPolicy = 'no-referrer'
      frame.srcdoc =
        `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'">` +
        new TextDecoder().decode(bytes)
      stage.replaceChildren(frame)
      dialog.classList.add('testing')
      demo.textContent = '结束试用'
    } catch {
      message.textContent = '读取或校验失败，请重试。'
    }
  }
  button.disabled = false
  button.textContent = '下载视图 ↓　' + Math.ceil(item.bytes / 1024) + ' KB'
  button.onclick = () => void downloadItem(item, button, message, current)
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
byId('close').onclick = () => dialog.close()
dialog.onclose = () => {
  if (dialog.open) return
  byId('stage').replaceChildren()
  dialog.classList.remove('testing')
  if (all.some((i) => '#' + i.id === location.hash))
    history.replaceState(null, '', location.pathname + location.search)
}
byId('install').onclick = () => dialog.close()
saved.onclick = () => {
  onlySaved = !onlySaved
  render()
}
query.oninput = render
window.onhashchange = route
async function load() {
  try {
    const data: Registry =
      archive?.catalog ?? (await (await fetch('catalog.json', { cache: 'no-cache' })).json())
    all = data.items
    setupShowcase()
    render()
    route()
    if (['#desktop', '#library', '#guide'].includes(location.hash)) {
      byId(location.hash.slice(1)).scrollIntoView()
    }
  } catch {
    const retry = make('button', '重新加载')
    retry.onclick = load
    results.replaceChildren('目录暂时无法访问。 ', retry)
  }
}
void load()
