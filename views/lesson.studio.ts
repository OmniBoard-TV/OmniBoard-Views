import type { Row, StudioContext } from '../src/types'
import { button, el, pad, svgButtons } from '../src/studio.ts'
import { clock, round } from '../src/tools.ts'

const split = (s: string) =>
  s
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
const timestamp = (n: number) =>
  clock(n, true)
    .replace(',', '.')
    .replace(/\.000$/, '')
export function chapterPlan(rows: Row[]) {
  let t = 0
  return rows.map(([subject, visual, check, duration]) => {
    const topic = subject.trim()
    const [question, ...answers] = split(check)
    const at = timestamp(t)
    const raw = duration.trim() || '10'
    const valid = /^\d+(?:\.\d{1,2})?$/.test(raw) && +raw > 0 && +raw <= 1e6
    const seconds = valid ? +raw : 10
    t = round(t + seconds)
    const error = !topic ? '请填写步骤讲解' : !valid ? '请输入 0.01 至 1000000 秒，最多两位小数' : ''
    return {
      topic,
      cues: split(visual),
      question,
      answer: answers.join('\n'),
      seconds,
      at,
      range: at + ' – ' + timestamp(t),
      error,
    }
  })
}

function lever(initial: number) {
  const model = el('div', '', 'lesson-model')
  const node = <K extends keyof SVGElementTagNameMap>(
    tag: K,
    attrs: Record<string, string | number>,
    text = '',
  ) => {
    const shape = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [name, value] of Object.entries(attrs)) shape.setAttribute(name, String(value))
    shape.textContent = text
    return shape
  }
  const svg = node('svg', {
    viewBox: '0 0 620 220',
    role: 'img',
    'aria-label': '水平杠杆，右端 6 N 重物距支点 2 m。拖动左侧箭头改变动力臂。',
  })
  const path = (d: string, stroke: string, fill = 'none', width = 2) =>
    node('path', {
      d,
      stroke,
      fill,
      'stroke-width': width,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    })
  const ink = '#163f3b',
    teal = '#008473',
    orange = '#ffad52'
  const text = (x: number, y: number, word: string, fill = ink, size = 17) =>
    node('text', { x, y, fill, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 650 }, word)
  const beam = node('rect', { x: 42, y: 100, width: 538, height: 19, rx: 6, fill: ink })
  svg.append(
    path('M50 181H570', '#adc9bc', 'none', 1),
    path('M317 181L355 110L393 181Z', ink, '#74ccb0', 3),
    path('M321 174H389', ink),
    beam,
    path('M515 99V86 M492 87H538 L546 98 H484 Z', ink, '#cc7934'),
    node('rect', {
      x: 471,
      y: 37,
      width: 88,
      height: 51,
      rx: 9,
      stroke: ink,
      'stroke-width': 2.5,
      fill: orange,
    }),
    path('M501 37V28Q501 15 515 15Q529 15 529 28V37', ink, 'none', 5),
    path('M481 49L487 46H533', '#ffe0a3', 'none', 3),
    text(515, 74, '6 N', ink, 21),
    text(355, 207, '支点'),
    text(435, 153, '2 m'),
    path('M355 81V97 M355 122V154 M515 122V154', '#7f9e94', 'none', 1),
    path('M359 147H411 M459 147H513 M507 143L515 147L507 151 M362 143L355 147L362 151', ink, 'none', 1.5),
  )
  for (let x = 55; x <= 565; x += 10)
    svg.append(path('M' + x + ' 102v' + ((x - 355) % 80 === 0 ? 10 : 4), '#a3c9b8', 'none', 1))
  svg.append(
    node('circle', { cx: 355, cy: 109, r: 11, fill: '#fbfff9', stroke: ink, 'stroke-width': 3 }),
    node('circle', { cx: 355, cy: 109, r: 4, fill: ink }),
  )
  const handle = node('g', {})
  const force = text(0, 25, '', teal, 21),
    length = text(0, 70, '', teal)
  const dimension = path('', teal, 'none', 1.5)
  handle.append(
    force,
    node('circle', { cx: 0, cy: 55, r: 27, fill: teal, opacity: 0.11 }),
    path('M0 40V91M-10 80L0 92L10 80', teal, 'none', 6),
    path('M-11 48L-18 55L-11 62M11 48L18 55L11 62', teal, 'none', 2),
    node('circle', { cx: 0, cy: 109, r: 6, fill: '#8df2ca' }),
  )
  svg.append(dimension, length, handle)
  const input = el('input')
  input.type = 'range'
  input.min = '1'
  input.max = '3.5'
  input.step = '.5'
  input.value = String(initial)
  input.setAttribute('aria-label', '动力臂（米）')
  const readout = el('output')
  function draw() {
    const distance = +input.value
    const x = 355 - 80 * distance
    handle.setAttribute('transform', 'translate(' + x + ' 0)')
    dimension.setAttribute('d', 'M' + (x + 8) + ' 86H351 M' + (x + 8) + ' 82V90 M351 82V90')
    length.setAttribute('x', String((x + 355) / 2))
    length.textContent = distance + ' m'
    force.textContent = '≈ ' + round(12 / distance) + ' N'
    if (12 / distance === round(12 / distance)) force.textContent = round(12 / distance) + ' N'
    readout.textContent = '动力臂 ' + distance + ' m　·　平衡力 ' + force.textContent
    input.setAttribute('aria-valuetext', readout.textContent)
  }
  function drag(event: PointerEvent) {
    const matrix = svg.getScreenCTM()
    if (!matrix) return
    const { x } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    input.value = String((355 - x) / 80)
    draw()
  }
  handle.style.cursor = 'ew-resize'
  handle.onpointerdown = (event) => {
    handle.setPointerCapture(event.pointerId)
    drag(event)
  }
  handle.onpointermove = (event) => {
    if (handle.hasPointerCapture(event.pointerId)) drag(event)
  }
  input.oninput = draw
  draw()
  const bar = el('div', '', 'lesson-sim')
  bar.append(el('span', '移动施力点'), input, readout)
  model.append(svg, bar)
  return model
}

