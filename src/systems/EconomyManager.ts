import type { Profile } from './SaveManager'
import { characters, pets } from '../data/characters'
import { playerLevel } from './PlayerManager'
export type Currency = 'coins' | 'gems'
export const decor = {
  color: ['原色', '草莓粉', '冰晶蓝', '蜜糖黄', '葡萄紫'],
  hat: ['原装', '王冠', '巫师帽', '星星夹'],
  tail: ['原装', '金星尾', '粉星尾'],
  trail: ['原装', '金光', '泡泡', '星尘'],
  face: ['原装', '爱心眼'],
}
export type Slot = keyof typeof decor
export const slots = Object.keys(decor) as Slot[]
export const labels = ['身体', '头饰', '尾饰', '特效', '表情']
export const cost = (type: string, i: number): [Currency, number] => {
  if (type === 'skin') {
    const r = characters[i][5]
    return r >= 3 ? ['gems', r === 3 ? 85 : 140] : ['coins', [380, 850, 1550][r]]
  }
  if (type === 'pet') return ['coins', 450 + 450 * pets[i][3]]
  return type === 'color' ? ['coins', 250] : ['gems', 18 + i * 5]
}
export function source(type: string, i: number) {
  if (type === 'skin' && i === 2) return '玩家 Lv.3'
  if (type === 'pet' && i === 2) return '玩家 Lv.4'
  if (type === 'pet' && i === 4) return '击败 30 只怪物'
  if (type === 'pet' && i === 11) return '限时活动'
  if (
    (type === 'skin' && i === 20) ||
    (type === 'pet' && i === 12) ||
    (type === 'face' && i === 1) ||
    (type === 'trail' && i === 3)
  )
    return '赛季通行证'
  return ''
}
export function spend(p: Profile, [currency, n]: [Currency, number]) {
  if (n < 0 || p[currency] < n) return false
  p[currency] -= n
  return true
}
export function owns(p: Profile, type: string, i: number) {
  if (type === 'skin') return p.owned.includes(i)
  if (type === 'pet') return !!p.petLevels[i]
  return p.decor.includes(type + i)
}
export function equip(p: Profile, type: string, i: number) {
  if (!owns(p, type, i)) return false
  if (type === 'pet') p.pet = i
  else p.outfit[type as keyof Profile['outfit']] = i
  return true
}
export function purchase(p: Profile, type: string, i: number) {
  if (source(type, i) || owns(p, type, i) || !spend(p, cost(type, i))) return false
  if (type === 'skin') p.owned.push(i)
  else if (type === 'pet') p.petLevels[i] = 1
  else p.decor.push(type + i)
  return equip(p, type, i)
}
export function upgradePet(p: Profile, i: number) {
  const n = p.petLevels[i]
  if (n < 1 || n >= 5 || !spend(p, ['coins', n * 200])) return false
  p.petLevels[i]++
  return true
}
export function talentAvailable(p: Profile, i: number) {
  return i >= 0 && i < 30 && !p.talents[i] && playerLevel(p) >= 2 && (i % 10 === 0 || !!p.talents[i - 1])
}
export function invest(p: Profile, i: number) {
  if (!talentAvailable(p, i) || !spend(p, ['coins', 120 + (i % 10) * 60])) return false
  p.talents[i] = 1
  return true
}
