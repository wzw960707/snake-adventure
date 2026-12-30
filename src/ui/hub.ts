import { characters, pets, rarity, tints } from '../data/characters'
import { dailyRules, ruleFor, utcDay, worlds } from '../data/worlds'
import { listPackLevels, runtimeLevel, type PackId } from '../data/chapters'
import { skills, synergies } from '../data/skills'
import type { Reward } from '../data/events'
import { foods } from '../engine/FoodManager'
import { talents } from '../systems/PetManager'
import {
  collections,
  collectionCount,
  collectionMilestones,
  discovered,
} from '../systems/AchievementManager'
import { goalSets, getProgress } from '../systems/QuestManager'
import {
  cost,
  source,
  owns,
  slots,
  decor,
  labels,
  talentAvailable,
  type Currency,
} from '../systems/EconomyManager'
import { nextLevelReward, playerLevel, playerProgress } from '../systems/PlayerManager'
import { welcomeDays, welcomeStatus } from '../systems/SeasonManager'
import { modes, type Profile } from '../systems/SaveManager'
import type { Mode } from '../engine/core'
import { mascot, petArt, plain } from '../art/mascot'
import { foodArt } from '../art/food'
import { icon } from '../art/icons'
import { btn, dialog, emblem, meter } from './views'

export const tabs = (values: readonly string[], index: number, action = 'tab') =>
  `<div class="tabs">${values.map((v, i) => btn(action + ':' + i, v, 'btn ' + (index === i ? 'active' : ''))).join('')}</div>`
export const price = ([currency, n]: [Currency, number]) =>
  icon(currency === 'gems' ? 'gem' : 'coin') + n
export const funds = (p: Profile) =>
  `<div class="funds">${price(['coins', p.coins])}　${price(['gems', p.gems])}</div>`
