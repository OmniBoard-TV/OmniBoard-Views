import type { Desk, Info, NodeInfo, Row, FilmDraft } from './types'
import { references } from './references'
import { previews } from './preview'
import { studio, icon, el as element, button, pad, caption, svgButtons as icons } from './studio'
function confirmation(text: string, done: () => void) {
  const dialog = element('dialog'),
    nav = element('nav')
  dialog.append(element('p', text), nav)
  nav.append(
    button('取消', () => dialog.close()),
    button('继续', () => {
      dialog.close()
      done()
    }),
  )
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}
export function mount(info: Info, desk: Desk) {
  const omni = window.omni
  let rows: Row[] = [],
    values: string[] = [],
    nodes: NodeInfo[] = [],
    busy = false
  const app = document.querySelector('main')!
  let selected = 0
  const frames = new WeakMap<Row, number>()
  const ui = studio(info.id)
  const overlay = ['continuity', 'assets', 'series'].includes(info.id)
  app.dataset.mode = ui.mode
  if (overlay) app.classList.add('drawer')
  if (
    [
      'product',
      'storyboard',
      'campaign',
      'cast',
      'mv',
      'ugc',
      'title-motion',
      'trailer',
      'blocking',
      'social',
      'assets',
    ].includes(info.id)
  )
    app.classList.add('ribbon')
  app.dataset.view = info.id
  app.style.setProperty('--accent', ui.accent)
  app.innerHTML = `<header><div class="logo"></div><div class="identity"><h1></h1><div class="kicker"></div></div>
  <small id="project"></small><small id="state"></small>
  <nav><button id="sample">载入示例</button><button id="blank">清空</button><button id="save">保存草稿</button><button class="primary" id="send">写入画布</button></nav></header>
  <div class="layout">
  <section class="library panel">
    <div class="bar"><h2 id="directory"></h2><span class="number"></span><button id="add"></button></div>
    <div id="list"></div>
    <details id="materials"><summary>从画布选取素材</summary>
    <div class="guide"><input type="search" aria-label="查找节点" placeholder="搜索文字或名称"><select id="filter" aria-label="节点类型"><option value="">全部类型</option></select><button id="reload">刷新节点</button></div>
    <small id="count"></small><div id="nodes"></div></details>
  </section>
  <section class="monitor panel">
    <div class="bar"><h2 id="stage-name"></h2><div id="controls"></div><button id="edit" aria-expanded="false"></button><button id="focus" aria-label="专注预览" aria-pressed="false" title="专注预览"></button></div>
    <div class="preview"></div>
    <div class="metrics"><div class="stats"></div><div class="tabs"></div></div>
    <details class="result"><summary>输出内容</summary><pre tabindex="0"></pre></details>
  </section>
  <aside class="panel inspector">
    <div class="bar"><h2 id="editor-name"></h2><span class="position"></span><button id="close-edit" aria-label="关闭编辑">×</button></div>
    <div id="rows"></div><div class="references"></div><div class="setting">项目设置</div><div class="fields"></div>
  </aside></div>
  <footer><span id="hint"></span><span role="status" id="status"></span></footer>`
  const get = <T extends HTMLElement = HTMLElement>(q: string) => app.querySelector<T>(q)!
  let messageTimer: number | undefined
  const status = (s: string) => {
    clearTimeout(messageTimer)
    if (s)
      messageTimer = window.setTimeout(() => {
        get('#status').textContent = ''
      }, 5100)
    get('#status').textContent = s
  }
  get('h1').textContent = info.name
  get('.kicker').textContent = info.category + '  /  OmniBoard'
  get('.logo').append(icon(ui.path))
  get('#directory').textContent = ui.list
  get('#stage-name').textContent = ui.stage
  get('#editor-name').textContent = ui.unit + '编辑'
  const edit = get<HTMLButtonElement>('#edit')
  edit.hidden = get('#close-edit').hidden = !overlay
  edit.append(icon(icons.settings), '编辑' + ui.unit)
  function showEdit(open: boolean) {
    if (!overlay) return
    app.classList.toggle('editing', open)
    edit.setAttribute('aria-expanded', String(open))
    if (!open) edit.focus()
  }
  edit.onclick = () => showEdit(!app.classList.contains('editing'))
  get('#close-edit').onclick = () => showEdit(false)
  get('.setting').prepend(icon(icons.settings))
  get('#add').textContent = '添加' + ui.unit
  get('#add').prepend(icon(icons.add))
  get('#focus').append(icon(icons.expand))
  function focusMode(active: boolean) {
    if (active && overlay) showEdit(false)
    app.classList.toggle('focus', active)
    get('#focus').setAttribute('aria-pressed', String(active))
    get('#focus').title = active ? '退出专注预览' : '专注预览'
  }
  get('#focus').onclick = () => focusMode(!app.classList.contains('focus'))
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
      if (app.classList.contains('editing')) showEdit(false)
      else focusMode(false)
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's' && omni) {
      event.preventDefault()
      save.click()
    }
  })
  const syncReferences = references(info.id, get('.references'), status, () => update(false))
  get('#sample').prepend(icon(icons.sample))
  get('#save').prepend(icon(icons.save))
  get('#blank').onclick = () =>
    confirmation('清空当前内容，从空白开始？已保存的本机草稿不会改变。', () => {
      reset(false)
      update()
    })
  get('#hint').textContent = omni
    ? '草稿需手动保存，仅保存在本机当前项目。'
    : '独立预览 · 请在桌面画布中导入此视图以保存草稿和使用节点。'
  const send = get<HTMLButtonElement>('#send'),
    save = get<HTMLButtonElement>('#save')
  const canFilm = desk.film && !!omni?.canvas.addCodeFilm
  if (desk.film) {
    send.textContent = canFilm ? '创建代码视频 ↗' : '写入成片脚本 ↗'
    get('#hint').textContent = canFilm
      ? '仅创建代码视频草稿。到画布节点确认生成和渲染。'
      : '此宿主支持脚本文本交接。可将脚本连接到画布的代码视频节点，再生成成片。'
  }
  send.prepend(icon(icons.send))
  if (!omni) {
    save.hidden = send.hidden = true
    get('#hint').textContent = info.description + '  ·  导入桌面画布后可保存草稿并写入节点。'
  }
  function lock(state: boolean) {
    busy = state
    send.disabled = save.disabled = state || !omni
  }
  function output() {
    return desk.calculate(rows, values)
  }
  function select(index: number) {
    if (index < 0 || index >= rows.length) return
    selected = index
    render(false)
    get('#list').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function update(dirty = true) {
    if (dirty) {
      get('#state').textContent = '未保存'
      status('')
    }
    const { stats, segments = [], output: text, invalid } = output()
    get('.stats').replaceChildren(
      ...stats.map((x) => {
        const box = element('div')
        box.append(element('small', x.label), element('b', x.value))
        return box
      }),
    )
    get('.result').classList.toggle('invalid', Boolean(invalid))
    get('.result summary').textContent = invalid ? '检查输出问题' : '输出内容'
    if (info.id === 'code-film') get('pre').setAttribute('aria-label', '成片脚本')
    get('pre').textContent = text
    get('.number').textContent = String(rows.length)
    get('.position').textContent = rows.length ? ui.unit + '  ' + pad(selected + 1) : '暂无内容'
    const reference = syncReferences(rows, selected, frames)
    const list = get('#list')
    list.replaceChildren(
      ...rows.map((row, i) => {
        const title = caption(info.id, row)
        const item = button('', () => select(i))
        item.setAttribute('aria-current', String(i === selected))
        item.title = title
        const label = element('span', '', 'item-label')
        const details =
          info.id === 'subtitle' || info.id === 'retake'
            ? row[0] + ' – ' + row[1] + ' s'
            : info.id === 'comic'
              ? '第 ' + row[0] + ' 页'
              : row[1]
        label.append(element('b', title), element('small', details || ui.unit + ' ' + pad(i + 1)))
        const thumb = reference(i)
        if (thumb && !['mv', 'social', 'ugc', 'campaign', 'assets'].includes(info.id)) {
          thumb.classList.remove('reference')
          thumb.classList.add('thumb')
          item.append(thumb)
        }
        item.append(element('span', pad(i + 1), 'index'), label)
        if (segments[i]) item.append(element('small', Number(segments[i].weight.toFixed(2)) + 's', 'length'))
        return item
      }),
    )
    const controls = get('#controls')
    controls.replaceChildren()
    const stageName = get('#stage-name')
    stageName.textContent = ui.stage
    const root = get('.preview')
    if (!rows.length) {
      root.replaceChildren(button('添加第一个' + ui.unit, () => get('#add').click(), icons.add))
      return
    }
    const change = (i = selected) => {
      selected = i
      render()
    }
    previews(info.id, root, rows, values, segments, selected, select, change, reference, controls)
    desk.illustrate?.(root, rows, values, change, selected)
  }
  function field(text: string, data: string[], index: number, area: boolean) {
    const label = element('label', text)
    const choices = desk.choices?.[text]
    if (choices) {
      const select = element('select')
      for (const name of choices) select.append(new Option(name, name))
      select.value = choices.includes(data[index]) ? data[index] : choices[0]
      data[index] = select.value
      select.onchange = () => {
        data[index] = select.value
        update()
      }
      label.append(select)
      return label
    }
    const el = area ? element('textarea') : element('input')
    el.value = data[index] || ''
    if (el instanceof HTMLInputElement && ['标题颜色', '背景色'].includes(text)) el.type = 'color'
    el.placeholder = '填写' + text.split('（')[0]
    if (/秒|小节|宽度|高度|纵深|帧率|BPM|%|页码|语速/.test(text)) el.inputMode = 'decimal'
    el.maxLength = area ? 3500 : 350
    el.oninput = () => {
      data[index] = el.value
      update()
    }
    label.append(el)
    return label
  }
  function render(dirty = true) {
    selected = Math.max(0, Math.min(rows.length - 1, selected))
    get('.fields').replaceChildren(...desk.inputs.map((label, i) => field(label, values, i, false)))
    const i = selected,
      row = rows[i],
      area = get('#rows')
    area.replaceChildren()
    if (row) {
      const card = element('div', '', 'record'),
        nav = element('div', '', 'row-tools'),
        cells = element('div', '', 'cells')
      const move = (to: number) => {
        rows.splice(to, 0, ...rows.splice(i, 1))
        selected = to
        render()
      }
      const up = button('上移', () => move(i - 1), icons.up),
        down = button('下移', () => move(i + 1), icons.down)
      up.disabled = i === 0
      down.disabled = i === rows.length - 1
      nav.append(
        up,
        down,
        button(
          '复制',
          () => {
            const copy = [...row],
              frame = frames.get(row)
            if (frame !== undefined) frames.set(copy, frame)
            insert(copy, i + 1)
          },
          icons.copy,
        ),
        button(
          '删除',
          () => {
            const remove = () => {
              rows.splice(i, 1)
              render()
            }
            if (row.some(Boolean)) confirmation('删除' + ui.unit + ' ' + pad(i + 1) + '？', remove)
            else remove()
          },
          icons.remove,
        ),
      )
      desk.columns.forEach((label, j) => {
        const compact =
          /秒|宽度|高度|小节|页码|%|集悬念|景别|运镜|场景名|类型|名称|角色名|移动|版式|段落/.test(label)
        const input = field(label, row, j, !compact)
        if (compact) input.classList.add('compact')
        cells.append(input)
      })
      card.append(cells, nav)
      area.append(card)
    }
    update(dirty)
  }
  function insert(row: Row, i = rows.length) {
    if (rows.length >= 120) {
      status('单次最多编辑 120 行，请分批处理。')
      return
    }
    selected = i
    rows.splice(i, 0, row)
    render()
  }
  function reset(sample: boolean) {
    selected = 0
    rows = sample ? structuredClone(desk.samples) : [desk.columns.map(() => '')]
    if (sample) rows.forEach((r, i) => frames.set(r, i))
    values = desk.inputs.map((_, i) => desk.defaults?.[i] ?? '')
    render(sample)
  }
  get('#sample').onclick = () =>
    confirmation('用示例替换当前编辑内容？保存前不会改动本机草稿。', () => reset(true))
  get('#add').onclick = () => {
    showEdit(true)
    insert(desk.columns.map(() => ''))
    get('#rows').querySelector<HTMLElement>('textarea,input')?.focus()
    get('#list').lastElementChild?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  const films = element('section', '', 'films')
  if (desk.film && omni) {
    get('#materials').before(films)
    get('#materials summary').textContent = '从画布读取文稿与参考素材'
  }
  function showFilms() {
    if (!desk.film || !omni) return
    const clips = nodes.filter((n) => n.kind === 'codeVideo')
    if (!clips.length) {
      films.replaceChildren()
      return
    }
    const bar = element('div', '', 'bar')
    bar.append(
      element('small', '画布中的代码视频 · ' + clips.length),
      button('刷新作品', () => void sync()),
    )
    const strip = element('div', '', 'tabs')
    for (const clip of clips) {
      const focus = button((clip.label || '未命名影片') + ' ↗', () => {
        void omni.canvas.focus(clip.id).catch(() => status('节点已变更，请刷新'))
      })
      focus.title = '在画布中打开，继续生成、预览或渲染'
      strip.append(focus)
    }
    films.replaceChildren(bar, strip)
  }
  const search = get<HTMLInputElement>('input[type=search]'),
    filter = get<HTMLSelectElement>('#filter')
  function showNodes() {
    const found = nodes.filter(
      (node) =>
        (!filter.value || node.kind === filter.value) &&
        (node.label + ' ' + node.text).toLowerCase().includes(search.value.trim().toLowerCase()),
    )
    get('#count').textContent = '匹配 ' + found.length + ' 项 · 点击名称加入，↗ 定位原节点'
    const list = get('#nodes')
    list.replaceChildren()
    function page(from: number) {
      const batch = found.slice(from, from + 50)
      for (const node of batch) {
        const nav = element('div', '', 'guide')
        const add = button('[' + node.kind + '] ' + (node.label || node.text || node.id).slice(0, 70), () => {
          const content = (node.text || node.label || node.kind).trim()
          const source = content
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean)
          const incoming =
            info.id === 'assets'
              ? [[node.label || node.kind, node.kind, '待选', '']]
              : desk.start
                ? desk.start(source)
                : [[content, ...desk.columns.slice(1).map(() => '')]]
          const keep = rows.filter((r) => r.some(Boolean))
          if (keep.length + incoming.length > 120 || incoming.some((r) => r.some((s) => s.length > 3500))) {
            status('节点内容过长，请先在画布分段。')
            return
          }
          selected = keep.length
          rows = [...keep, ...incoming]
          render()
          status('已加入 ' + incoming.length + ' 行')
        })
        add.style.flex = '1'
        const locate = button(
          '↗',
          () => void omni?.canvas.focus(node.id).catch(() => status('节点已变更，请刷新')),
        )
        locate.style.width = '40px'
        locate.setAttribute('aria-label', '定位 ' + node.label)
        nav.append(add, locate)
        list.append(nav)
      }
      if (from + 50 < found.length) {
        const next = button('加载更多', () => {
          next.remove()
          page(from + 50)
        })
        list.append(next)
      }
    }
    page(0)
  }
  async function sync() {
    if (!omni) return
    get('#count').textContent = '读取中…'
    try {
      const next: NodeInfo[] = []
      while (true) {
        const data = await omni.canvas.list({ offset: next.length, limit: 100 })
        next.push(...data.nodes)
        if (!data.nodes.length || next.length >= data.total) break
      }
      nodes = next
      showFilms()
      filter.replaceChildren(
        new Option('全部类型', ''),
        ...Array.from(new Set(nodes.map((n) => n.kind)), (kind) => new Option(kind, kind)),
      )
      showNodes()
    } catch {
      get('#count').textContent = '读取失败，请刷新节点。'
    }
  }
  search.oninput = filter.onchange = showNodes
  get('#reload').onclick = sync
  get<HTMLDetailsElement>('#materials').ontoggle = () => {
    if (get<HTMLDetailsElement>('#materials').open && !nodes.length) void sync()
  }
  async function write(asFilm: boolean) {
    if (!omni || busy) return
    const resultText = output()
    if (resultText.invalid) {
      status('请先修正预览中的问题。')
      return
    }
    const text = resultText.output.trim()
    if (!rows.some((row) => row.some((v) => v.trim())) || !text) {
      status('请先填写内容')
      return
    }
    if (text.length > (asFilm ? 8000 : 20000)) {
      status('输出太长，请分段写入')
      return
    }
    lock(true)
    try {
      const title = (['subtitle', 'social'].includes(info.id) ? info.name : values[0] || info.name).slice(
        0,
        80,
      )
      const result = asFilm
        ? await omni.canvas.addCodeFilm!({
            title,
            brief: text,
            aspect: values[1] as FilmDraft['aspect'],
            seconds: Math.ceil(desk.calculate(rows, values).segments!.reduce((n, x) => n + x.weight, 0)),
          })
        : await omni.canvas.addText({ title, text })
      status(asFilm ? '已创建代码视频草稿' : '已添加文本节点')
      const jump = button(
        '定位新节点 ↗',
        () => void omni.canvas.focus(result.id).catch(() => status('请刷新后定位节点')),
      )
      get('.tabs').querySelector('.jump')?.remove()
      jump.className = 'jump'
      get('.tabs').append(jump)
    } catch {
      status('写入取消或未完成，编辑内容已保留。')
    } finally {
      lock(false)
    }
  }
  send.onclick = () => {
    if (canFilm) {
      const duration = output().segments!.reduce((n, x) => n + x.weight, 0)
      if (!['16:9', '9:16', '1:1', '4:5'].includes(values[1]) || duration < 5 || duration > 600) {
        status('请选择 16:9、9:16、1:1 或 4:5，片长须为 5–600 秒。')
        return
      }
    }
    void write(Boolean(canFilm))
  }
  if (canFilm) get('.tabs').append(button('另存为文本节点', () => void write(false)))
  if (!omni && desk.file)
    get('.tabs').append(
      button('下载 ' + desk.file, () => {
        if (output().invalid) {
          status('请先修正预览中的问题。')
          return
        }
        const a = element('a')
        a.href = URL.createObjectURL(new Blob([output().output], { type: 'text/plain;charset=utf-8' }))
        a.download = desk.file!
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      }),
    )
  const serialize = () => JSON.stringify({ rows, values, samples: rows.map((r) => frames.get(r) ?? null) })
  save.onclick = async () => {
    if (!omni || busy) return
    const draft = serialize()
    if (draft.length > 100000) {
      status('草稿超过本机容量，请拆分。')
      return
    }
    lock(true)
    try {
      await omni.state.set(draft)
      if (draft === serialize()) get('#state').textContent = '已保存'
    } catch {
      status('保存未完成，请重试。')
    } finally {
      lock(false)
    }
  }
  async function init() {
    reset(true)
    get('#state').textContent = '示例数据'
    if (!omni) {
      lock(false)
      get('#materials').hidden = true
      get('#state').textContent = '示例数据'
      return
    }
    app.inert = true
    lock(true)
    try {
      get('#project').textContent = (await omni.project.get()).name
      const data = await omni.state.get()
      if (data) {
        const d = JSON.parse(data)
        const strings = (r: unknown, n: number) =>
          Array.isArray(r) && r.length === n && r.every((s) => typeof s === 'string')
        if (
          !strings(d.values, desk.inputs.length) ||
          !Array.isArray(d.rows) ||
          d.rows.length > 120 ||
          !d.rows.every((r: unknown) => strings(r, desk.columns.length))
        )
          throw Error()
        rows = d.rows
        rows.forEach((r, i) => {
          const frame =
            d.samples?.[i] ?? desk.samples.findIndex((sample) => sample.every((v, j) => v === r[j]))
          if (Number.isInteger(frame) && frame >= 0 && frame < desk.samples.length) frames.set(r, frame)
        })
        values = d.values
        render(false)
        get('#state').textContent = '已恢复'
      }
    } catch {
      status('无法恢复草稿，请检查连接。保存会覆盖原稿。')
    } finally {
      app.inert = false
      lock(false)
    }
    if (desk.film) void sync()
  }
  void init()
}
