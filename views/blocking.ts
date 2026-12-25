import type { Desk } from '../src/types'
import { calculate, floor } from './blocking.studio.ts'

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
  calculate,
  enhance: floor,
  file: '走位清单.txt',
} satisfies Desk
