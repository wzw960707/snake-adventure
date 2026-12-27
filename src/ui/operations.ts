import { MIN_GAME_SECONDS } from '../systems/PlayerManager'
import { free, premium, type Reward } from '../data/events'
import { characters, pets } from '../data/characters'
import { modes, type Profile } from '../systems/SaveManager'
import { decor, labels, slots, cost, type Slot } from '../systems/EconomyManager'
import { rewards, nextSeason } from '../systems/SeasonManager'
import { LocalLeaderboard } from '../systems/Leaderboard'
import { mascot, petArt, plain } from '../art/mascot'
import { icon } from '../art/icons'
import { btn, dialog, meter, clock } from './views'
import { tabs, funds, price, acquire, modeList } from './hub'
function prize(r: Reward) {
  if (r.kind === 'coins' || r.kind === 'gems') return price([r.kind, r.amount])
  if (r.kind === 'pet') return petArt(r.amount) + pets[r.amount][0]
  if (r.kind === 'skin') return mascot({ ...plain, skin: r.amount }, true) + characters[r.amount][0]
  return icon(r.kind === 'face' ? 'heart' : 'star') + decor[r.kind][r.amount]
}
export function passView(p: Profile) {
  const tier = Math.min(free.length, Math.floor(p.seasonXp / 100))
  const cell = (r: Reward, i: number, paid: boolean) => {
    const claimed = p.claimed.includes('pass' + (paid ? 'p' : 'f') + i)
    return btn(
      'pass:' + i + ':' + Number(paid),
      claimed ? icon('check') + '已领取' : prize(r),
      'btn reward ' + (paid ? 'main' : ''),
      claimed || tier <= i || (paid && !p.premium),
    )
  }
  return dialog(
    '赛季通行证',
    `<div class="world season">${icon('pass')}<div><h3>S${p.season} · 星光旅程</h3><p>剩余 ${nextSeason(p.day)} 天 · Lv.${tier}</p></div>${p.premium ? '高级已开启' : btn('premium', price(['gems', 90]) + ' 开启', 'btn main')}</div>
 ${meter(p.seasonXp, free.length * 100)}
 <p class="hint">完成每日与每周任务，每 100 赛季经验解锁一级。重复的外观和宠物将转换为钻石。</p>
 <div class="list"><div class="tiers"><b>等级</b><b>免费路线</b><b>高级路线</b></div>
 ${free.map((r, i) => `<div class="tiers"><b>${i + 1}</b>${cell(r, i, false)}${cell(premium[i], i, true)}</div>`).join('')}</div>`,
    'seasonPanel',
  )
}
export function eventsView(p: Profile) {
  return dialog(
    '活动中心',
    `<div class="list">${rewards(p)
      .map((e, i) => {
        const done = p.claimed.includes(e.key)
        return `<div class="card entry event">${icon(['gift', 'star', 'pass'][i])}<div><h3>${e.title}</h3><p>${e.desc}</p>${e.target > 1 ? meter(e.value, e.target) : ''}</div>
 ${btn('event:' + i, done ? '已领取' : prize(e.reward), 'btn main reward', done || e.value < e.target)}</div>`
      })
      .join('')}</div><p class="hint">每日与每月活动在 UTC 0 点更新。重复宠物可得 25 钻石。</p>
 <div class="row">${btn('mode:daily', '前往每日挑战', 'btn main')}</div>`,
  )
}
export function leaderboardView(p: Profile, tab: number) {
  const list = new LocalLeaderboard(p).top(modeList[tab])
  return dialog(
    '本地排行榜',
    `${tabs(
      modeList.map((k) => modes[k]),
      tab,
    )}<p class="hint">${tab === 4 ? '今日同种子挑战' : '本设备最高分'} · 前 20 名</p>
 ${list.length ? `<div class="list">${list.map((r, i) => `<div class="card entry"><b>${i + 1}</b><div><h3>${r.score.toLocaleString()} 分</h3><p>长度 ${r.length}　${clock(r.time)}</p></div><small>${new Date(r.date).toLocaleDateString('zh-CN')}</small></div>`).join('')}</div>` : `<div class="center emptyList">${icon('trophy')}<h3>等待你的第一条纪录</h3>${btn('modes', '选择模式', 'btn main')}</div>`}`,
  )
}
export function shop(p: Profile, t: number) {
  const bundles = [
    ['color', 1],
    ['hat', 1],
    ['tail', 2],
    ['color', 3],
    ['trail', 2],
    ['hat', 2],
    ['color', 2],
    ['tail', 1],
    ['trail', 1],
    ['hat', 3],
    ['color', 4],
  ] as const
  const picks = [0, 1, 2].map((i) => 1 + ((p.day + i * 3) % 19)).filter((i) => i !== 2)
  return dialog(
    '森林商店',
    `${funds(p)}${tabs(['今日推荐', '装饰', '获取货币'], t)}
 ${
   t === 0
     ? `<div class="card entry">${icon('star')}<div><h3>冒险笔记</h3><p>下一局有效冒险结算时玩家经验 +25%，每天限购一次</p></div>${btn('boostBuy', p.boosts ? '待使用' : price(['coins', 80]), 'btn main', !!p.boosts || p.claimed.includes('dayBoost'))}</div>
 <div class="grid">${picks.map((i) => `<div class="card collectible"><div class="portrait">${mascot({ ...plain, skin: i }, true)}</div><h3>${characters[i][0]}</h3>${acquire(p, 'skin', i)}</div>`).join('')}</div>
 <div class="row links">${btn('characters', '所有角色')}${btn('pets', '宠物乐园')}</div>`
     : t === 1
       ? `<div class="grid">${bundles.map(([k, i]) => `<div class="card collectible"><div class="preview mini">${mascot({ ...p.outfit, [k]: i })}</div><h3>${labels[slots.indexOf(k)]} · ${decor[k][i]}</h3>${acquire(p, k, i)}</div>`).join('')}</div>`
       : `<div class="center emptyList">${icon('gift')}<h3>冒险收获金币，完成成就赢取钻石</h3><div class="row">${btn('tasks', '任务与成就', 'btn main')}${btn('events', '领取活动奖励')}</div></div>`
 }`,
    'wide',
  )
}
export function confirmation(type: string, i: number, p: Profile) {
  const fee: ReturnType<typeof cost> =
    type === 'premium' ? ['gems', 90] : type === 'note' ? ['coins', 80] : cost(type, i)
  const shortfall = fee[1] - p[fee[0]]
  const expiry = new Date((p.day + nextSeason(p.day)) * 86400000).toISOString().slice(0, 10)

  const label =
    type === 'skin'
      ? characters[i][0]
      : type === 'pet'
        ? pets[i][0]
        : type === 'premium'
          ? '开启本期高级通行证'
          : type === 'note'
            ? '冒险笔记'
            : decor[type as Slot][i]
  return dialog(
    '确认兑换',
    `<div class="center"><h3>${label}</h3>
 <p class="hint">${type === 'premium' ? '仅限本期，' + expiry + ' 00:00 UTC 到期。到期前请领取奖励' : type === 'note' ? '下次冒险有效结算时自动使用，未满 ' + MIN_GAME_SECONDS + ' 秒主动退出不消耗' : '兑换成功后将自动装备'}</p>
 <div class="funds">持有 ${price([fee[0], p[fee[0]]])}　${shortfall > 0 ? '还差 ' + price([fee[0], shortfall]) : '兑换后剩余 ' + price([fee[0], -shortfall])}</div>
 <div class="row">${btn('cancel', '取消')}${btn('accept', '确认 ' + price(fee), 'btn main', shortfall > 0)}</div></div>`,
    'compact',
    'cancel',
  )
}
