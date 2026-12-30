import { confirmation, eventsView, leaderboardView, passView, shop } from './operations'
import { rollover, unlockPass, claimEvent, claimPass } from '../systems/SeasonManager'
import { spend } from '../systems/EconomyManager'
import { AudioManager } from '../systems/AudioManager'
import { packForStage } from '../data/chapters'
import { utcDay } from '../data/worlds'
import { collectionCount, collections } from '../systems/AchievementManager'
import { claim, rewardTab } from '../systems/QuestManager'
import { owns, equip, purchase, upgradePet, invest } from '../systems/EconomyManager'
import { playerLevel } from '../systems/PlayerManager'
import {
  modePicker,
  stages,
  collection,
  talentTree,
  dresser,
  book,
  tasks,
  profile,
  required,
} from './hub'
import type { Mode } from '../engine/core'
import { home } from './home'
import {
  battle,
  choiceCards,
  choices,
  result,
  paused,
  settings,
  build,
  clock,
  dialog,
  meter,
} from './views'
import { icon, pigments } from '../art/icons'
import { SaveManager, modes } from '../systems/SaveManager'
import { settle } from '../systems/PlayerManager'
import { GameEngine } from '../engine/GameEngine'
import { FixedClock } from '../engine/core'
import { Renderer } from './Renderer'

