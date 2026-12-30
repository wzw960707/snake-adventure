import type { GameEngine } from '../engine/GameEngine'
import { groups, MAX_SKILL_RANK, skills, type Skill } from '../data/skills'
import type { Profile } from '../systems/SaveManager'
import { modes } from '../systems/SaveManager'
import { icon } from '../art/icons'
import { mascot } from '../art/mascot'
import { MIN_GAME_SECONDS, type settle } from '../systems/PlayerManager'
export const btn = (id: string, label: string, style = 'btn', disabled = false) =>
  `<button data-action="${id}" class="${style}" ${disabled ? 'disabled' : ''}>${label}</button>`
export const clock = (s: number) =>
  Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
export const meter = (value: number, max: number) =>
  `<div class="meter"><i style="width:${Math.min(100, (100 * value) / max)}%"></i><span>${Math.floor(value)} / ${max}</span></div>`
export function dialog(title: string, body: string, cls = '', close = 'close', headerActions = '') {
  return `<section class="panel ${cls}" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2>${headerActions}<button aria-label="关闭" data-action="${close}" class="round close">${icon('close')}</button></header><div class="inside">${body}</div></section>`
}
export const emblem = (skill: Skill) => `<span class="emblem type${skill[2]}">${icon(skill[3])}</span>`
export function build(g: GameEngine) {
  const m = g.skills
  return skills
    .filter((k) => m.rank(k[0]))
    .map(
      (k) =>
        `<span class="learned" title="${k[1]} Lv.${m.rank(k[0])}">${emblem(k)}<small>${m.rank(k[0])}</small></span>`,
    )
    .join('')
}
export function battle() {
  return `<div class="battle"><div class="hud">
 <div class="battleStats"><div class="points">${icon('star')}<b id="score"></b></div>
 <div class="size">${icon('snake')}<b id="length"></b></div>
 <span id="hp"></span><time id="time"></time>
 <button class="round" data-action="pause" aria-label="暂停">${icon('pause')}</button></div>
 <div class="battleMission"><div class="mission" id="goal"></div><div id="progress"></div></div>
 </div>
 <div class="playfield"><canvas id="board" aria-label="对局地图，使用方向键或拖动转向"></canvas>
 <div class="banner" role="status" aria-atomic="true"><span id="notice"></span><div id="instruction"></div></div></div>
 <footer class="controls"><div class="help"><div id="skills"></div></div>
 <button class="boost" data-action="boost">${icon('bolt')}冲刺<i></i></button></footer>
 <div id="stick"><i></i></div></div>`
}
export function choiceCards(g: GameEngine) {
  const m = g.skills
  return m.offers
    .map((skill, i) => {
      const [k, name, group, , desc] = skill
      const rank = m.rank(k)
      const level = rank
        ? `Lv.${rank} → Lv.${rank + 1}${rank + 1 === MAX_SKILL_RANK ? ' 满级' : ''}`
        : '新获得 · Lv.1'
      const link = m.pendingSynergy(k)
      const synergy = link
        ? `<span class="synergy"><strong>可触发羁绊：${link[2]}</strong>${link[3]}</span>`
        : ''
      return btn(
        'pick:' + i,
        `${emblem(skill)}<h3>${name}</h3>
        <span class="choiceMeta"><span class="skillGroup type${group}">${groups[group]}</span>${level}</span>
        <p>${desc}</p>${synergy}<kbd>${i + 1}</kbd>`,
        'card choice' + (link ? ' linked' : ''),
      )
    })
    .join('')
}
export function choices(g: GameEngine) {
  const m = g.skills
  const canReroll = g.canReroll()
  const reroll = btn(
    'reroll',
    `${icon('swap')}<span>${!canReroll && m.rerolls ? '暂无可换' : '换一批'}<small aria-live="polite">免费剩余 <b>${m.rerolls}</b> 次</small></span><kbd>R</kbd>`,
    'btn reroll',
    !canReroll,
  )
  return dialog(
    '升级啦！ Lv.' + m.level,
    `<p class="hint">选择一项能力，本局生效</p><div class="choices">${choiceCards(g)}</div>`,
    'wide upgrade',
    'skip',
    reroll,
  )
}
export function paused(g: GameEngine) {
  return dialog(
    '暂停中',
    `<div class="center"><div class="hint">${modes[g.options.mode]} · ${g.goal}</div><h3>${clock(g.time)}　${g.score} 分</h3>
 <div class="wrap">${build(g)}</div>
 ${g.time < MIN_GAME_SECONDS ? '<p class="hint">未满 ' + MIN_GAME_SECONDS + ' 秒主动结束，不发奖励、不计任务</p>' : ''}
 <div class="row">${btn('resume', '继续游戏', 'btn main')}${btn('settings', '设置')}${btn('quit', '结束本局', 'btn muted')}</div>
 ${skills
   .filter((k) => g.skills.rank(k[0]))
   .map(
     (k) =>
       `<p class="detail"><b>${k[1]}${k[0] === 'revive' && g.revived ? '（已使用）' : ''}</b>　${k[4]}</p>`,
   )
   .join('')}
 ${g.skills.combos.map((k) => `<p class="detail">${k[2]} · ${k[3]}</p>`).join('')}</div>`,
    '',
    'resume',
  )
}
export function result(g: GameEngine, p: Profile, r: ReturnType<typeof settle>) {
  return dialog(
    g.won ? '挑战成功！' : '本局结算',
    `<div class="center">${g.won ? '<div class="confetti">' + Array.from({ length: 22 }, (_, i) => `<i style="--x:${i * 4.8}%;--d:${(i % 8) * 0.09}s;--c:hsl(${i * 85},80%,62%)"></i>`).join('') + '</div>' : ''}<div class="summary"><div class="resultPet ${g.won ? 'won' : 'lost'}" style="--tilt:${(p.outfit.skin % 2 ? -1 : 1) * (5 + (p.outfit.skin % 9))}deg;--jump:-${12 + (p.outfit.skin % 7)}%;--speed:${1 + p.outfit.skin * 0.017}s">${mascot(p.outfit)}</div><div><p>${modes[g.options.mode]} · ${g.reason}</p>${g.arena ? '<p>最终长度 ' + g.snake.length + '</p>' : ''}<h1>${g.score.toLocaleString()} <small>分</small></h1></div></div>
 <div class="stars">${icon('star').repeat(g.levels.stars(g))}</div><div class="stats"><span>最高长度<b>${g.highLength}</b></span><span>食物<b>${g.count}</b></span><span>最高连击<b>${g.bestCombo}</b></span><span>生存时间<b>${clock(g.time)}</b></span></div>
 <div class="loot"><span>${icon('coin')} +${r.coins}</span><span>${icon('star')} 经验 +${r.xp}</span></div>
 ${r.news.map((v) => '<p class="unlock">' + v + '</p>').join('')}
 <div class="wrap">${build(g)}</div>
 <div class="row">${g.won && g.options.mode === 'adventure' && g.options.stage < p.stars.length - 1 ? btn('next', '下一关', 'btn main') : ''}${btn('home', '返回主页')}${btn('retry', '再来一局', 'btn main')}${btn('share', icon('share') + '分享')}</div>
 ${g.skills.combos.map((k) => `<p>${k[2]} · ${k[3]}</p>`).join('')}</div>`,
    'results',
    'home',
  )
}
export function settings(p: Profile) {
  const s = p.settings
  return dialog(
    '游戏设置',
    `<div class="settingsList">${(['music', 'sfx'] as const).map((k) => `<label>${k === 'music' ? '背景音乐' : '游戏音效'}<input type="range" min="0" max="100" value="${100 * s[k]}" data-setting="${k}"></label>`).join('')}
 ${(['mute', 'low', 'guide'] as const).map((k, i) => `<label>${['静音', '省电画质', '操作提示'][i]}<input type="checkbox" data-setting="${k}" ${s[k] ? 'checked' : ''}></label>`).join('')}</div>
 <p class="hint">方向键或 WASD 转向，按住空格冲刺。鼠标按住指向目标，手机拖动方向。按 Esc 或 P 暂停。</p>`,
    'compact',
  )
}
