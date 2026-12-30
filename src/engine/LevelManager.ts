import { levels, worlds, worldEnvs, ruleFor } from '../data/worlds'
import { runtimeLevel } from '../data/chapters'
import { W, H, sq, angle, clamp, move, type Point } from './core'
import type { GameEngine, Options } from './GameEngine'

const PORTAL_A: Point = { x: 250, y: 220 }
const PORTAL_B: Point = { x: 870, y: 580 }
const VORTEX: Point = { x: W / 2, y: H / 2 }

export class LevelManager {
  data: (typeof levels)[number]
  rule = -1
  world = 0
  bossSeen = false
  endlessWave = 0
  private special = 10
  private envTimer = 8
  private bossSkillTimer = 7
  private wormholeCd = 0
  private empTimer = 0
  private portalFx = 1.4
  phase = 0
  private baseline = 0
  get current() {
    return this.data.objectives[this.phase]
  }
  get env() {
    return worldEnvs[this.world] || worldEnvs[0]
  }
  constructor(public options: Options) {
    this.data = options.mode === 'adventure' ? runtimeLevel(options.stage) : levels[options.stage] || levels[0]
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
  get endless() {
    return this.options.mode === 'endless'
  }
  private get hasWorldMechanics() {
    return this.adventure || this.endless
  }
  init(g: GameEngine) {
    if (this.adventure && this.current.goal === 'treasure') g.food.spawn(6)
    if (g.arena) g.skills.arena = true
    if (this.rule < 0) return
    g.skills.banned = [-1, 1, -1, 0, 2, -1][this.rule]
    g.grant((['eat', 'slow', 'shield', 'clone', 'coin', 'fire'] as const)[this.rule])
  }
  get danger() {
    return this.rule === 5 || (this.hasWorldMechanics && this.world === 2)
  }
  private inBoostZone(p: Point) {
    return Math.sin(p.x / 135) * Math.cos(p.y / 115) > 0.58
  }
  private iceField(p: Point) {
    return Math.sin(p.x / 90) * Math.sin(p.y / 100)
  }
  private quicksandActive(time: number) {
    return time % 14 < 7
  }
  factor(g: GameEngine) {
    if (this.rule === 2) return 1 + Math.sin(g.time * 0.55) * 0.18
    if (!this.hasWorldMechanics) return 1
    if (this.world === 0 && this.inBoostZone(g.snake)) return 1.22
    if (this.world === 1) {
      const f = this.iceField(g.snake)
      if (f > 0.54) return 0.78
      if (f < -0.58) return 1.24
    }
    if (this.world === 3 && g.time % 19 > 14) return 1.18
    if (this.world === 4 && this.quicksandActive(g.time) && sq(g.snake, VORTEX) < 175 ** 2) return 0.86
    if (this.world === 5 && this.empTimer > 0) return 0.84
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
      case 'endless': {
        const hasBoss = g.enemies.list.some((e) => e.kind === 3)
        return (
          '无尽 · ' +
          worlds[this.world][0] +
          (hasBoss ? ' · 击败波次首领 #' + Math.max(1, this.endlessWave) : ' · 挑战最高分')
        )
      }
      case 'survival':
      case 'daily':
        return '坚持 ' + Math.max(0, 180 - Math.floor(g.time)) + ' 秒'
      case 'arena':
        return '争夺最长蛇 · ' + Math.max(0, Math.ceil(180 - g.time)) + ' 秒'
    }
    if (this.data.goal === 'boss' && !this.bossSeen) {
      const env = this.env
      const left = Math.max(0, Math.ceil(env.bossFallback - g.time))
      return (
        this.data.code +
        ' 召唤' +
        worlds[this.world][1] +
        ' 击败 ' +
        Math.min(g.kills, env.bossKills) +
        '/' +
        env.bossKills +
        ' 或 ' +
        left +
        '秒'
      )
    }
    return (
      this.data.code +
      ' ' +
      (this.data.objectives.length > 1 ? '[' + (this.phase + 1) + '/' + this.data.objectives.length + '] ' : '') +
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
  private spawnBoss(g: GameEngine, scale = 0) {
    if (g.enemies.list.length >= 26) g.enemies.list.shift()
    const env = this.env
    const before = g.enemies.list.length
    g.enemies.spawn(g.snake, this.world + 1 + scale, 3, g.map.border)
    const boss = g.enemies.list.length > before ? g.enemies.list[g.enemies.list.length - 1] : undefined
    if (boss && boss.kind === 3) {
      const hp = scale > 0 ? Math.round(env.bossHp * (0.85 + scale * 0.25)) : env.bossHp
      boss.hp = boss.max = hp
      boss.r = env.bossRadius
    }
    this.bossSkillTimer = env.bossSkillInterval
  }
  private teleportSnake(g: GameEngine, exit: Point) {
    const s = g.snake
    const m = g.map.border + 36
    const tx = clamp(exit.x + Math.cos(s.heading) * 44, m, W - m)
    const ty = clamp(exit.y + Math.sin(s.heading) * 44, m, H - m)
    g.fx.add({ x: s.x, y: s.y }, 'ring', '#9c7bec', 56, 0.55)
    s.x = tx
    s.y = ty
    for (let i = 0; i < s.body.length; i++) {
      s.body[i].x = clamp(tx - (i + 1) * 12 * Math.cos(s.heading), m, W - m)
      s.body[i].y = clamp(ty - (i + 1) * 12 * Math.sin(s.heading), m, H - m)
    }
    s.hurt = Math.max(s.hurt, 0.45)
    this.wormholeCd = 4.5
    g.fx.add({ x: tx, y: ty }, 'ring', '#6ee7ff', 64, 0.6)
    g.fx.add({ x: tx, y: ty - 16 }, 'text', '#d8b4ff', 14, 0.75, '虫洞跃迁', 0, -24)
  }
  private tickWorldMechanic(g: GameEngine, dt: number) {
    if (!this.hasWorldMechanics) return
    const s = g.snake
    this.wormholeCd = Math.max(0, this.wormholeCd - dt)
    this.empTimer = Math.max(0, this.empTimer - dt)
    if (this.world === 0 && this.inBoostZone(s)) {
      s.energy = clamp(s.energy + dt * 0.14, 0, 1)
    }
    if (this.world === 1 && this.iceField(s) < -0.58) {
      const m = g.map.border + 18
      move(s, s.heading, 14 * dt)
      s.x = clamp(s.x, m, W - m)
      s.y = clamp(s.y, m, H - m)
    }
    if (this.world === 3) {
      if ((this.portalFx -= dt) <= 0) {
        this.portalFx = 1.9
        g.fx.add(PORTAL_A, 'ring', '#9c7bec', 44, 0.9)
        g.fx.add(PORTAL_B, 'ring', '#6ee7ff', 44, 0.9)
      }
      if (this.wormholeCd <= 0) {
        if (sq(s, PORTAL_A) < 34 ** 2) this.teleportSnake(g, PORTAL_B)
        else if (sq(s, PORTAL_B) < 34 ** 2) this.teleportSnake(g, PORTAL_A)
      }
    }
    if (this.world === 4 && this.quicksandActive(g.time)) {
      if ((this.portalFx -= dt) <= 0) {
        this.portalFx = 1.7
        g.fx.add(VORTEX, 'ring', '#eeb75f', 155, 0.9)
      }
      if (sq(s, VORTEX) < 175 ** 2 && sq(s, VORTEX) > 16 ** 2) {
        const pull = angle(s, VORTEX)
        const m = g.map.border + 18
        move(s, pull, 22 * dt)
        s.x = clamp(s.x, m, W - m)
        s.y = clamp(s.y, m, H - m)
      }
    }
    if ((this.envTimer -= dt) <= 0) {
      if (this.world === 2) {
        this.envTimer = 9.5
        if (g.map.zones.length < 5) {
          const z = {
            x: clamp(s.x + (g.rng.next() - 0.5) * 260, 110, W - 110),
            y: clamp(s.y + (g.rng.next() - 0.5) * 220, 110, H - 110),
            r: 72,
            time: 5.8,
          }
          g.map.zones.push(z)
          g.fx.add(z, 'ring', '#ff6333', z.r, 0.7)
        }
      } else if (this.world === 5) {
        this.envTimer = 11
        this.empTimer = 2.0
        s.energy = Math.max(0, s.energy - 0.16)
        g.fx.add(VORTEX, 'ring', '#55e8ff', 220, 0.65)
        g.fx.add(s, 'ring', '#55e8ff', 58, 0.5)
        if (g.enemies.list.length < 5) g.enemies.spawn(s, g.level, 2, g.map.border)
      } else {
        this.envTimer = 8
      }
    }
  }
  private tickBossSkill(g: GameEngine, dt: number) {
    const boss = g.enemies.list.find((e) => e.kind === 3 && e.hp > 0)
    if (!boss || (this.bossSkillTimer -= dt) > 0) return
    this.bossSkillTimer = this.env.bossSkillInterval
    if (this.world === 0) {
      g.food.spawn(5, boss)
      if (g.enemies.list.length < 4) g.enemies.spawn(g.snake, 1, 0, g.map.border)
      g.fx.add(boss, 'ring', '#98da5a', 110, 0.6)
    } else if (this.world === 1) {
      g.fx.add(boss, 'ring', '#78c9ef', 150, 0.7)
      if (sq(boss, g.snake) < 180 ** 2) this.empTimer = Math.max(this.empTimer, 1.4)
    } else if (this.world === 2) {
      if (g.map.zones.length < 4) {
        const z = {
          x: clamp(g.snake.x + (g.rng.next() - 0.5) * 140, 100, W - 100),
          y: clamp(g.snake.y + (g.rng.next() - 0.5) * 140, 100, H - 100),
          r: 76,
          time: 5.5,
        }
        g.map.zones.push(z)
        g.fx.add(z, 'ring', '#ff7033', z.r, 0.65)
      }
    } else if (this.world === 3) {
      const m = g.map.border + 70
      const nx = g.snake.x > W / 2 ? m + g.rng.next() * 240 : W - m - g.rng.next() * 240
      const ny = clamp(m + g.rng.next() * (H - m * 2), m, H - m)
      g.fx.add(boss, 'ring', '#9c7bec', 72, 0.55)
      boss.x = nx
      boss.y = ny
      g.fx.add(boss, 'ring', '#6ee7ff', 88, 0.6)
    } else if (this.world === 4) {
      g.fx.add(boss, 'ring', '#eeb75f', 180, 0.75)
      if (sq(boss, g.snake) < 230 ** 2) {
        const m = g.map.border + 22
        move(g.snake, angle(g.snake, boss), 26)
        g.snake.x = clamp(g.snake.x, m, W - m)
        g.snake.y = clamp(g.snake.y, m, H - m)
      }
    } else if (this.world === 5) {
      this.empTimer = Math.max(this.empTimer, 1.8)
      g.fx.add(boss, 'ring', '#60c7c7', 165, 0.65)
      if (g.enemies.list.length < 5) g.enemies.spawn(g.snake, g.level, 2, g.map.border)
    }
  }
  tick(g: GameEngine, dt: number) {
    // Endless cross-world biome rotation every 60s and milestone boss waves every 90s
    if (this.endless) {
      const nextWorld = Math.floor(g.time / 60) % worlds.length
      if (nextWorld !== this.world) {
        if (this.world === 4) {
          g.map.border = 0
          g.food.border = 0
        }
        this.world = nextWorld
        this.envTimer = 5
        g.say('生态轮换 · 进入' + worlds[this.world][0])
        g.fx.add(g.snake, 'ring', worlds[this.world][3], 170, 0.8)
      }
      if (g.bossKilled) {
        g.bossKilled = false
        const wave = Math.max(1, this.endlessWave)
        g.score += 450 * wave
        g.coins += 25
        g.heal()
        g.food.spawn(6, g.snake)
        g.say('击败无尽首领 · 奖励宝箱与回复')
      }
      if (
        g.time >= (this.endlessWave + 1) * 90 &&
        !g.enemies.list.some((e) => e.kind === 3 && e.hp > 0)
      ) {
        this.endlessWave++
        this.spawnBoss(g, this.endlessWave)
        g.say('无尽首领波次 #' + this.endlessWave + ' · ' + worlds[this.world][1])
      }
    }
    if (this.rule === 1 || (this.hasWorldMechanics && this.world === 4)) {
      const elapsed = this.endless ? g.time % 60 : g.time
      g.map.border = this.rule === 1 ? Math.min(130, g.time * 0.7) : Math.min(118, elapsed * 0.58)
      g.food.border = g.map.border
      for (const f of g.food.items) {
        const b = g.map.border + 18
        f.x = Math.max(b, Math.min(W - b, f.x))
        f.y = Math.max(b, Math.min(H - b, f.y))
      }
    }
    this.tickWorldMechanic(g, dt)
    const env = this.env
    if (
      this.adventure &&
      this.data.goal === 'boss' &&
      !this.bossSeen &&
      (g.time >= env.bossFallback || g.kills >= env.bossKills || g.count >= env.bossFood)
    ) {
      this.bossSeen = true
      this.spawnBoss(g, 0)
      g.say('首领登场 · ' + worlds[this.world][1])
    }
    if (this.bossSeen || (this.endless && g.enemies.list.some((e) => e.kind === 3))) {
      if (g.enemies.spawnTimer < 1.5 && g.enemies.list.length > 3) g.enemies.spawnTimer = 5
      this.tickBossSkill(g, dt)
    }
    if ((this.special -= dt) <= 0) {
      const treasurePhase = this.adventure && this.current.goal === 'treasure'
      this.special = this.rule === 5 ? 6 : treasurePhase ? 8 : 11
      if (treasurePhase || this.rule === 4) g.food.spawn(6)
      if (this.rule === 0 || (this.hasWorldMechanics && this.world === 0)) g.food.spawn(5)
      if (this.hasWorldMechanics && this.world === 5 && g.enemies.list.length < 4)
        g.enemies.spawn(g.snake, g.level, 2, g.map.border)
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
