import type { GameEngine } from '../engine/GameEngine'
import type { Profile } from './SaveManager'
import { skills } from '../data/skills'
import { characters, pets } from '../data/characters'
import { levels, utcDay, utcWeek, utcMonth } from '../data/worlds'
import { LocalLeaderboard } from './Leaderboard'
import { accumulate } from './QuestManager'

export interface LevelReward {
  level: number
  label: string
  coins?: number
  gems?: number
  boosts?: number
  skin?: number
  pet?: number
  decor?: string
}

export const levelRewards: readonly LevelReward[] = [
  { level: 5, label: '金币 ×150、钻石 ×10', coins: 150, gems: 10 },
  { level: 6, label: '金币 ×180、冒险笔记 ×1', coins: 180, boosts: 1 },
  { level: 7, label: '钻石 ×12', gems: 12 },
  { level: 8, label: '角色 薄荷蛇 + 金币 ×160', skin: 12, coins: 160 },
  { level: 9, label: '金币 ×220', coins: 220 },
  { level: 10, label: '伙伴 云团羊 + 钻石 ×20', pet: 7, gems: 20 },
  { level: 11, label: '金币 ×240、冒险笔记 ×1', coins: 240, boosts: 1 },
  { level: 12, label: '涂装 草莓粉 + 钻石 ×15', decor: 'color1', gems: 15 },
  { level: 13, label: '金币 ×260', coins: 260 },
  { level: 14, label: '钻石 ×18', gems: 18 },
  { level: 15, label: '角色 蜜桃蛇 + 钻石 ×25', skin: 13, gems: 25 },
  { level: 16, label: '金币 ×300、冒险笔记 ×1', coins: 300, boosts: 1 },
  { level: 17, label: '钻石 ×20', gems: 20 },
  { level: 18, label: '头饰 巫师帽 + 金币 ×280', decor: 'hat2', coins: 280 },
  { level: 19, label: '金币 ×320', coins: 320 },
  { level: 20, label: '伙伴 啾啾鸟 + 钻石 ×35', pet: 9, gems: 35 },
  { level: 21, label: '金币 ×360、冒险笔记 ×1', coins: 360, boosts: 1 },
  { level: 22, label: '钻石 ×24', gems: 24 },
  { level: 23, label: '金币 ×400', coins: 400 },
  { level: 24, label: '尾饰 金星尾 + 钻石 ×26', decor: 'tail1', gems: 26 },
  { level: 25, label: '角色 魔法蛇 + 钻石 ×45', skin: 16, gems: 45 },
  { level: 26, label: '金币 ×440、冒险笔记 ×1', coins: 440, boosts: 1 },
  { level: 27, label: '钻石 ×30', gems: 30 },
  { level: 28, label: '金币 ×480、钻石 ×20', coins: 480, gems: 20 },
  { level: 29, label: '金币 ×520、钻石 ×25', coins: 520, gems: 25 },
  { level: 30, label: '角色 火焰蛇 + 钻石 ×80 + 金币 ×600', skin: 18, gems: 80, coins: 600 },
]

