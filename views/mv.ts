import type { Desk } from '../src/types'
import { num, timed, stat, time } from '../src/tools.ts'
export default {
  inputs: ['项目名', 'BPM', '每小节拍数'],
  defaults: ['', '120', '4'],
  columns: ['段落', '表演与叙事', '转场', '小节数'],
  samples: [
    ['开场', '空舞台，一束逆光', '淡入', '4'],
    ['主段', '人物进入光区', '硬切', '8'],
    ['收尾', '镜头抬升', '叠化', '4'],
  ],
  calculate(rows, [title, bpm, meter]) {
    const beat = 60 / num(bpm, 120),
      bar = beat * num(meter, 4)
    const seq = timed(
      rows,
      (r) => num(r[3], 1) * bar,
      ([name, scene, cut, bars]) => name + ' · ' + num(bars, 1) + ' 小节　' + scene + ' / ' + cut,
    )
    return {
      ...seq,
      stats: [stat('每拍', time(beat)), stat('每小节', time(bar)), stat('总时长', time(seq.total))],
      output: [title, bpm + ' BPM', seq.output].join('\n'),
    }
  },
} satisfies Desk
