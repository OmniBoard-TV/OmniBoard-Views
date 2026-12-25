import type { Desk } from '../src/types'
import { stat, time } from '../src/tools.ts'
import { pad } from '../src/studio.ts'
import { teach, chapterPlan } from './lesson.studio.ts'

export default {
  inputs: ['课程标题', '学习目标'],
  columns: ['步骤讲解', '画面演示', '验收问题', '秒数'],
  samples: [
    [
      '认识杠杆',
      '观察横杆转动时，哪一点始终不动？\n找到支点，指出施力点和重物的位置。',
      '支点在哪里？\n横杆与三角支架相接的圆轴就是支点。',
      '18',
    ],
    [
      '改变动力臂',
      '保持重物不动，把施力点移到距支点 1 m 处。\n再移到 3 m 处，比较两次的平衡力。',
      '动力臂变为原来的 3 倍，平衡力如何变化？\n由 12 N 降至 4 N，变为原来的三分之一。',
      '25',
    ],
    [
      '验证杠杆平衡',
      '忽略杆重与摩擦，重物一端的力矩为 6 N × 2 m。\n移动施力点，验证动力 × 动力臂始终为 12 N·m。',
      '动力臂为 2 m 时，平衡需要多大力？\n12 N·m ÷ 2 m = 6 N，方向竖直向下。',
      '22',
    ],
    [
      '从杠杆到撬棒',
      '想一想，撬开箱盖时手应该握在哪里？\n保持支点和箱盖位置不变，比较握住长柄两端的效果。',
      '怎样握撬棒更省力？\n在施力方向与棒垂直时，手离支点越远，所需的力越小。',
      '15',
    ],
  ],
  start: (lines) => lines.map((l) => [l, '', '', '10']),
  enhance: teach,
  file: '课程讲义.txt',
  calculate(rows, [title, goal]) {
    const plan = chapterPlan(rows)
    const total = plan.reduce((sum, p) => sum + p.seconds, 0)
    const errors = plan.flatMap((p, i) => (p.error ? ['第 ' + pad(i + 1) + ' 步 · ' + p.error] : []))
    if (!rows.length) errors.push('请先添加步骤')
    const lessons = plan.map((p, i) =>
      [
        '第 ' + pad(i + 1) + ' 章　' + p.topic + '　' + p.range,
        ...p.cues.map((cue, k) => '  ' + (k + 1) + '. ' + cue),
        p.question && '验收问题　' + p.question,
      ]
        .filter(Boolean)
        .join('\n'),
    )
    const answers = plan.flatMap((p, i) => (p.answer ? [pad(i + 1) + '　' + p.answer] : []))
    return {
      total,
      segments: plan.map((p, i) => ({ label: pad(i + 1), weight: p.seconds })),
      stats: [
        stat('课程', time(total)),
        stat('步骤', rows.length),
        stat('缺提问', plan.filter((p) => !p.question).length),
      ],
      invalid: !!errors.length,
      output: [
        errors.join('\n'),
        (title?.trim() || plan[0]?.topic || '未命名课程') + ' · 课程讲义',
        goal?.trim() && '学习目标　' + goal.trim(),
        '章节索引　' + time(total) + '\n' + plan.map((p) => p.at + '　' + p.topic).join('\n'),
        ...lessons,
        answers.length && '参考答案\n' + answers.join('\n'),
      ]
        .filter(Boolean)
        .join('\n\n'),
    }
  },
} satisfies Desk