const el = (s: string) => document.querySelector<HTMLElement>(s)!
const arrows: Record<string, number> = {
  ArrowRight: 0,
  KeyD: 0,
  ArrowDown: Math.PI / 2,
  KeyS: Math.PI / 2,
  ArrowLeft: Math.PI,
  KeyA: Math.PI,
  ArrowUp: -Math.PI / 2,
  KeyW: -Math.PI / 2,
}
export class UIManager {
  private app = el('#app')
  private layer = el('#overlay')
  private save = new SaveManager()
  private p = this.save.load()
  private unsaved = false
  private audio = new AudioManager(this.p.settings)
  private tab = 0
  private game?: GameEngine
  private render?: Renderer
  private clock = new FixedClock()
  private last = 0
  private frame = 0
  private toastId = 0
  private panel = ''
  private input?: { x: number; y: number; id: number; mouse: boolean; moved: boolean }
  private boostPointer?: number
  private heldKeys = new Set<string>()
  private pickReadyAt = 0
  private ac = new AbortController()
  private lastHUD = ''
  private lastPaint = -Infinity
  private lastSkills = ''
  private lastHealth = -1
  private lastXp = -1
  private guided = false
  private observer = new ResizeObserver(() => {
    this.render?.resize()
    this.render?.draw()
  })
  private reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  constructor() {
    const sig = this.ac.signal
    document.body.insertAdjacentHTML('afterbegin', pigments())
    document.addEventListener(
      'click',
      (e) => {
        this.audio.unlock()
        if ((e.target as Element).closest('button')) this.audio.cue('click')
        const button = (e.target as Element).closest<HTMLButtonElement>('button[data-action]')
        if (button) this.action(button.dataset.action!)
        else if (e.target === this.layer) this.close()
      },
      { signal: sig },
    )
    document.addEventListener('keydown', this.key, { signal: sig })
    document.addEventListener(
      'keyup',
      (e) => {
        this.heldKeys.delete(e.code)
        if (e.code === 'Space' && this.game) this.game.snake.sprint = false
      },
      { signal: sig },
    )
    document.addEventListener('pointerdown', this.down, { signal: sig })
    document.addEventListener('pointermove', this.move, { signal: sig })
    document.addEventListener('pointerup', this.up, { signal: sig })
    document.addEventListener('pointercancel', this.up, { signal: sig })
    document.addEventListener(
      'contextmenu',
      (e) => {
        if (this.game) e.preventDefault()
      },
      { signal: sig },
    )
    window.addEventListener('blur', () => this.pause(), { signal: sig })
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.pause()
        this.audio.visibility()
      },
      { signal: sig },
    )
    window.addEventListener('pagehide', () => this.pause(), { signal: sig })
    document.addEventListener(
      'input',
      (e) => {
        const target = e.target as HTMLInputElement,
          k = target.dataset.setting as keyof typeof this.p.settings
        if (!k) return
        this.syncProfile()
        if (k === 'music' || k === 'sfx') this.p.settings[k] = +target.value / 100
        else this.p.settings[k] = target.checked
        this.quality()
        this.audio.sync()
        this.persist()
      },
      { signal: sig },
    )
    rollover(this.p)
    this.quality()
    this.lobby()
    if (this.save.warning) this.tip(this.save.warning)
  }
  destroy() {
    cancelAnimationFrame(this.frame)
    clearTimeout(this.toastId)
    this.observer.disconnect()
    this.resetInput()
    this.ac.abort()
    this.audio.dispose()
  }
  private quality() {
    document.body.classList.toggle('low', this.p.settings.low || this.reduced)
    this.render?.resize()
    this.render?.draw()
  }
  private persist() {
    this.unsaved = !this.save.save(this.p)
    this.saveNotice()
    if (this.unsaved && !this.panel) this.tip(this.save.warning)
    return !this.unsaved
  }
  private syncProfile() {
    const latest = this.save.refresh()
    if (!latest) return
    // Keep the audio/renderer preferences live. The active run keeps the
    // equipment and talent values it started with.
    latest.settings = Object.assign(this.p.settings, latest.settings)
    this.p = latest
    this.unsaved = false
    this.audio.sync()
    this.quality()
    if (this.save.warning) this.tip(this.save.warning)
  }
  private saveNotice() {
    this.layer.querySelector('.saveNotice')?.remove()
    if (!this.unsaved) return
    const warning = document.createElement('p')
    warning.className = 'saveNotice'
    warning.setAttribute('role', 'alert')
    warning.textContent = this.save.warning
    this.layer.querySelector('header')?.after(warning)
    if (this.panel) el('#tip').classList.remove('show')
  }
  private tip(s: string) {
    const t = el('#tip')
    t.textContent = s
    t.classList.add('show')
    clearTimeout(this.toastId)
    this.toastId = window.setTimeout(() => t.classList.remove('show'), 3500)
  }
  private modal(id = '', html = '') {
    if (id !== this.panel && !this.unsaved) el('#tip').classList.remove('show')
    this.panel = id
    this.layer.innerHTML = html
    this.app.inert = !!id
    this.saveNotice()
    if (id) this.layer.querySelector<HTMLElement>('section')?.setAttribute('tabindex', '-1')
    this.layer.querySelector<HTMLElement>('section')?.focus()
  }
  private close() {
    const action = this.layer.querySelector<HTMLButtonElement>('.close')?.dataset.action
    if (action && action !== 'close') this.action(action)
    else if (this.game?.status === 'paused') this.modal('pause', paused(this.game))
    else if (!this.game) this.lobby()
    else this.modal()
  }
  private lobby() {
    cancelAnimationFrame(this.frame)
    this.observer.disconnect()
    this.resetInput()
    this.modal()
    this.game = undefined
    this.render = undefined
    this.audio.scene('lobby')
    this.app.innerHTML = home(this.p)
  }
  private play() {
    this.observer.disconnect()
    this.modal()
    this.app.innerHTML = battle()
    this.audio.scene('play')
    const g = (this.game = new GameEngine({
      mode: this.p.mode,
      seed: this.p.mode === 'daily' ? utcDay() : Date.now() >>> 0,
      stage: this.p.stage,
      profile: this.p,
      cue: this.audio.cue,
    }))
    this.render = new Renderer(el('#board') as HTMLCanvasElement, g, this.p)
    this.observer.observe(this.render.canvas)
    this.guided = false
    this.lastHUD = ''
    this.lastSkills = ''
    this.lastHealth = -1
    this.lastXp = -1
    this.resume()
  }
  private resume() {
    if (!this.game) return
    this.game.start()
    if (this.game.status === 'choosing') {
      this.modal('pick', choices(this.game))
      return
    }
    this.audio.scene('play')
    this.modal()
    this.resetInput()
    this.lastPaint = -Infinity
    this.last = performance.now()
    this.clock.reset()
    cancelAnimationFrame(this.frame)
    this.frame = requestAnimationFrame(this.animate)
  }
  private pause() {
    const g = this.game
    if (!g || g.status !== 'playing') return
    g.pause()
    this.audio.scene('play', false)
    this.resetInput()
    cancelAnimationFrame(this.frame)
    this.modal('pause', paused(g))
  }
  private animate = (now: number) => {
    const g = this.game
    if (!g || g.status === 'paused') return
    this.clock.advance((now - this.last) / 1000, () => g.tick())
    this.last = now
    if (!this.p.settings.low || now - this.lastPaint > 31 || g.status !== 'playing') {
      this.render!.draw()
      this.hud(g)
      this.lastPaint = now
    }
    if (g.status === 'playing') this.frame = requestAnimationFrame(this.animate)
    else this.transition(g)
  }
  private transition(g: GameEngine) {
    this.resetInput()
    this.audio.scene('play', false)
    if (g.status === 'choosing') {
      this.pickReadyAt = performance.now() + 200
      this.modal('pick', choices(g))
    } else if (g.status === 'ended' && !g.settled) {
      this.syncProfile()
      rollover(this.p)
      const reward = settle(this.p, g)
      this.persist()
      this.modal('result', result(g, this.p, reward))
    }
  }
  private hud(g: GameEngine) {
    const m = g.skills
    const active = g.statusEffect
    const key = [
      this.guided,
      active,
      g.score,
      g.hp,
      g.snake.length,
      Math.floor(g.time),
      Math.ceil(g.snake.energy * 20),
      g.noticeTime > 0 ? g.notice : '',
      m.level,
      m.xp,
      g.goal,
    ].join()
    if (this.lastHUD === key) return
    this.lastHUD = key
    el('#score').textContent = g.score.toLocaleString()
    el('#length').textContent = String(g.snake.length)
    const late = g.levels.adventure && g.time >= 420
    el('#time').textContent = late ? '余 ' + clock(480 - Math.floor(g.time)) : clock(g.time)
    el('#time').classList.toggle('urgent', late)
    if (this.lastHealth !== g.hp) {
      const health = el('#hp')
      health.innerHTML = g.arena ? '<span>比长度</span>' : icon('heart').repeat(g.hp)
      if (!g.arena) {
        health.dataset.hp = String(g.hp)
        health.setAttribute('aria-label', '剩余 ' + g.hp + ' 颗心')
      }
      this.lastHealth = g.hp
    }
    el('#goal').textContent = g.goal
    const list = JSON.stringify(m.levels)
    if (this.lastXp !== m.xp || this.lastSkills !== list) {
      el('#progress').innerHTML = 'Lv.' + m.level + meter(m.xp, m.next)
      this.lastXp = m.xp
    }
    if (list !== this.lastSkills) {
      el('#skills').innerHTML = build(g)
      this.lastSkills = list
    }
    const touch = matchMedia('(pointer:coarse)').matches
    const show = this.p.settings.guide && !this.p.stats.games && g.time < 28
    const guide = !this.guided
      ? touch
        ? '拖动屏幕转向，按住冲刺加速'
        : '方向键 / WASD 或按住鼠标转向 · 空格冲刺'
      : m.level === 1
        ? '吃掉前方水果，升级选择技能'
        : g.kills === 0 && !g.arena
          ? '靠近怪物自动攻击，避开墙壁和尾巴'
          : '沿途收集食物，留意上方目标'
    el('#instruction').textContent = show && !active && g.noticeTime <= 0 ? guide : ''
    el('#notice').textContent =
      g.noticeTime > 0 ? g.notice : active || (!show && this.p.settings.guide && g.time < 6 ? guide : '')
    el('.boost i').style.width = g.snake.energy * 100 + '%'
  }
  private async share(g: GameEngine) {
    const text =
      '我在《蛇蛇大冒险》' +
      modes[g.options.mode] +
      '拿到 ' +
      g.score +
      ' 分，长度 ' +
      g.snake.length +
      '，坚持了 ' +
      clock(g.time) +
      '！'
    try {
      if (navigator.share) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        this.tip('成绩已复制')
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') this.tip(text)
    }
  }
  private hub(id: string, tab = 0, keep = false) {
    const p = this.p,
      scroll = keep ? this.layer.querySelector('.inside')?.scrollTop : 0
    this.tab = tab
    let html = ''
    switch (id) {
      case 'rank':
        html = leaderboardView(p, tab)
        break
      case 'events':
        html = eventsView(p)
        break
      case 'season':
        html = passView(p)
        break
      case 'shop':
        html = shop(p, tab)
        break
      case 'profile':
        html = profile(p)
        break
      case 'modes':
        html = modePicker(p)
        break
      case 'stages':
        html = stages(p, tab)
        break
      case 'pets':
        html = collection(p, 'pet')
        break
      case 'characters':
        html = collection(p, 'skin')
        break
      case 'dress':
        html = dresser(p)
        break
      case 'talents':
        html = talentTree(p, tab)
        break
      case 'tasks':
        html = tasks(p, tab)
        break
      case 'book':
        html = book(p, tab)
        break
      case 'tutorial':
        html = dialog(
          '冒险指南',
          '<div class="list"><h3>1　转向与冲刺</h3><p>用方向键或 WASD 转向，按住鼠标指向目标。手机在地图任意处拖动控制方向。按住空格或冲刺键消耗能量。</p><h3>2　吃食物，选技能</h3><p>收集水果升级，点选卡片或按 1、2、3。点「换一批」或按 R 刷新，每局免费 2 次。重复选择可强化到 3 级。选中金色卡片可激活羁绊。</p><h3>3　留意边界</h3><p>避开岩石、墙壁、自己的尾巴和敌人。靠近怪物自动发射种子。竞技中碰撞扣除长度，其余模式失去生命。</p><h3>4　探索新世界</h3><p>点击开始游戏上方的模式按钮切换地图。每局结束请到任务领取奖励。</p></div>',
          '',
          'profile',
        )
        break
      default:
        return
    }
    this.modal(id, html)
    if (scroll) el('.inside').scrollTop = scroll
  }
  private change(ok: boolean, message = '已保存') {
    if (!ok) {
      this.tip('资源不足或条件未满足')
      return
    }
    const saved = this.persist()
    this.hub(this.panel, this.tab, true)
    if (saved) this.tip(message)
  }
  private pending?: { id: string; tab: number; type: string; i: number; scroll: number }
  private confirm(type: string, i: number) {
    this.pending = { id: this.panel, tab: this.tab, type, i, scroll: el('.inside').scrollTop }
    this.modal('confirm', confirmation(type, i, this.p))
  }
  private redeem(accept: boolean) {
    if (!this.pending) return
    const { id, tab, type, i, scroll } = this.pending,
      p = this.p
    this.pending = undefined
    let message = ''
    if (accept) {
      let ok = false
      if (type === 'premium') ok = unlockPass(p)
      else if (type === 'note') {
        if (!p.boosts && !p.claimed.includes('dayBoost') && spend(p, ['coins', 80])) {
          p.boosts = 1
          p.claimed.push('dayBoost')
          ok = true
        }
      } else ok = purchase(p, type, i)
      if (ok) {
        if (this.persist()) {
          message = '兑换成功'
          this.audio.cue('coin')
        }
      } else message = '余额不足或已拥有'
    }
    this.hub(id, tab)
    el('.inside').scrollTop = scroll
    if (message) this.tip(message)
  }
  private action(value: string) {
    const [id, param, num] = value.split(':'),
      g = this.game
    const displayedPetLevel = id === 'raise' ? this.p.petLevels[+param] : undefined
    if (!g || g.status === 'ended') this.syncProfile()
    const p = this.p
    if (!g && rollover(p)) {
      this.persist()
      if (this.panel) {
        this.lobby()
        this.tip('新的一天开始啦，任务已更新')
        return
      }
    }
    switch (id) {
      case 'shop':
      case 'rank':
      case 'events':
      case 'season':
      case 'profile':
      case 'characters':
      case 'pets':
      case 'talents':
      case 'book':
      case 'dress':
      case 'modes':
      case 'tutorial':
        this.hub(id)
        break
      case 'tasks':
        this.hub(id, Math.max(0, rewardTab(p)))
        break
      case 'premium':
        this.confirm('premium', 0)
        break
      case 'boostBuy':
        this.confirm('note', 0)
        break
      case 'accept':
      case 'cancel':
        this.redeem(id === 'accept')
        break
      case 'pass':
        this.change(claimPass(p, +param, !!+num), '领取成功')
        break
      case 'event':
        this.change(claimEvent(p, +param), '奖励已领取')
        break
      case 'rename': {
        const name = (el('#playerName') as HTMLInputElement).value.trim()
        if (!/^[\p{L}\d_ ]{1,10}$/u.test(name)) {
          this.tip('请输入 1 至 10 个汉字、字母或数字')
          break
        }
        p.name = name
        this.change(true)
        break
      }
      case 'tab':
        this.hub(this.panel, +param)
        break
      case 'world':
        this.hub('stages', +param)
        break
      case 'mode': {
        const mode = param as Mode
        if (playerLevel(p) < required(mode)) break
        if (mode === 'adventure') this.hub('stages', packForStage(p.stage) - 1)
        else {
          p.mode = mode
          this.persist()
          this.lobby()
        }
        break
      }
      case 'stage':
        if (!+param || p.stars[+param - 1]) {
          p.mode = 'adventure'
          p.stage = +param
          this.persist()
          this.lobby()
        }
        break
      case 'next':
        if (g?.won && g.options.mode === 'adventure' && g.options.stage + 1 < p.stars.length) {
          p.mode = 'adventure'
          p.stage = g.options.stage + 1
          this.persist()
          this.play()
        }
        break
      case 'wear':
        if (!owns(p, param, +num)) {
          this.confirm(param, +num)
          break
        }
      case 'equip':
        this.change(equip(p, param, +num), '已装备')
        break
      case 'raise':
        if (displayedPetLevel !== p.petLevels[+param]) {
          this.hub('pets', 0, true)
          this.tip('宠物等级已变化，请核对升级价格')
          break
        }
        this.change(upgradePet(p, +param), '宠物升级！')
        break
      case 'invest':
        this.change(invest(p, +param), '天赋已点亮')
        break
      case 'buy':
        this.confirm(param, +num)
        break
      case 'claim':
        this.change(claim(p, this.tab, +param), '奖励已领取')
        break
      case 'complete': {
        const k = 'book' + param
        if (!p.claimed.includes(k) && collectionCount(p, +param) === collections[+param][1].length) {
          p.claimed.push(k)
          p.gems += 30
          this.change(true, '获得 30 钻石')
        }
        break
      }
      case 'pat': {
        const node = el('.hero')
        node.classList.remove('patted')
        void node.offsetHeight
        node.classList.add('patted')
        setTimeout(() => node.classList.remove('patted'), 650)
        break
      }
      case 'retry':
        if (g) {
          p.mode = g.options.mode
          p.stage = g.options.stage
        }
        this.play()
        break
      case 'start':
        this.play()
        break
      case 'pause':
        this.pause()
        break
      case 'resume':
        this.resume()
        break
      case 'home':
        this.lobby()
        break
      case 'close':
        this.close()
        break
      case 'settings':
        this.modal('settings', settings(this.p))
        break
      case 'quit':
        if (g) {
          g.finish(false, '主动结算')
          this.transition(g)
        }
        break
      case 'share':
        if (g) void this.share(g)
        break
      case 'reroll':
        if (this.panel === 'pick' && g?.reroll()) {
          // Keep the dialog, focus and original tap guard while replacing the cards.
          el('.choices').innerHTML = choiceCards(g)
          el('.reroll b').textContent = String(g.skills.rerolls)
          this.layer.querySelector<HTMLButtonElement>('.reroll')!.disabled = !g.canReroll()
        }
        break
      case 'skip':
      case 'pick':
        if (g?.status === 'choosing') {
          if (id === 'pick' && performance.now() < this.pickReadyAt) return
          if (id === 'skip') {
            g.pause()
            this.modal('pause', paused(g))
          } else {
            g.choose(+param)
            this.resume()
          }
        }
        break
    }
  }
  private key = (ev: KeyboardEvent) => {
    this.audio.unlock()
    if (ev.target instanceof HTMLInputElement && ev.code !== 'Escape') return
    const g = this.game,
      k = ev.code
    if (ev.repeat) return
    if (k === 'Escape' || (k === 'KeyP' && g)) {
      ev.preventDefault()
      if (this.panel) this.close()
      else this.pause()
      return
    }
    if (this.panel === 'pick' && k === 'KeyR' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault()
      this.action('reroll')
      return
    }
    if (this.panel === 'pick' && /^Digit[123]$/.test(k) && g?.skills.offers[Number(k.slice(-1)) - 1]) {
      this.pickReadyAt = 0
      this.action('pick:' + String(+k.slice(-1) - 1))
      return
    }
    if (!g || g.status !== 'playing') return
    if (k in arrows) {
      this.guided = true
      ev.preventDefault()
      this.heldKeys.add(k)
      let dx = 0,
        dy = 0
      for (const hk of this.heldKeys) {
        if (hk in arrows) {
          dx += Math.cos(arrows[hk])
          dy += Math.sin(arrows[hk])
        }
      }
      if (Math.abs(dx) > 0.1 && Math.abs(dy) > 0.1) g.snake.steer(Math.atan2(dy, dx))
      else g.snake.key(arrows[k])
    }
    if (k === 'Space') {
      ev.preventDefault()
      g.snake.sprint = true
    }
  }
  private down = (e: PointerEvent) => {
    const g = this.game,
      node = e.target as HTMLElement
    if (g?.status !== 'playing') return
    const boost = node.closest('.boost')
    if (boost) {
      this.boostPointer = e.pointerId
      boost.setPointerCapture(e.pointerId)
      g.snake.sprint = true
      return
    }
    if (node.id !== 'board' || this.input) return
    node.setPointerCapture(e.pointerId)
    this.guided = true
    this.input = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      mouse: e.pointerType === 'mouse',
      moved: false,
    }
    if (this.input.mouse) this.render!.aim(e.clientX, e.clientY)
    else {
      const s = document.querySelector<HTMLElement>('#stick')
      const knob = document.querySelector<HTMLElement>('#stick i')
      if (knob) knob.style.transform = ''
      if (s) {
        s.style.display = 'block'
        s.style.left = e.clientX + 'px'
        s.style.top = e.clientY + 'px'
      }
    }
  }
  private move = (e: PointerEvent) => {
    const i = this.input
    if (i?.id !== e.pointerId || !this.game) return
    if (i.mouse) {
      this.render!.aim(e.clientX, e.clientY)
      return
    }
    let x = e.clientX - i.x,
      y = e.clientY - i.y,
      d = Math.hypot(x, y)
    const knob = document.querySelector<HTMLElement>('#stick i')
    if (d < 6) {
      if (knob) knob.style.transform = ''
      return
    }
    i.moved = true
    const maxR = 36
    if (d > maxR) {
      const shift = d - maxR
      i.x += (x / d) * shift
      i.y += (y / d) * shift
      x = e.clientX - i.x
      y = e.clientY - i.y
      d = maxR
      const s = document.querySelector<HTMLElement>('#stick')
      if (s) {
        s.style.left = i.x + 'px'
        s.style.top = i.y + 'px'
      }
    }
    this.game.snake.steer(Math.atan2(y, x))
    const r = Math.min(32, d) / d
    if (knob) knob.style.transform = 'translate(' + x * r + 'px,' + y * r + 'px)'
  }
  private up = (e: PointerEvent) => {
    if (this.input?.id === e.pointerId) {
      if (!this.input.mouse && !this.input.moved && e.type === 'pointerup')
        this.render?.aim(e.clientX, e.clientY)
      const s = document.querySelector<HTMLElement>('#stick')
      if (s) s.style.display = 'none'
      this.input = undefined
    }
    if (this.boostPointer === e.pointerId && this.game) {
      this.game.snake.sprint = false
      this.boostPointer = undefined
    }
  }
  private resetInput() {
    this.heldKeys.clear()
    this.boostPointer = undefined
    if (this.game) this.game.snake.sprint = false
    const s = document.querySelector<HTMLElement>('#stick')
    if (s) s.style.display = 'none'
    this.input = undefined
  }
}