export const playerLevel = (p: Profile) => Math.floor(Math.sqrt(p.xp / 90)) + 1
export function playerProgress(p: Profile) {
  const l = playerLevel(p)
  return { now: p.xp - (l - 1) ** 2 * 90, goal: (l * 2 - 1) * 90 }
}
export function nextLevelReward(level: number) {
  if (level < 2) return { level: 2, label: '解锁天赋树与生存挑战' }
  if (level < 3) return { level: 3, label: '解锁竞技模式 + 西瓜蛇' }
  if (level < 4) return { level: 4, label: '解锁伙伴 · 抱抱熊' }
  return levelRewards.find((r) => r.level > level) || null
}
export function grantLevelRewards(p: Profile) {
  const level = playerLevel(p)
  const unlocked: string[] = []
  for (const r of levelRewards) {
    if (level < r.level) break
    const key = 'lv' + r.level
    if (p.claimed.includes(key)) continue
    p.claimed.push(key)
    if (r.coins) p.coins += r.coins
    if (r.gems) p.gems += r.gems
    if (r.boosts) p.boosts += r.boosts
    if (r.skin !== undefined) {
      if (!p.owned.includes(r.skin)) p.owned.push(r.skin)
      else p.gems += 35
    }
    if (r.pet !== undefined) {
      if (!p.petLevels[r.pet]) p.petLevels[r.pet] = 1
      else p.gems += 25
    }
    if (r.decor) {
      if (!p.decor.includes(r.decor)) p.decor.push(r.decor)
      else p.gems += 12
    }
    unlocked.push('Lv.' + r.level + ' 成长礼 · ' + r.label)
  }
  return unlocked
}
export const MIN_GAME_SECONDS = 15
export function settle(p: Profile, g: GameEngine) {
  if (g.settled || g.status !== 'ended') throw Error('对局尚未结束或已结算')
  g.settled = true
  const { mode, stage } = g.options
  const old = playerLevel(p)
  const news: string[] = []
  const realGame = g.time >= MIN_GAME_SECONDS || g.won || g.hp <= 0
  const today = utcDay()
  const expiredDaily = mode === 'daily' && g.options.seed !== today
  if (expiredDaily) news.push('每日挑战已换日，本局不计新周期任务与今日榜')
  if (realGame || g.score > 0) {
    const record = {
      score: g.score,
      length: g.highLength,
      date: mode === 'daily' ? g.options.seed * 86400000 : Date.now(),
      mode,
      time: Math.floor(g.time),
    }
    if (new LocalLeaderboard(p).submit(record) && g.score) news.push('刷新本地最高分')
  }
  if (!realGame) {
    news.push('未满 ' + MIN_GAME_SECONDS + ' 秒主动结束，不发奖励、不计任务')
    return { coins: 0, xp: 0, news }
  }
  let xp = Math.floor(g.time * 0.32 + g.count * 2 + g.kills * 4) + (g.won ? 60 : 5)
  const coins = Math.floor((g.coins + g.count * 0.8 + (g.won ? 90 : 5)) * g.pet.coins)
  if (mode === 'adventure' && p.boosts) {
    xp = Math.ceil(xp * 1.25)
    p.boosts--
    news.push('已使用冒险笔记 · 经验 +25%')
  }
  p.xp += xp
  p.coins += coins
  const level = playerLevel(p)
  if (level > old) news.push('冒险家等级提升至 Lv.' + level)
  if (old < 2 && level >= 2) news.push('已解锁天赋树与生存挑战')
  if (old < 3 && level >= 3) news.push('已解锁竞技模式')
  if (level >= 3 && !p.owned.includes(2)) {
    p.owned.push(2)
    news.push('解锁角色 · ' + characters[2][0])
  }
  if (level >= 4 && !p.petLevels[2]) {
    p.petLevels[2] = 1
    news.push('解锁伙伴 · ' + pets[2][0])
  }
  news.push(...grantLevelRewards(p))
  if (mode === 'adventure') {
    const stars = g.levels.stars(g)
    if (stars && !p.stars[stage] && levels[stage + 1])
      news.push('开启新关卡 · ' + levels[stage + 1].name)
    p.stars[stage] = Math.max(stars, p.stars[stage])
    p.stats['map' + g.levels.world] = 1
    if (g.bossKilled) p.stats['boss' + g.levels.world] = 1
  }
  const values = {
    games: 1,
    food: g.count,
    picks: g.picks,
    kills: g.kills,
    wins: +g.won,
    links: g.skills.combos.length,
    [mode]: 1,
    [mode + 'Wins']: +g.won,
    [mode + 'Time']: Math.floor(g.time),
  }
  accumulate(p.stats, values)
  if (!expiredDaily) accumulate(p.daily, values)
  if (!expiredDaily || utcWeek(g.options.seed) === utcWeek(today)) accumulate(p.weekly, values)
  if (!expiredDaily || utcMonth(g.options.seed) === utcMonth(today)) accumulate(p.activity, values)
  for (const [k, n] of Object.entries({
    maxTime: Math.floor(g.time),
    score: g.score,
    maxFood: g.count,
    combo: g.bestCombo,
  }))
    p.stats[k] = Math.max(p.stats[k] || 0, n)
  g.eaten.forEach((n, i) => {
    if (n) p.stats['food' + i] = 1
  })
  skills.forEach(([k], i) => {
    if (g.skills.rank(k)) p.stats['skill' + i] = 1
  })
  for (const [a] of g.skills.combos) p.stats['link' + a] = 1
  if (p.stats.kills >= 30 && !p.petLevels[4]) {
    p.petLevels[4] = 1
    news.push('解锁宠物 · 小飞龙')
  }
  return { coins, xp, news }
}
