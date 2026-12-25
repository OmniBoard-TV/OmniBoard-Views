import type { Desk } from '../src/types'
import { stat, time } from '../src/tools.ts'
import { enhance, sequence } from './mv.studio.ts'

export default {
  inputs: ['项目名', 'BPM', '每小节拍数'],
  defaults: ['', '120', '4'],
  columns: ['段落', '表演与叙事', '转场', '小节数'],
  samples: [
    ['开场', '空舞台，一束逆光', '淡入', '4'],
    ['主段', '人物进入光区', '硬切', '8'],
    ['收尾', '镜头抬升', '叠化', '4'],
  ],
  enhance,
  calculate(rows, values) {
    const { parts, meter, beat, count, issues } = sequence(rows, values)
    const total = count * meter * beat
    const invalid = issues.length > 0
    const output = invalid
      ? issues.map((issue) => issue.message)
      : [
          values[0],
          values[1] + ' BPM · 每小节 ' + meter + ' 拍 · 共 ' + count + ' 小节 / ' + time(total),
          ...parts.map(({ start, end, index }) => {
            const [name, scene, cut] = rows[index]
            return [
              time(start * meter * beat) + ' → ' + time(end * meter * beat),
              '第 ' + (start + 1) + (end > start + 1 ? '–' + end : '') + ' 小节',
              name,
              scene,
              cut && '转场 · ' + cut,
            ]
              .filter(Boolean)
              .join('　')
          }),
        ]
    return {
      total,
      invalid,
      segments: parts.map(({ index, start, end }) => ({
        label: String(index + 1).padStart(2, '0'),
        weight: (end - start) * meter * beat,
      })),
      stats: [stat('每拍', time(beat)), stat('每小节', time(meter * beat)), stat('总时长', time(total))],
      output: output.filter(Boolean).join('\n'),
    }
  },
} satisfies Desk
