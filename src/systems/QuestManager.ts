import type { Profile, Metrics } from './SaveManager'
import { achievements, metric, type Goal } from './AchievementManager'
export const daily: Goal[] = [
  { title: '今日启程', metric: 'games', target: 3, desc: '完成对局', coins: 120, gems: 1, pass: 30 },
  { title: '大胃王', metric: 'food', target: 100, desc: '吃掉食物', coins: 110, gems: 1, pass: 30 },
  {
    title: '初试身手',
    metric: 'picks',
    target: 2,
    desc: '学习或升级技能',
    coins: 60,
    gems: 1,
    pass: 20,
  },
  {
    title: '探索森林',
    metric: 'adventureWins',
    target: 1,
    desc: '通过冒险关卡',
    coins: 140,
    gems: 2,
    pass: 40,
  },
]
export const weekly: Goal[] = [
  {
    title: '战术多面手',
    metric: 'links',
    target: 5,
    desc: '激活技能羁绊',
    coins: 260,
    gems: 6,
    pass: 110,
  },
  {
    title: '勇闯秘境',
    metric: 'dailyWins',
    target: 3,
    desc: '赢得每日挑战',
    coins: 350,
    gems: 8,
    pass: 140,
  },
  {
    title: '无尽远行',
    metric: 'endlessTime',
    target: 360,
    desc: '无尽模式累计生存秒数',
    coins: 220,
    gems: 5,
    pass: 100,
  },
  {
    title: '竞技达人',
    metric: 'arena',
    target: 2,
    desc: '完成竞技对局',
    coins: 230,
    gems: 5,
    pass: 100,
  },
  {
    title: '危险游戏',
    metric: 'survival',
    target: 2,
    desc: '参加生存挑战',
    coins: 230,
    gems: 5,
    pass: 100,
  },
]
export const goalSets = [daily, weekly, achievements]
export function getProgress(p: Profile, tab: number, i: number) {
  const goal = goalSets[tab][i]
  const value = tab === 2 ? metric(p, goal.metric) : (tab === 0 ? p.daily : p.weekly)[goal.metric] || 0
  const key = ['day', 'week', 'ach'][tab] + i
  const done = p.claimed.includes(key)
  return { goal, value, done, key, can: !done && value >= goal.target }
}
export const rewardTab = (p: Profile) =>
  goalSets.findIndex((set, t) => set.some((_, i) => getProgress(p, t, i).can))
export const availableReward = (p: Profile) => rewardTab(p) !== -1
export function claim(p: Profile, tab: number, i: number) {
  const { goal, can, key } = getProgress(p, tab, i)
  if (!can) return false
  p.coins += goal.coins
  p.gems += goal.gems
  p.seasonXp += goal.pass
  p.claimed.push(key)
  return true
}
export function accumulate(target: Metrics, values: Metrics) {
  for (const [k, v] of Object.entries(values)) target[k] = (target[k] || 0) + v
}