function rewardLabel(r: Reward) {
  if (r.kind === 'coins' || r.kind === 'gems') return price([r.kind, r.amount])
  if (r.kind === 'pet') return pets[r.amount][0]
  if (r.kind === 'skin') return characters[r.amount][0]
  return decor[r.kind][r.amount]
}
export function profile(p: Profile) {
  const level = playerLevel(p)
  const xp = playerProgress(p)
  const upcoming = nextLevelReward(level)
  return dialog(
    '冒险家档案',
    `<div class="center"><div class="portrait">${mascot(p.outfit, true)}</div><h3>Lv.${level} · ${p.name}</h3>
 ${meter(xp.now, xp.goal)}
 <div class="stats"><span>完成对局<b>${p.stats.games || 0}</b></span><span>最高分<b>${p.stats.score || 0}</b></span><span>最长生存<b>${p.stats.maxTime || 0} 秒</b></span></div>
 <div class="row"><input id="playerName" aria-label="昵称" value="${p.name}" maxlength="10">${btn('rename', '修改昵称')}</div>
 <p class="hint">${
   upcoming
     ? '下一阶段奖励（Lv.' + upcoming.level + '）：' + upcoming.label
     : '已集齐 Lv.5~Lv.30 全部冒险家等级奖励！'
 }</p>
 <p class="hint">Lv.2 开启生存与天赋，Lv.3 开启竞技并得西瓜蛇，Lv.4 得抱抱熊，Lv.5~Lv.30 每级均有成长礼（含薄荷蛇、云团羊、蜜桃蛇、啾啾鸟、魔法蛇与火焰蛇）。</p>
 ${btn('tutorial', '操作指南')}</div>`,
    'compact',
  )
}
export const modeList = Object.keys(modes) as Mode[]
export const required = (mode: Mode) => (mode === 'arena' ? 3 : mode === 'survival' ? 2 : 1)
export function modePicker(p: Profile) {
  const rule = dailyRules[ruleFor(utcDay())]
  const desc = [
    '探索 6 个世界，完成目标并挑战首领',
    '跨世界生态轮换与阶段首领波次，挑战最高分',
    '避开危险区与冲锋怪，坚持 180 秒',
    '与 5 条 AI 蛇比拼长度，限时 180 秒',
    rule[0] + ' · ' + rule[1],
  ]
  return dialog(
    '选择模式',
    `<div class="list">${modeList.map((k, i) => btn('mode:' + k, `${icon(['map', 'endless', 'shield', 'arena', 'daily'][i])}<div><h3>${modes[k]}</h3><p>${desc[i]}</p></div>${playerLevel(p) < required(k) ? 'Lv.' + required(k) : icon(p.mode === k ? 'check' : 'chev')}`, 'card entry ' + (p.mode === k ? 'selected' : ''), playerLevel(p) < required(k))).join('')}</div><p class="hint">宠物和天赋加成仅在冒险、生存中生效。每日挑战以 UTC 日期为准。</p>`,
    'modes',
  )
}
export function stages(p: Profile, world: number) {
  const packId = (Math.max(0, Math.min(5, world)) + 1) as PackId
  const entries = listPackLevels(packId)
  const cards = entries
    .map(({ level, stage, day, slot, data }) => {
      const locked = !!stage && !p.stars[stage - 1]
      const rt = runtimeLevel(stage)
      const tag = `${data.terrain.kind}${data.kind === 'boss' ? ' · 首领' : ''} · ${data.ecology.kind}`
      return btn(
        'stage:' + stage,
        `<b>${locked ? icon('lock') : `D${day}·${slot}`}</b><div><h3>#${level} ${data.name}</h3><p>${rt.objectives.map((o) => o.description).join(' → ')} (${tag})</p></div><div class="stars">${[1, 2, 3].map((n) => `<span class="${p.stars[stage] >= n ? '' : 'empty'}">${icon('star')}</span>`).join('')}</div>`,
        'card entry ' + (p.stage === stage ? 'selected' : ''),
        locked,
      )
    })
    .join('')
  return dialog(
    '冒险地图 · 全年 365 天 730 关',
    `<div class="world" style="--world:${worlds[world][3]}">${btn('world:' + ((world + 5) % 6), icon('back'), 'round')}<div><h3>第 ${packId} 章 · ${worlds[world][0]}（${entries[0].level}–${entries[entries.length - 1].level} 关）</h3><p>${worlds[world][2]}</p></div>${btn('world:' + ((world + 1) % 6), icon('chev'), 'round')}</div>
 <div class="list">${cards}</div><p class="hint">每天 2 关共 730 关 · 8 分钟内过关得一星，剩余至少两心加一星，5 分钟内无伤再加一星。</p>`,
    '',
    'modes',
  )
}
export function acquire(p: Profile, type: string, i: number) {
  const selected = type === 'pet' ? p.pet === i : p.outfit[type as keyof Profile['outfit']] === i
  return selected
    ? btn('', '使用中', 'btn', true)
    : owns(p, type, i)
      ? btn('equip:' + type + ':' + i, '使用', 'btn main')
      : source(type, i)
        ? btn('', source(type, i), 'btn', true)
        : btn('buy:' + type + ':' + i, price(cost(type, i)), 'btn main')
}
export function collection(p: Profile, type: 'skin' | 'pet') {
  const pet = type === 'pet',
    data = pet ? pets : characters
  return dialog(
    pet ? '宠物乐园' : '蛇蛇衣橱',
    `<div class="row">${funds(p)}${pet ? '' : btn('dress', '搭配装饰', 'btn main')}</div>
 ${pet ? '<p class="hint">升级提高辅助效果，每次增强基础效果的 25%。仅在冒险与生存中生效。</p>' : ''}
 <div class="grid">${data
   .map((d, i) => {
     const active = (pet ? p.pet : p.outfit.skin) === i,
       n = p.petLevels[i]
     const r = pet ? pets[i][3] : characters[i][5]
     return `<div class="card collectible rarity${r} ${active ? 'selected' : ''}"><small>${rarity[r]}${pet && n ? ' · Lv.' + n : ''}</small>
 <div class="portrait">${pet ? petArt(i) : mascot({ ...plain, skin: i }, true)}</div><h3>${d[0]}</h3>
 ${pet ? `<p>${pets[i][2]}</p>` : ''}
 <div class="row">${acquire(p, type, i)}
 ${pet && n && n < 5 ? btn('raise:' + i, '升级 ' + price(['coins', n * 200])) : ''}</div></div>`
   })
   .join('')}</div>`,
    'wide',
  )
}
export function dresser(p: Profile) {
  return dialog(
    '装饰搭配',
    `<div class="fitting"><div><div class="preview">${mascot(p.outfit)}</div>${funds(p)}</div><div class="list">${slots.map((k, i) => `<div><h3>${labels[i]}</h3><div class="row">${decor[k].map((label, j) => btn('wear:' + k + ':' + j, (k === 'color' && j ? '<i class="swatch" style="background:' + tints[j] + '"></i>' : '') + label + (owns(p, k, j) ? '' : source(k, j) || price(cost(k, j))), 'btn ' + (p.outfit[k] === j ? 'main' : ''), !!source(k, j) && !owns(p, k, j))).join('')}</div></div>`).join('')}</div></div>`,
    'wide',
    'characters',
  )
}
export function talentTree(p: Profile, tab: number) {
  return dialog(
    '成长天赋',
    `${funds(p)}${tabs(['攻击', '生存', '收集'], tab)}<p class="hint">Lv.2 开启。每条路线依次点亮，仅在冒险和生存中生效。</p><div class="list">${talents
      .slice(tab * 10, tab * 10 + 10)
      .map(([name, desc], j) => {
        const i = tab * 10 + j
        return `<div class="card entry"><b>${j + 1}</b><div><h3>${name}</h3><p>${desc}</p></div>${btn('invest:' + i, p.talents[i] ? '已点亮' : price(['coins', 120 + 60 * j]), 'btn main', !talentAvailable(p, i))}</div>`
      })
      .join('')}</div>`,
    '',
  )
}
export function book(p: Profile, tab: number) {
  const items = collections[tab][1],
    n = collectionCount(p, tab)
  const tiers = collectionMilestones(p, tab)
  const tierButtons = tiers
    .map((m) => {
      const action = m.percent === 100 ? 'complete:' + tab : 'event:' + (100 + tab * 4 + m.index)
      const reward =
        m.coins && m.gems
          ? price(['coins', m.coins]) + ' ' + price(['gems', m.gems])
          : price(['gems', m.gems])
      const label = m.claimed ? m.percent + '% 已领' : m.percent + '% ' + reward
      return btn(action, label, 'btn ' + (m.canClaim ? 'main' : ''), !m.canClaim)
    })
    .join('')
  return dialog(
    '冒险图鉴',
    `${tabs(
      collections.map((t) => t[0]),
      tab,
    )}
 <div class="row"><b>收集进度　${n} / ${items.length}（${Math.floor((n * 100) / items.length)}%）</b></div>
 <div class="row">${tierButtons}</div>
 <div class="grid">${items
   .map((name, i) => {
     const seen = discovered(p, tab, i)
     const symbol =
       tab === 0
         ? mascot({ ...plain, skin: i }, true)
         : tab === 1
           ? petArt(i)
           : tab === 2
             ? foodArt(i)
             : tab === 3
               ? emblem(skills[i])
               : icon(tab === 4 ? 'map' : 'crown')
     const details =
       tab === 0
         ? rarity[characters[i][5]]
         : tab === 1
           ? pets[i][2]
           : tab === 2
             ? foods[i][5]
             : tab === 3
               ? skills[i][4]
               : tab === 4
                 ? worlds[i][2]
                 : worlds[i][0] + ' · 第 4 关'
     const link = tab === 3 ? synergies.find(([a, b]) => [a, b].includes(skills[i][0])) : null
     return `<div class="card collectible"><div class="portrait ${seen ? '' : 'unknown'}">${symbol}</div><h3>${name}</h3><small>${seen ? '已收集' : '未发现'}</small><p>${details}</p>${link ? `<p>羁绊 · ${link[2]}</p>` : ''}</div>`
   })
   .join('')}</div>`,
    'wide',
  )
}
export function tasks(p: Profile, t: number) {
  const set = goalSets[t]
  const order = set
    .map((_, i) => i)
    .sort((a, b) => {
      const x = getProgress(p, t, a),
        y = getProgress(p, t, b)
      return Number(y.can) - Number(x.can) || Number(x.done) - Number(y.done)
    })
  const welcomeList = welcomeStatus(p)
  const welcomeDone = welcomeList.every((d) => d.claimed)
  const welcomeBlock =
    t === 0 && !welcomeDone
      ? `<p class="hint">七日迎新签到（已累计登录 ${welcomeDays(p)} / 7 天，重复外观或宠物将自动转为钻石）</p><div class="list">${welcomeList
          .map(
            (d) =>
              `<div class="card entry task"><div><h3>第 ${d.day} 天 · ${d.title}</h3><p>${d.unlocked ? '已达签到天数' : '累计登录第 ' + d.day + ' 天解锁'}</p></div><div><div class="funds">${rewardLabel(d.reward)}</div></div>${btn('event:' + (200 + d.index), d.claimed ? '已领取' : d.canClaim ? '领取' : '待解锁', 'btn main', !d.canClaim)}</div>`,
          )
          .join('')}</div>`
      : ''
  return dialog(
    '任务与成就',
    `${tabs(['每日任务', '每周任务', '成就'], t)}<p class="hint">${
      t === 0
        ? '每天 UTC 0 点更新'
        : t === 1
          ? '每周一 UTC 0 点更新'
          : '已达成 ' +
            set.filter((_, i) => {
              const v = getProgress(p, t, i)
              return v.value >= v.goal.target
            }).length +
            ' / ' +
            set.length
    }</p>
 <div class="list">${order
   .map((i) => {
     const { goal, value, can, done } = getProgress(p, t, i)
     return `<div class="card entry task"><div><h3>${goal.title}</h3><p>${goal.desc} × ${goal.target}</p>${meter(value, goal.target)}</div><div><div class="funds">${price(['coins', goal.coins])} ${price(['gems', goal.gems])}</div>${goal.pass ? '<small>赛季经验 +' + goal.pass + '</small>' : ''}</div>${btn('claim:' + i, done ? '已领取' : can ? '领取' : '进行中', 'btn main', !can)}</div>`
   })
   .join('')}</div>${welcomeBlock}`,
    'quests',
  )
}
