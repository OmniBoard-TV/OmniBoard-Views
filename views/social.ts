import type { Desk } from '../src/types'
import { stat } from '../src/tools.ts'
import { adapt, enhance, margin, presets } from './social.studio.ts'

export default {
  inputs: ['原片宽度', '原片高度', '焦点 X %', '焦点 Y %'],
  defaults: ['1920', '1080', '50', '50'],
  columns: ['渠道', '目标宽度', '目标高度'],
  samples: presets.slice(0, 3).map(([, name, width, height]) => [name, width, height]),
  enhance,
  calculate(rows, values) {
    const { w, h, x, y, error, versions } = adapt(rows, values)
    const valid = versions.flatMap((v) => (v.crop ? [v.crop] : []))
    const output = [
      error || `原片 ${w}×${h} px　焦点 X ${x}% / Y ${y}%`,
      '从原片左上角按像素裁切，再缩放至目标尺寸。安全区按四边内缩 ' + margin + '% 检查焦点。',
    ]
    if (!rows.length) output.push('请添加画幅。')
    versions.forEach(({ name, width, height, crop }, i) => {
      const label = `${i + 1}. ${name || '未命名画幅'}`
      if (!crop) {
        output.push(label + ' · ' + (error || '请填写目标宽高（1–1000000 的整数）'))
        return
      }
      const { cw, ch, left, top, percent, safe, scale } = crop
      output.push(
        `${label} → ${width}×${height} px　保留 ${percent}%`,
        `裁切 ${cw}×${ch}　左 ${left} / 上 ${top} px　${scale}　${safe ? '焦点安全' : '焦点靠边，需复核'}`,
      )
    })
    return {
      stats: [
        stat('版本', rows.length),
        stat('最低保留', valid.length ? Math.min(...valid.map((v) => v.percent)) + '%' : '—'),
        stat('焦点靠边', valid.filter((v) => !v.safe).length),
      ],
      invalid: !rows.length || valid.length !== rows.length,
      output: output.join('\n'),
    }
  },
} satisfies Desk
