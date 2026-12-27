import { utcDay, utcWeek, utcMonth } from '../data/worlds'
import { events, free, premium, type Reward } from '../data/events'
import type { Profile } from './SaveManager'
import { spend } from './EconomyManager'
export const seasonId = (day: number) => Math.floor((day - 20000) / 30) + 1
export const nextSeason = (day: number) => 20000 + seasonId(day) * 30 - day
export const eventFor = (day: number) =>
  events.find((e) => e.months.includes(new Date(day * 86400000).getUTCMonth() + 1))
export function rollover(p: Profile, day = utcDay()) {
  if (p.day >= day) return false
  const week = utcWeek(day),
    season = seasonId(day)
  const expire = (prefix: string) => {
    p.claimed = p.claimed.filter((s) => !s.startsWith(prefix))
  }
  if (utcMonth(day) !== utcMonth(p.day)) {
    p.activity = {}
    expire('event')
  }
  if (p.season !== season) {
    p.season = season
    p.seasonXp = 0
    p.premium = false
    expire('pass')
  }
  if (p.week !== week) {
    p.week = week
    p.weekly = {}
    expire('week')
  }
  p.day = day
  p.daily = {}
  expire('day')
  return true
}
export function grant(p: Profile, r: Reward) {
  const i = r.amount
  switch (r.kind) {
    case 'gems':
    case 'coins':
      p[r.kind] += i
      break
    case 'pet':
      if (!p.petLevels[i]) p.petLevels[i] = 1
      else p.gems += 25
      break
    case 'skin':
      if (!p.owned.includes(i)) p.owned.push(i)
      else p.gems += 35
      break
    default:
      if (!p.decor.includes(r.kind + i)) p.decor.push(r.kind + i)
      else p.gems += 12
  }
}
export function rewards(p: Profile) {
  const event = eventFor(p.day)
  return [
    {
      key: 'dayGift',
      title: '每日补给',
      desc: '每天免费领取一次',
      value: 1,
      target: 1,
      reward: { kind: 'coins', amount: 80 } as Reward,
    },
    {
      key: 'dayWin',
      title: '每日试炼',
      desc: '赢得每日挑战',
      value: p.daily.dailyWins || 0,
      target: 1,
      reward: { kind: 'gems', amount: 5 } as Reward,
    },
    ...(event
      ? [
          {
            key: 'event0',
            title: event.name,
            desc: event.label + ' · 本月限时',
            value: p.activity[event.metric] || 0,
            target: event.target,
            reward: event.reward,
          },
        ]
      : []),
  ]
}
export function claimEvent(p: Profile, i: number) {
  const e = rewards(p)[i]
  if (!e || p.claimed.includes(e.key) || e.value < e.target) return false
  p.claimed.push(e.key)
  grant(p, e.reward)
  return true
}
export function hasPassReward(p: Profile) {
  return free.some(
    (_, row) =>
      p.seasonXp >= (row + 1) * 100 &&
      (!p.claimed.includes('passf' + row) || (p.premium && !p.claimed.includes('passp' + row))),
  )
}
export function claimPass(p: Profile, row: number, paid: boolean) {
  const key = 'pass' + (paid ? 'p' : 'f') + row
  const reward = (paid ? premium : free)[row]
  if (!reward || (paid && !p.premium) || p.seasonXp < (row + 1) * 100 || p.claimed.includes(key))
    return false
  p.claimed.push(key)
  grant(p, reward)
  return true
}
export function unlockPass(p: Profile) {
  if (p.premium || !spend(p, ['gems', 90])) return false
  p.premium = true
  return true
}
