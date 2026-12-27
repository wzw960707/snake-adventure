import { characters, pets } from '../data/characters'
import { skills, synergies } from '../data/skills'
import { worlds } from '../data/worlds'
import { foods } from '../engine/FoodManager'
import type { Profile } from './SaveManager'

export const collections = [
  ['蛇蛇', characters.map((c) => c[0])],
  ['宠物', pets.map((p) => p[0])],
  ['食物', foods.map((f) => f[0])],
  ['技能', skills.map((s) => s[1])],
  ['地图', worlds.map((w) => w[0])],
  ['首领', worlds.map((w) => w[1])],
] as const
export function discovered(p: Profile, tab: number, i: number) {
  if (tab === 0) return p.owned.includes(i)
  if (tab === 1) return !!p.petLevels[i]
  return !!p.stats[['', '', 'food', 'skill', 'map', 'boss'][tab] + i]
}
export function collectionCount(p: Profile, tab: number) {
  return collections[tab][1].filter((_, i) => discovered(p, tab, i)).length
}
export interface Goal {
  title: string
  metric: string
  target: number
  desc: string
  coins: number
  gems: number
  pass: number
}
const series: [string, string, string, number[]][] = [
  ['初出茅庐', 'wins', '取得胜利', [1, 5, 15, 35]],
  ['美食猎手', 'maxFood', '单局收集食物', [20, 50, 100, 180]],
  ['屹立不倒', 'maxTime', '单局生存秒数', [60, 120, 180, 300]],
  ['蛇蛇家族', 'skins', '收集不同蛇蛇', [3, 5, 10, 20]],
  ['并肩同行', 'pets', '拥有宠物', [2, 5, 8, 12]],
  ['冒险足迹', 'clears', '通过不同关卡', [1, 6, 12, 24]],
  ['星光熠熠', 'stars', '累计关卡星星', [3, 15, 36, 72]],
  ['首领克星', 'bosses', '击败不同首领', [1, 3, 6]],
  ['闪亮新星', 'score', '单局得分', [1000, 5000, 15000, 30000]],
  ['一气呵成', 'combo', '最高连击', [5, 15, 30, 60]],
  ['技能学者', 'skills', '习得不同技能', [5, 16, 32]],
  ['精英猎人', 'kills', '累计击败怪物', [10, 50, 150]],
  ['全味体验', 'normal', '收集四种基础水果', [4]],
  ['战术大师', 'arenaWins', '竞技场获胜', [1, 5]],
  ['极限生存', 'survivalWins', '完成生存挑战', [1, 5]],
  ['日新月异', 'dailyWins', '完成每日挑战', [1, 7]],
  ...synergies.map(
    ([a, b, n]) =>
      [
        n,
        'link' + a,
        '同局习得 ' + skills.find((s) => s[0] === a)![1] + ' 与 ' + skills.find((s) => s[0] === b)![1],
        [1],
      ] as [string, string, string, number[]],
  ),
]
export const achievements: Goal[] = series.flatMap(([name, metric, desc, goals]) =>
  goals.map((target, i) => ({
    title: name + (goals.length === 1 ? '' : ' ' + ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][i]),
    metric,
    target,
    desc,
    coins: 60 + 50 * i,
    gems: 4 + i * 3,
    pass: 0,
  })),
)
export function metric(p: Profile, key: string) {
  switch (key) {
    case 'skins':
      return p.owned.length
    case 'pets':
      return p.petLevels.filter(Boolean).length
    case 'clears':
      return p.stars.filter(Boolean).length
    case 'stars':
      return p.stars.reduce((a, b) => a + b, 0)
    case 'skills':
      return collectionCount(p, 3)
    case 'bosses':
      return collectionCount(p, 5)
    case 'normal':
      return [0, 1, 2, 3].filter((i) => p.stats['food' + i]).length
    default:
      return p.stats[key] || 0
  }
}
