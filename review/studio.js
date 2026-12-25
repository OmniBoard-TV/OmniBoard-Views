const get = (q) => document.querySelector(q)
const items = JSON.parse(get('#archive').textContent)
const modal = get('dialog'),
  grid = get('.grid'),
  query = get('input')
const frames = new Map()
let active,
  category = '全部',
  url
const pad = (i) => String(i).padStart(2, '0')
function select(i) {
  const item = items[i]
  if (!item) return
  if (active !== undefined) frames.get(active).hidden = true
  if (!frames.has(i)) {
    const frame = document.createElement('iframe')
    frame.title = item.name
    frame.name = 'omni-local-review'
    frame.sandbox.add('allow-scripts', 'allow-downloads')
    frame.referrerPolicy = 'no-referrer'
    frame.srcdoc =
      `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'">` +
      item.html
    get('main').append(frame)
    frames.set(i, frame)
  }
  active = i
  frames.get(i).hidden = false
  document.title = item.name + ' · 视图体验馆'
  get('.position').textContent = pad(i + 1) + ' / ' + items.length
  get('#hint').textContent = item.description
  get('#hint').title = item.description
  if (url) URL.revokeObjectURL(url)
  url = URL.createObjectURL(new Blob([item.html], { type: 'text/html;charset=utf-8' }))
  get('#file').href = url
  get('#file').download = item.name + '.html'
  if (modal.open) modal.close()
}
function navigate(i) {
  const hash = '#' + items[i].id
  if (location.hash === hash) select(i)
  else location.hash = hash
}
function display() {
  const i = items.findIndex((item) => item.id === location.hash.slice(1))
  select(i === -1 ? 0 : i)
}
const categories = ['全部', ...new Set(items.map((item) => item.category))]
for (const tag of categories) {
  const b = document.createElement('button')
  b.textContent = tag
  b.onclick = () => {
    category = tag
    render()
  }
  get('.filters').append(b)
}
function render() {
  for (const button of get('.filters').children)
    button.setAttribute('aria-pressed', String(button.textContent === category))
  const key = query.value.toLowerCase().trim()
  const result = []
  items.forEach((item, i) => {
    if (category !== '全部' && item.category !== category) return
    if (
      ![item.name, item.id, item.category, item.description, ...item.tags]
        .join(' ')
        .toLowerCase()
        .includes(key)
    )
      return
    const card = document.createElement('button')
    card.className = 'card'
    card.setAttribute('aria-current', String(i === active))
    card.setAttribute('aria-label', item.name)
    const img = new Image()
    img.src = item.cover
    img.alt = ''
    const name = document.createElement('b'),
      small = document.createElement('small'),
      idx = document.createElement('span')
    idx.textContent = pad(i + 1)
    name.append(idx, item.name)
    small.textContent = item.description
    card.append(img, name, small)
    card.onclick = () => navigate(i)
    result.push(card)
  })
  grid.replaceChildren(...result)
  get('p').hidden = !!result.length
  grid.scrollTop = 0
}
get('#amount').textContent = items.length
get('#prev').onclick = () => navigate((active + items.length - 1) % items.length)
get('#next').onclick = () => navigate((active + 1) % items.length)
get('#choose').onclick = () => {
  query.value = ''
  category = '全部'
  render()
  modal.showModal()
  query.focus()
  grid.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' })
}
get('#dismiss').onclick = () => modal.close()
query.oninput = render
query.onkeydown = (e) => {
  if (e.key === 'Enter') grid.firstElementChild?.click()
}
window.onhashchange = display
display()
