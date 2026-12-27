import type { GameEngine } from '../engine/GameEngine'
import type { Profile } from './SaveManager'
import { skills } from '../data/skills'
import { characters, pets } from '../data/characters'
import { levels } from '../data/worlds'
import { LocalLeaderboard } from './Leaderboard'
import { accumulate } from './QuestManager'
export const playerLevel = (p: Profile) => Math.floor(Math.sqrt(p.xp / 90)) + 1
export function playerProgress(p: Profile) {
  const l = playerLevel(p)
  return { now: p.xp - (l - 1) ** 2 * 90, goal: (l * 2 - 1) * 90 }
}
export function settle(p: Profile, g: GameEngine) {
  if (g.settled || g.status !== 'ended') throw Error('对局尚未结束或已结算')
  g.settled = true
  const { mode, stage } = g.options
  const old = playerLevel(p)
  const news: string[] = []
  const realGame = g.time >= 15 || g.won || g.hp <= 0
  let xp = Math.floor(g.time * 0.32 + g.count * 2 + g.kills * 4) + (g.won ? 60 : realGame ? 5 : 0)
  const coins = Math.floor((g.coins + g.count * 0.8 + (g.won ? 90 : realGame ? 5 : 0)) * g.pet.coins)
  if (realGame && mode === 'adventure' && p.boosts) {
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
  if (mode === 'adventure') {
    const stars = g.levels.stars(g)
    if (stars && !p.stars[stage] && levels[stage + 1])
      news.push('开启新关卡 · ' + levels[stage + 1].name)
    p.stars[stage] = Math.max(stars, p.stars[stage])
    p.stats['map' + g.levels.world] = 1
    if (g.bossKilled) p.stats['boss' + g.levels.world] = 1
  }
  const values = {
    games: +realGame,
    food: g.count,
    picks: g.skills.level - 1,
    kills: g.kills,
    wins: +g.won,
    links: g.skills.combos.length,
    [mode]: +realGame,
    [mode + 'Wins']: +g.won,
    [mode + 'Time']: Math.floor(g.time),
  }
  for (const data of [p.stats, p.daily, p.weekly, p.activity]) accumulate(data, values)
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
  if (p.stats.kills >= 30 && !p.petLevels[4]) {
    p.petLevels[4] = 1
    news.push('解锁宠物 · 小飞龙')
  }
  return { coins, xp, news }
}
