import { levels, worlds, ruleFor } from '../data/worlds'
import type { GameEngine, Options } from './GameEngine'
export class LevelManager {
  data: (typeof levels)[number]
  rule = -1
  world = 0
  bossSeen = false
  private special = 12
  phase = 0
  private baseline = 0
  get current() {
    return this.data.objectives[this.phase]
  }
  constructor(public options: Options) {
    this.data = levels[options.stage] || levels[0]
    if (options.mode === 'adventure') this.world = this.data.world
    if (options.mode === 'daily') {
      this.rule = ruleFor(options.seed)
      this.world = this.rule
    }
    if (options.mode === 'survival') this.world = 2
    if (options.mode === 'arena') this.world = 3
  }
  get adventure() {
    return this.options.mode === 'adventure'
  }
  init(g: GameEngine) {
    if (this.adventure && this.current.goal === 'treasure') g.food.spawn(6)
    if (g.arena) g.skills.arena = true
    if (this.rule < 0) return
    g.skills.banned = [-1, 1, -1, 0, 2, -1][this.rule]
    g.grant((['eat', 'slow', 'shield', 'clone', 'coin', 'fire'] as const)[this.rule])
  }
  get danger() {
    return this.rule === 5 || (this.adventure && [2, 3, 5].includes(this.world))
  }
  factor(g: GameEngine) {
    if (this.rule === 2) return 1 + Math.sin(g.time * 0.55) * 0.18
    if (this.adventure && this.world === 3 && g.time % 23 > 17) return 1.18
    if (
      this.adventure &&
      this.world === 1 &&
      Math.sin(g.snake.x / 90) * Math.sin(g.snake.y / 100) > 0.54
    )
      return 0.74
    return 1
  }
  progress(g: GameEngine) {
    return this.raw(g) - this.baseline
  }
  private raw(g: GameEngine) {
    switch (this.current.goal) {
      case 'boss':
        return +g.bossKilled
      case 'combo':
        return g.bestCombo
      case 'kill':
        return g.kills
      case 'time':
        return Math.floor(g.time)
      case 'treasure':
        return g.eaten[6]
      default:
        return g.count
    }
  }
  goal(g: GameEngine) {
    switch (this.options.mode) {
      case 'endless':
        return '挑战最高分'
      case 'survival':
      case 'daily':
        return '坚持 ' + Math.max(0, 180 - Math.floor(g.time)) + ' 秒'
      case 'arena':
        return '争夺最长蛇 · ' + Math.max(0, Math.ceil(180 - g.time)) + ' 秒'
    }
    if (this.data.goal === 'boss' && !this.bossSeen)
      return '首领登场倒计时 ' + Math.ceil(110 - g.time) + ' 秒'
    return (
      this.data.code +
      ' ' +
      (this.data.objectives.length > 1 ? '[' + (this.phase + 1) + '/3] ' : '') +
      {
        eat: '收集食物',
        kill: '击败怪物',
        treasure: '寻找宝箱',
        time: '存活秒数',
        combo: '连续进食',
        boss: this.current.description,
      }[this.current.goal] +
      '  ' +
      Math.min(this.current.goal === 'combo' ? g.currentCombo : this.progress(g), this.current.target) +
      '/' +
      this.current.target
    )
  }
  tick(g: GameEngine, dt: number) {
    if (this.rule === 1 || (this.adventure && this.world === 4)) {
      g.map.border = Math.min(130, g.time * 0.7)
      g.food.border = g.map.border
      for (const f of g.food.items) {
        const b = g.map.border + 18
        f.x = Math.max(b, Math.min(1120 - b, f.x))
        f.y = Math.max(b, Math.min(800 - b, f.y))
      }
    }
    if (this.adventure && this.data.goal === 'boss' && !this.bossSeen && g.time >= 110) {
      this.bossSeen = true
      if (g.enemies.list.length >= 26) g.enemies.list.shift()
      g.enemies.spawn(g.snake, this.world + 1, 3, g.map.border)
      g.say('首领出现 · ' + worlds[this.world][1])
    }
    if (this.bossSeen && g.enemies.spawnTimer < 1.5 && g.enemies.list.length > 3)
      g.enemies.spawnTimer = 5
    if ((this.special -= dt) <= 0) {
      this.special = this.rule === 5 ? 6 : 12
      if ((this.adventure && this.current.goal === 'treasure') || this.rule === 4) g.food.spawn(6)
      if (this.rule === 0 || (this.adventure && this.world === 0)) g.food.spawn(5)
      if (this.adventure && this.world === 5 && g.enemies.list.length < 4)
        g.enemies.spawn(g.snake, g.level, 2)
      if (this.bossSeen) {
        g.food.spawn(6, g.snake)
        if (g.hp === 1) g.food.spawn(6, g.snake)
      }
      if (this.rule === 5) g.map.zones.push({ x: g.snake.x, y: g.snake.y, r: 128, time: 6 })
    }
  }
  check(g: GameEngine) {
    // Food is collected after rivals move. Compare final lengths only now.
    if (g.arena && g.time >= 180) {
      const rank = g.arena.rank
      g.finish(rank === 1, '长度第 ' + rank + ' 名')
    } else if (this.adventure && this.progress(g) >= this.current.target) {
      if (this.phase + 1 === this.data.objectives.length) g.finish(true, '目标达成')
      else {
        this.phase++
        this.baseline = this.raw(g)
        g.heal()
        g.say('目标完成 · 接下来' + this.current.description)
        g.fx.burst(g.snake, '#ffee66', 24)
        if (this.current.goal === 'treasure') g.food.spawn(6, g.snake)
      }
    } else if (['survival', 'daily'].includes(this.options.mode) && g.time >= 180)
      g.finish(true, '生存成功')
    else if (this.adventure && g.time >= 480) g.finish(false, '挑战超时')
  }
  stars(g: GameEngine) {
    return !g.won || !this.adventure ? 0 : 1 + Number(g.hp >= 2) + Number(g.hits === 0 && g.time <= 300)
  }
}
