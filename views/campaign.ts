import type { Desk } from '../src/types'
import { campaignStudio, campaignOutput } from './campaign.studio.ts'

export default {
  inputs: ['广告主题', '最多版本'],
  defaults: ['', '12'],
  columns: ['开头钩子', '证据或演示', '行动文案'],
  samples: [
    ['只留一件随身物品，你选什么？', '实拍收纳前后', '看看内部结构'],
    ['一只包如何装下一整天？', '展示隔层与开合', '选择日常配色'],
  ],
  calculate: campaignOutput,
  enhance: campaignStudio,
} satisfies Desk
