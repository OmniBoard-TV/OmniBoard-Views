import type { Desk } from '../src/types'
import { lines, num, stat } from '../src/tools.ts'
export default {
  inputs: ['原片宽度', '原片高度', '焦点 X %', '焦点 Y %'],
  defaults: ['1920', '1080', '50', '50'],
  columns: ['渠道', '目标宽度', '目标高度'],
  samples: [
    ['竖屏短视频', '1080', '1920'],
    ['方形封面', '1080', '1080'],
    ['横版正片', '1920', '1080'],
  ],
  calculate(rows, [width, height, x, y]) {
    const w = num(width, 1920),
      h = num(height, 1080)
    let min = 100
    function crop(size: number, used: number, focus: string) {
      return Math.round(
        Math.max(0, Math.min(size - used, (size * (Number.isFinite(+focus) ? +focus : 50)) / 100 - used / 2)),
      )
    }
    const text = lines(rows, ([name, rw, rh]) => {
      const ratio = num(rw, 1) / num(rh, 1)
      const cw = Math.round(Math.min(w, h * ratio)),
        ch = Math.round(Math.min(h, w / ratio))
      const percent = Math.round((100 * cw * ch) / w / h)
      min = Math.min(percent, min)
      return (
        name +
        ' → ' +
        rw +
        '×' +
        rh +
        '　保留 ' +
        percent +
        '%\n裁切 ' +
        cw +
        '×' +
        ch +
        '　左 ' +
        crop(w, cw, x) +
        ' / 上 ' +
        crop(h, ch, y) +
        ' px'
      )
    })
    return {
      stats: [stat('版本', rows.length), stat('最低保留', min + '%')],
      output: '原片 ' + w + '×' + h + '\n' + text,
    }
  },
} satisfies Desk
