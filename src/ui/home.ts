import { rewards, hasPassReward } from '../systems/SeasonManager'
import { availableReward } from '../systems/QuestManager'
import { runtimeLevel } from '../data/chapters'
import { scene } from '../art/scene'
import { title } from '../art/title'
import { icon } from '../art/icons'
import { mascot, petArt } from '../art/mascot'
import { modes, type Profile } from '../systems/SaveManager'
import { playerLevel, playerProgress } from '../systems/PlayerManager'
let bg = ''
const format = (v: number) => (v >= 100000 ? Math.floor(v / 10000) + '万' : v.toLocaleString('en-US'))
const nav = (id: string, name: string, image = id, dot = false) =>
  `<button data-action="${id}" class="navitem">${icon(image)}<span>${name}</span>${dot ? '<i class="dot"></i>' : ''}</button>`
export function home(p: Profile) {
  const level = playerLevel(p),
    progress = playerProgress(p)
  return `<section class="home">${(bg ||= scene())}
 <header class="topbar">
 <button class="profile" data-action="profile" aria-label="玩家资料"><div class="avatar">${mascot(p.outfit, true)}<b>Lv.${level}</b></div>
 <div><strong>${p.name}</strong><div class="xp"><div style="width:${Math.max(3, (100 * progress.now) / progress.goal)}%"></div></div></div></button>
 <div class="wallet">${(['coin', 'gem'] as const).map((k) => `<button data-action="shop" class="currency">${icon(k)}${format(k === 'coin' ? p.coins : p.gems)}<i>${icon('add')}</i></button>`).join('')}</div>
 <button data-action="settings" aria-label="设置" class="round settings">${icon('gear')}</button>
 </header>
 <div class="homeMain">
 ${title()}
 <aside class="shortcuts">${nav('season', '赛季通行证', 'pass', hasPassReward(p))}${nav(
   'events',
   '活动',
   'gift',
   rewards(p).some((e) => !p.claimed.includes(e.key) && e.value >= e.target),
 )}${nav('rank', '排行榜', 'trophy')}</aside>
 <div class="heroes"><button class="hero" data-action="pat" aria-label="轻触小蛇">${mascot(p.outfit)}</button><button class="friend" data-action="pets" aria-label="伙伴">${petArt(p.pet)}</button></div>
 <div class="actions"><button data-action="modes" class="mode">${icon('map')}<b>${modes[p.mode]}${p.mode === 'adventure' ? ' · ' + runtimeLevel(p.stage).code : ''}</b>${icon('swap')}</button>
 <button class="start" data-action="start">${icon('play')}<span>开始游戏</span></button></div>
 </div>
 <nav class="dock">${nav('characters', '角色', 'snake')}${nav('pets', '宠物', 'pet')}${nav('talents', '天赋', 'tree')}${nav('book', '图鉴')}${nav('tasks', '任务', 'quest', availableReward(p))}${nav('shop', '商店')}</nav>
 </section>`
}