export function teach({
  app,
  controls,
  root,
  rows,
  values,
  reference,
  signal,
  selected,
  select,
}: StudioContext) {
  const plan = chapterPlan(rows)
  const get = <T extends HTMLElement = HTMLElement>(q: string) => app.querySelector<T>(q)!
  const slide = get('.composition'),
    scrub = get<HTMLInputElement>('.transport input')
  const fields = Array.from(
    app.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.cells textarea,.cells input'),
  )
  fields[1].placeholder = '每行一个演示动作，按顺序揭示'
  fields[2].placeholder = '首行提问，下一行可写参考答案'
  fields[3].placeholder = '默认 10 秒'
  get('.references').hidden = false
  for (const [i, hint] of [
    [1, '每行揭示一个动作'],
    [2, '首行提问，后续行写答案'],
  ] as const) {
    if (!fields[i].previousElementSibling) {
      fields[i].setAttribute('aria-label', fields[i].parentElement!.textContent || '')
      const help = el('small', hint, 'lesson-help')
      help.setAttribute('aria-hidden', 'true')
      fields[i].before(help)
    }
  }
  fields[3].setAttribute('aria-invalid', String(!!plan[selected].error && !!plan[selected].topic))
  fields[3].title = plan[selected].topic ? plan[selected].error : ''
  const issue = plan.findIndex((p) => p.error)
  if (issue >= 0) {
    const problem = button('第 ' + pad(issue + 1) + ' 步 · ' + plan[issue].error, () =>
      edit(issue, plan[issue].topic ? 3 : 0),
    )
    problem.className = 'lesson-error'
    root.prepend(problem)
  }
  const heading = get('#stage-name')
  const [, clear] = Array.from(controls.querySelectorAll('button'))
  const nav = el('div', '', 'lesson-nav')
  get('.stage').after(nav)
  const review = el('div', '', 'lesson-review')
  nav.after(review)
  let index = selected,
    layer = 0,
    live = false,
    reviewing = false
  let cue = el('div')
  const editCurrent = button('编辑此步', () => edit(index, 0))
  const question = button('查看验收问题', () => {
    pause()
    layer = layer >= limit() ? 0 : limit()
    reveal()
  })
  const back = button('上一层', () => advance(-1))
  const next = button('', () => advance(1))
  next.className = 'primary'
  const recap = button('验收回顾', () => toggleReview(!reviewing))
  const present = button('开始授课', () => mode(!live), svgButtons.play)
  const count = el('span', '', 'lesson-count')
  nav.append(back, count, editCurrent, question, next)
  controls.append(recap, present)
  function pause() {
    if (!live) scrub.dispatchEvent(new Event('input'))
  }
  function mode(on: boolean) {
    pause()
    live = on
    app.classList.toggle('lesson-live', on)
    if (!on) {
      select(index)
      get<HTMLButtonElement>('#controls button:last-child').focus()
      return
    }
    heading.textContent = '讲师演示'
    present.textContent = '返回备课'
    toggleReview(false)
    jump(index)
    next.focus()
  }
  function edit(i: number, column: number) {
    app.classList.remove('lesson-live')
    if (app.classList.contains('focus')) get<HTMLButtonElement>('#focus').click()
    select(i)
    const input = app.querySelectorAll<HTMLElement>('.cells textarea,.cells input')[column]
    input.focus()
    input.scrollIntoView({ block: 'nearest' })
  }
  function jump(to: number) {
    if (reviewing) toggleReview(false)
    index = to
    paint()
  }
  function toggleReview(visible: boolean) {
    pause()
    reviewing = visible
    root.classList.toggle('lesson-reviewing', visible)
    recap.textContent = visible ? '返回课件' : '验收回顾'
    recap.setAttribute('aria-pressed', String(visible))
    review.hidden = !visible
    if (!visible) {
      review.replaceChildren()
      return
    }
    const title = el('div', '', 'lesson-review-title')
    title.append(
      el('h3', '逐章验收'),
      el('span', plan.filter((p) => p.question).length + ' / ' + plan.length + ' 章已设题'),
    )
    review.replaceChildren(title)
    for (const [i, p] of plan.entries()) {
      const row = el('div', '', 'lesson-review-row')
      const seek = button(p.at + '  ·  ' + (p.topic || '未命名步骤'), () => {
        if (live) {
          jump(i)
          next.focus()
        } else select(i)
      })
      seek.title = live ? '重讲本章' : '编辑本章'
      const body = el('div')
      body.append(seek, el('p', p.question || '本章未设题'))
      if (p.answer) {
        const details = el('details')
        details.append(el('summary', '核对答案'), el('p', p.answer))
        body.append(details)
      }
      row.append(
        body,
        button(live ? '重讲' : p.question ? '修改' : '补题', () => (live ? seek.click() : edit(i, 2))),
      )
      review.append(row)
    }
  }
  function limit() {
    return Math.max(1, plan[index].cues.length)
  }
  function advance(by: number) {
    pause()
    const p = plan[index]
    const last = limit() - 1 + Number(!!p.question) + Number(!!p.answer)
    if (layer + by > last) {
      if (index === plan.length - 1) {
        toggleReview(true)
        recap.focus()
        return
      }
      if (!live) {
        select(index + 1)
        return
      }
      jump(index + 1)
    } else if (layer + by < 0) {
      if (index === 0) return
      if (!live) {
        select(index - 1)
        return
      }
      jump(index - 1)
    } else {
      layer += by
      reveal()
    }
  }
  function reveal() {
    const p = plan[index]
    const asking = layer >= limit(),
      answer = layer > limit()
    back.disabled = layer === 0 && index === 0
    back.textContent = layer ? '上一层' : '上一步'
    count.textContent = asking ? (answer ? '解析' : '验收') : pad(layer + 1) + ' / ' + pad(limit())
    question.hidden = !p.question || (layer + 1 === limit() && !asking)
    question.textContent = question.hidden ? '' : asking ? '收起问题' : '查看验收问题'
    question.setAttribute('aria-expanded', String(asking))
    const end = index === plan.length - 1 ? '课后回顾' : '下一步'
    next.textContent = asking
      ? p.answer && !answer
        ? '揭示答案'
        : end
      : layer + 1 < limit()
        ? '下一层 →'
        : p.question
          ? '查看验收问题'
          : end
    const body = el('div', '', 'lesson-copy')
    if (asking) {
      body.append(el('p', p.question))
      if (answer) body.append(el('p', p.answer, 'lesson-key'))
    } else if (p.cues[layer]) body.append(el('p', p.cues[layer]))
    else if (!live) body.append(button('添加分步演示', () => edit(index, 1), svgButtons.add))
    else body.append(el('p', values[1] || ''))
    cue.replaceChildren(el('b', asking ? '验收' : '演示 ' + pad(layer + 1)), body)
    cue.classList.toggle('lesson-asking', asking)
    if (layer > 0)
      slide.scrollTop = Math.max(
        0,
        cue.offsetTop + Math.min(cue.clientHeight, slide.clientHeight) - slide.clientHeight + 10,
      )
  }
  function paint() {
    if (!live) index = Number(slide.dataset.lessonStep)
    editCurrent.hidden = live || index === selected
    slide.scrollTop = 0
    layer = 0
    clear.click()
    const p = plan[index]
    const top = el('div', '', 'lesson-top')
    top.append(
      el('span', values[0]?.trim() || (/杠杆|动力臂/.test(p.topic) ? '物理实验 · 杠杆' : '课程演示')),
      el('span', p.range),
    )
    const title = el('h3', p.topic || '这一步要讲什么？')
    const image = reference(index)
    const body =
      image ||
      (/杠杆|力臂/.test(p.topic) ? lever(p.topic.includes('改变') ? 1 : 3) : el('div', '', 'lesson-plain'))
    if (!image && body.classList.contains('lesson-plain')) {
      body.append(el('span', pad(index + 1)), title)
      if (values[1]) body.append(el('div', values[1]))
    }
    cue = el('div', '', 'lesson-cue')
    cue.setAttribute('aria-live', 'polite')
    slide.replaceChildren(top)
    if (!body.contains(title)) slide.append(title)
    slide.append(body, cue)
    reveal()
  }
  heading.textContent = '备课预览'
  next.title = '授课时按 → 继续，按 ← 回退'
  present.className = 'lesson-start'
  present.title = '从当前章节开始 · 左右键逐层切换 · Esc 返回备课'
  signal.addEventListener('abort', () => {
    app.classList.remove('lesson-live')
    root.classList.remove('lesson-reviewing')
    get('.references').hidden = true
  })
  slide.addEventListener('segmentchange', paint, { signal })
  document.addEventListener(
    'keydown',
    (event) => {
      if (!live || event.isComposing) return
      if (event.key === 'Escape') {
        event.preventDefault()
        if (reviewing) toggleReview(false)
        else mode(false)
      } else if (
        !reviewing &&
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
        !(event.target instanceof HTMLInputElement)
      ) {
        event.preventDefault()
        advance(event.key === 'ArrowRight' ? 1 : -1)
      }
    },
    { capture: true, signal },
  )
  review.hidden = true
  paint()
}
