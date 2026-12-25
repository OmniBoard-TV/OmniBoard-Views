import type { Desk } from '../src/types'
import { lines, stat, num, round } from '../src/tools.ts'
const coord = (v: string) => Math.min(100, Math.max(0, Number.isFinite(+v) && v !== '' ? +v : 50))
export default {
  inputs: ['场地', '宽度（米）', '纵深（米）'],
  defaults: ['', '10', '8'],
  columns: ['名称', '对象', 'X %', 'Y %'],
  choices: { 对象: ['演员', '机位', '道具'] },
  samples: [
    ['客人', '演员', '25', '34'],
    ['店主', '演员', '70', '29'],
    ['A', '机位', '44', '84'],
    ['餐台', '道具', '48', '43'],
  ],
  calculate(rows, [name, width, height]) {
    const cast = rows.filter((r) => r[1] === '演员')
    const cams = rows.filter((r) => r[1] === '机位')
    const x = (r: string[]) => (coord(r[2]) * num(width, 10)) / 100,
      y = (r: string[]) => (coord(r[3]) * num(height, 8)) / 100
    const sight = lines(
      cams,
      (c) =>
        c[0] +
        ' → ' +
        cast.map((p) => p[0] + ' ' + round(Math.hypot(x(c) - x(p), y(c) - y(p))) + ' m').join(' · '),
    )
    return {
      stats: [stat('演员', cast.length), stat('机位', cams.length)],
      output: [
        name,
        '左上角为原点（米）',
        lines(rows, (r) => r[1] + ' ' + r[0] + ' · ' + round(x(r)) + ', ' + round(y(r))),
        sight,
      ].join('\n'),
    }
  },
  illustrate(root, rows, values, change, selected) {
    const board = document.createElement('canvas')
    board.width = 760
    board.height = Math.min(
      880,
      Math.max(320, Math.round((board.width * num(values[2], 8)) / num(values[1], 10))),
    )
    board.style.width = `min(100%, ${(56 * board.width) / board.height}vh)`
    board.style.touchAction = 'none'
    board.setAttribute('aria-label', '机位俯视图，可拖动标记或编辑坐标')
    const caption = document.createElement('small')
    caption.textContent = '拖动标记调整位置，虚线表示机位到演员的视线。'
    const tools = document.createElement('div')
    tools.className = 'floor-tools'
    let showSight = true,
      grid = true
    for (const title of ['视线', '网格']) {
      const b = document.createElement('button')
      b.textContent = title
      b.setAttribute('aria-pressed', 'true')
      b.onclick = () => {
        if (title === '视线') showSight = !showSight
        else grid = !grid
        b.setAttribute('aria-pressed', String(title === '视线' ? showSight : grid))
        paint()
      }
      tools.append(b)
    }
    root.append(tools, board, caption)
    const ctx = board.getContext('2d')!
    const x = (r: string[]) => (coord(r[2]) * board.width) / 100,
      y = (r: string[]) => (coord(r[3]) * board.height) / 100
    function paint() {
      ctx.fillStyle = '#102229'
      ctx.fillRect(0, 0, board.width, board.height)
      ctx.lineWidth = 1
      ctx.strokeStyle = '#254149'
      ctx.strokeRect(8, 8, board.width - 16, board.height - 16)
      if (grid)
        for (let i = 0; i < 10; i++)
          for (let j = 0; j < 10; j++) ctx.strokeRect(i * 76, (j * board.height) / 10, 76, board.height / 10)
      ctx.setLineDash([10, 7])
      ctx.strokeStyle = '#a2b6bd'
      ctx.lineWidth = 2
      if (showSight)
        for (const c of rows.filter((r) => r[1] === '机位'))
          for (const a of rows.filter((r) => r[1] === '演员')) {
            const angle = Math.atan2(y(a) - y(c), x(a) - x(c))
            ctx.beginPath()
            ctx.moveTo(x(c), y(c))
            ctx.arc(x(c), y(c), Math.hypot(x(a) - x(c), y(a) - y(c)), angle - 0.29, angle + 0.29)
            ctx.closePath()
            ctx.fillStyle = 'rgba(124,220,206,.12)'
            ctx.fill()
            ctx.beginPath()
            ctx.moveTo(x(c), y(c))
            ctx.lineTo(x(a), y(a))
            ctx.stroke()
          }
      ctx.setLineDash([])
      ctx.font = 'bold 24px sans-serif'
      for (const r of rows) {
        ctx.fillStyle = r[1] === '机位' ? '#cbfa79' : r[1] === '演员' ? '#b7aaff' : '#ffc67a'
        ctx.beginPath()
        ctx.arc(x(r), y(r), 16, 0, 2 * Math.PI)
        ctx.fill()
        if (rows[selected] === r) {
          ctx.beginPath()
          ctx.arc(x(r), y(r), 25, 0, Math.PI * 2)
          ctx.strokeStyle = '#fff'
          ctx.stroke()
        }
        ctx.fillText(r[0].slice(0, 6), Math.min(board.width - 140, x(r) + 21), Math.max(24, y(r) - 12))
      }
    }
    paint()
    let picked: string[] | undefined
    board.onpointerdown = (e) => {
      const px = (e.offsetX * board.width) / board.clientWidth,
        py = (e.offsetY * board.height) / board.clientHeight
      picked = rows.find((r) => Math.hypot(x(r) - px, y(r) - py) < 42)
      if (picked) board.setPointerCapture(e.pointerId)
    }
    board.onpointermove = (e) => {
      if (!picked) return
      picked[2] = String(Math.round(coord(String((100 * e.offsetX) / board.clientWidth))))
      picked[3] = String(Math.round(coord(String((100 * e.offsetY) / board.clientHeight))))
      paint()
    }
    board.onpointerup = board.onpointercancel = () => {
      if (picked) {
        const index = rows.indexOf(picked)
        picked = undefined
        change(index)
      }
    }
  },
} satisfies Desk
