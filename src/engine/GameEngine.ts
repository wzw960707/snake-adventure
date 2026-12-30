import { LevelManager } from './LevelManager'
import { Arena } from './Arena'
import { PetManager } from '../systems/PetManager'
import type { Profile } from '../systems/SaveManager'
import { STEP, Random, Effects, sq, TAU, move, angle, type Cue, type Point, type Mode } from './core'
import { SnakeController } from './SnakeController'
import { FoodManager, foods, type Food } from './FoodManager'
import { SkillManager } from './SkillManager'
import { EnemyManager } from './EnemyManager'
import { MapManager } from './MapManager'
import { abilityHooks } from './abilities'
import { MAX_SKILL_RANK, type Key } from '../data/skills'
export interface Options {
  mode: Mode
  seed: number
  stage: number
  profile?: Profile
  cue?: (s: Cue) => void
}
export type Status = 'ready' | 'playing' | 'paused' | 'choosing' | 'ended'
export class GameEngine {
  snake = new SnakeController()
  levels: LevelManager
  pet: PetManager
  arena?: Arena
  highLength = 7
  settled = false
  skills: SkillManager
  food: FoodManager
  enemies: EnemyManager
  map: MapManager
  fx: Effects
  rng: Random
  status: Status = 'ready'
  time = 0
  score = 0
  count = 0
  eaten = Array<number>(9).fill(0)
  kills = 0
  picks = 0
  coins = 0
  combo = 0
  bestCombo = 0
  sinceFood = 99
  hp = 3
  maxHp = 3
  shield = false
  revived = false
  hits = 0
  won = false
  reason = ''
  notice = ''
  noticeTime = 0
  nextEvent = 30
  frenzy = 0
  fast = 0
  power = 0
  rage = 0
  giant = 0
  slow = 0
  twin = 0
  clone = { x: 0, y: 0 }
  bossKilled = false
  constructor(public options: Options) {
    this.levels = new LevelManager(options)
    this.pet = new PetManager(
      options.mode === 'adventure' || options.mode === 'survival' ? options.profile : undefined,
    )
    if (options.mode === 'arena') this.arena = new Arena(this.snake)
    const rng = (this.rng = new Random(options.seed))
    this.fx = new Effects(options.cue)
    this.skills = new SkillManager(new Random(options.seed ^ 758))
    this.map = new MapManager(
      new Random(this.levels.adventure ? this.levels.data.seed : options.seed),
      this.levels.adventure ? this.levels.data.rocks : this.arena ? 0 : 3,
    )
    this.food = new FoodManager(rng, (p) => this.map.valid(p) && sq(p, this.snake) > 28 ** 2)
    this.enemies = new EnemyManager(rng, this.fx)
    for (let i = 0; i < 5; i++)
      this.food.spawn([0, 1, 0, 3, 8][i], { x: this.snake.x + 66 + i * 69, y: this.snake.y }, true)
    this.food.luck = this.pet.bonus(3) * 0.12 + this.pet.talent(22) * 0.05
    for (let i = 0; i < 50; i++) this.food.spawn()
    this.levels.init(this)
  }
  get level() {
    return Math.floor(this.time / 33) + Math.floor(this.levels.world * 0.7)
  }
  get radius() {
    return 10 - this.skills.rank('shrink') - this.pet.talent(11) * 0.3
  }
  get goal() {
    return this.arena
      ? '第 ' + this.arena.rank + ' 名 · ' + this.levels.goal(this)
      : this.levels.goal(this)
  }
  start() {
    if (this.status === 'ready') this.status = 'playing'
    else if (this.status === 'paused') {
      if (this.skills.offers.length) {
        this.status = 'choosing'
        return
      }
      this.status = 'playing'
      this.snake.hurt = Math.max(this.snake.hurt, 0.8)
    }
  }
  pause() {
    if (this.status === 'playing' || this.status === 'choosing') {
      this.status = 'paused'
      this.snake.sprint = false
    }
  }
  finish(won: boolean, reason: string) {
    if (this.status === 'ended') return
    this.status = 'ended'
    this.won = won
    this.reason = reason
    this.fx.cue(won ? 'win' : 'lose')
  }
  say(s: string) {
    this.notice = s
    this.noticeTime = 3
  }
  canReroll() {
    return this.status === 'choosing' && this.skills.canReroll(this.revived)
  }
  reroll() {
    return this.status === 'choosing' && this.skills.reroll(this.revived)
  }
  choose(i: number) {
    const skill = this.skills.offers[i]
    if (this.status !== 'choosing' || !skill) return
    this.grant(skill[0])
    this.picks++
    this.skills.offers = []
    this.snake.hurt = Math.max(this.snake.hurt, 0.8)
    this.status = 'playing'
  }
  grant(k: Key) {
    const m = this.skills
    if (m.rank(k) >= MAX_SKILL_RANK) return
    const link = m.pendingSynergy(k)
    m.gain(k)
    const hook = abilityHooks[k]?.tick
    if (hook && m.rank(k) === 1) this.timed.push(hook)
    abilityHooks[k]?.learn?.(this, m.rank(k))
    if (link) this.say('羁绊激活 · ' + link[2])
    this.fx.burst(this.snake, '#ffdd44', 15)
    this.fx.cue('cast')
  }
  heal() {
    if (this.hp < this.maxHp) {
      this.hp++
      this.fx.add(this.snake, 'text', '#ff406d', 18, 1, '生命 +1')
    }
  }
  damage(reason: string) {
    const s = this.snake,
      l = this.skills.rank
    if (s.hurt > 0 || this.status !== 'playing') return
    s.hurt =
      2.1 +
      l('grace') * 0.6 +
      this.pet.talent(10) * 0.2 +
      this.pet.bonus(7) * 0.18 +
      (!this.hits ? this.pet.talent(19) : 0)
    if (this.arena) {
      this.hits++
      this.arena.shrink(s)
      this.say(reason + ' · 长度减少')
      this.fx.cue('hit')
      return
    }
    if (this.shield) {
      this.shield = false
      this.fx.burst(s, '#35caff')
      this.say('护盾抵挡')
      if (l('thorn')) this.pulse(175, 2 * l('thorn'), '#fc66bd')
      return
    }
    if (
      (l('dodge') || this.pet.talent(12)) &&
      this.rng.next() < 0.02 * this.pet.talent(12) + (l('dodge') ? 0.02 + 0.08 * l('dodge') : 0)
    ) {
      this.say('闪避成功')
      return
    }
    if (reason === '撞到自己' && s.length > 30) {
      s.length = Math.floor(s.length * 0.74)
      s.body.length = Math.min(s.body.length, s.length)
    }
    this.hp--
    this.hits++
    this.fx.cue('hit')
    this.fx.burst(s, '#fc5a55')
    this.say(reason + ' · 生命 -1')
    if (l('thorn')) this.pulse(175, 2 * l('thorn'), '#fc66bd')
    if (this.hp <= 0) {
      if (!this.revived && l('revive')) {
        this.revived = true
        this.hp = l('revive')
        s.hurt = 4 + this.pet.talent(18)
        this.say('重新出发 · 已复活')
      } else this.finish(false, reason)
    }
  }
  get currentCombo() {
    const window =
      3.5 + this.skills.rank('combo') * 0.5 + this.pet.talent(24) * 0.2 + this.pet.bonus(9) * 0.3
    return this.sinceFood < window ? this.combo : 0
  }
  eat = (f: Food) => {
    const t = f.type,
      info = foods[t],
      l = this.skills.rank,
      s = this.snake
    const byTwin = this.twin > 0 && sq(f, this.clone) < 26 ** 2
    this.combo = this.currentCombo + 1
    this.sinceFood = 0
    this.bestCombo = Math.max(this.bestCombo, this.combo)
    this.count++
    this.eaten[t]++
    const gain =
      info[1] * (1 + (l('xp') ? 0.05 + l('xp') * 0.1 : 0)) +
      (l('xp') && this.combo >= 5 && l('combo') ? 3 : 0)
    this.skills.add(gain * this.pet.xp)
    let money = info[2] + (byTwin && l('coin') ? 1 : 0)
    this.score += info[1] * 10 + Math.min(20, this.combo - 1) * (3 + l('combo') * 2)
    s.length +=
      Number(s.length < 48 || this.count % 2 === 0) +
      (l('grow') && this.count % (5 - l('grow')) === 0 ? 1 : 0)
    if (this.pet.talent(29) && this.count % 20 === 0) s.length++
    this.highLength = Math.max(this.highLength, s.length)
    s.chew = 0.24
    if (t === 2) this.fast = 3 + l('prism') + 0.5 * this.pet.talent(27)
    if (t === 7) this.power = 5 + l('prism') + 0.5 * this.pet.talent(28)
    if (t === 6) {
      money += 2 * this.pet.talent(25) + Math.round(this.pet.bonus(11) * 3)
      if (this.hp < this.maxHp && this.rng.next() < 0.5) this.heal()
      else money += 5 + Math.floor(this.rng.next() * 10)
    }
    if (t === 5) {
      const effect = this.rng.pick(['slow', 'giant', 'rage'] as const)
      this[effect] = 5
      this.say('魔法糖果 · ' + { slow: '时间减速', giant: '巨蛇形态', rage: '狂暴' }[effect])
    }
    if (l('feast') && this.count % (12 - l('feast') * 2) === 0) this.food.spawn(3, s)
    this.coins += money
    this.fx.burst(f, info[4])
    if (t === 2 || t === 7) this.fx.add(s, 'ring', info[4], 60)
    if (money) this.fx.add(f, 'seed', '#ffcc19', 6, 0.28, '', s.x - f.x, s.y - f.y)
    this.fx.cue(money ? 'coin' : 'eat')
    if (money) this.fx.add(f, 'text', '#ffb820', 16, 0.7, '+' + money)
    if (this.combo % 5 === 0) {
      this.fx.cue('combo')
      this.fx.add(f, 'text', '#ff8035', 20, 0.95, this.combo + ' 连击', 0, -34)
    }
  }
  pulse(r: number, dmg: number, color: string) {
    this.fx.add(this.snake, 'ring', color, r)
    for (const e of this.enemies.list) if (sq(e, this.snake) < r * r) this.enemies.hit(e, dmg)
    this.fx.cue('cast')
  }
  get statusEffect() {
    const values = []
    if (this.shield) values.push('护盾')
    if (this.giant > 0) values.push('巨大化')
    if (this.slow > 0) values.push('减速领域')
    if (this.rage > 0) values.push('狂暴')
    if (this.power > 0) values.push('强攻')
    if (this.fast > 0) values.push('加速')
    return values.join(' · ')
  }
  private events(dt: number) {
    this.nextEvent -= dt
    if (this.nextEvent > 0) return
    this.nextEvent = 25 + this.rng.next() * 15
    switch (this.rng.pick([0, 1, 2, 3])) {
      case 0:
        for (let i = 0; i < 10; i++) this.food.spawn(8)
        this.say('幸运时刻 · 金币雨')
        break
      case 1:
        this.frenzy = 10
        this.say('丰收时刻 · 食物加速刷新')
        break
      case 2:
        for (const e of this.enemies.list) e.ice = 5
        this.say('寒潮来袭 · 全场冻结 5 秒')
        break
      case 3:
        this.enemies.spawn(this.snake, this.level, 2, this.map.border)
        this.food.spawn(6, this.snake)
        this.say('宝箱守卫出现了')
    }
  }
  private timed: Array<(game: GameEngine, dt: number) => void> = []
  private combat(dt: number) {
    const s = this.snake,
      m = this.skills,
      l = m.rank,
      em = this.enemies
    if (this.pet.shield(dt)) this.shield = true
    for (const hook of this.timed) hook(this, dt)
    if (m.ready('shield', dt, 59 - l('shield') * 11 - 2 * this.pet.talent(16))) {
      this.shield = true
      if (l('thorn')) this.pulse(175, 2 * l('thorn'), '#ff73cc')
    }
    if (m.ready('rage', dt, 15)) this.rage = 3 + l('rage')
    if (m.ready('giant', dt, 22)) this.giant = 2 + l('giant')
    if (m.ready('slow', dt, 14)) this.slow = 3 + l('slow')
    if (m.ready('clone', dt, 18)) {
      this.twin = 2 + l('clone') * 2
      this.clone.x = s.x
      this.clone.y = s.y
    }

    if (m.ready('fire', dt, 5)) {
      this.pulse(125 + l('fire') * 25, (2 + l('fire')) * (1 + 0.05 * this.pet.talent(5)), '#ff6731')
      if (l('poison')) for (const e of em.list) if (s.body.some((p) => sq(e, p) < 60 ** 2)) em.hit(e, 2)
    }
    if (m.ready('freeze', dt, 7)) {
      this.pulse(205, 0.5, '#55ddff')
      for (const e of em.list)
        if (sq(e, s) < 205 ** 2) e.ice = 1 + l('freeze') * 0.5 + this.pet.talent(7) * 0.2
    }
    if (m.ready('chain', dt, 4)) {
      let src: Point = s
      const targets = new Set<Point>()
      for (let i = 0; i <= l('chain'); i++) {
        const e = em.list.find((t) => !targets.has(t) && sq(src, t) < 280 ** 2)
        if (!e) break
        em.hit(e, e.ice > 0 ? 5 : 2.5)
        targets.add(e)
        this.fx.add(src, 'bolt', '#53cfff', 3, 0.26, '', e.x - src.x, e.y - src.y)
        src = e
      }
    }
    if (m.ready('comet', dt, 6)) {
      for (const e of [...em.list].sort((a, b) => sq(b, s) - sq(a, s)).slice(0, l('comet'))) {
        em.hit(e, 3)
        this.fx.add(e, 'ring', '#ffa233', 54)
        this.fx.burst(e, '#ff964a')
      }
    }
    if (m.ready('poison', dt, 0.45))
      for (const e of em.list)
        if (s.body.some((p) => sq(e, p) < 45 ** 2))
          em.hit(e, 0.48 * l('poison') * (1 + this.pet.talent(6) * 0.05))
    if (m.ready('blade', dt, 0.18))
      for (let i = 0; i < l('blade'); i++) {
        const a = this.time * 4 + (TAU * i) / l('blade')
        for (const e of em.list)
          if (
            (e.x - s.x - Math.cos(a) * 62) ** 2 + (e.y - s.y - Math.sin(a) * 62) ** 2 <
            (e.r + 17) ** 2
          )
            em.hit(e, (this.slow > 0 ? 1.5 : 1) * (1 + 0.05 * this.pet.talent(8)))
      }
    if ((em.shotTimer -= dt) <= 0) {
      const e = em.nearest(s, 245 + this.pet.talent(1) * 8)
      em.shotTimer = e
        ? 1.18 * (1 - this.pet.talent(2) * 0.03) * (l('seed') && this.rage > 0 ? 0.7 : 1)
        : 0.1
      if (e) {
        const crit = this.pet.bonus(10) * 0.05 + this.pet.talent(3) * 0.03
        const multiplier =
          this.pet.power *
          (this.hp === 1 ? 1 + this.pet.talent(9) * 0.06 : 1) *
          (e.kind >= 2 ? 1 + this.pet.talent(4) * 0.05 : 1) *
          (crit && this.rng.next() < crit ? 2 : 1)
        em.hit(
          e,
          multiplier * (1 + 0.38 * l('seed')) * (this.power > 0 ? 1.45 : 1) * (this.rage > 0 ? 1.25 : 1),
        )
        for (let i = 0; i <= l('seed'); i++)
          this.fx.add(s, 'seed', '#f8ff77', 5, 0.19 + i * 0.05, '', e.x - s.x, e.y - s.y)
      }
    }
    for (let i = em.list.length - 1; i >= 0; i--) {
      const e = em.list[i]
      if (e.hp > 0 && sq(s, e) < (this.radius + e.r + (this.giant > 0 ? 14 : 0)) ** 2) {
        if (this.giant > 0) em.hit(e, e.kind === 3 ? dt * 6 : 100)
        else if (e.ice <= 0) this.damage('碰到怪物')
      }
      if (e.hp <= 0) {
        if (e.kind === 3) this.bossKilled = true
        this.kills++
        this.score += 120
        this.coins += 1 + l('bonus')
        this.skills.add(l('study') * 4 + this.pet.talent(26))
        this.fx.burst(e, '#af74ff', 12)
        em.list.splice(i, 1)
      }
    }
    for (const p of em.shots)
      if (sq(p, s) < (this.radius + 6) ** 2) {
        if (this.giant <= 0) this.damage('被魔弹击中')
        p.life = 0
      }
  }
  tick() {
    if (this.status !== 'playing') return
    const dt = STEP,
      s = this.snake,
      l = this.skills.rank
    // Snap to a whole simulation frame at exact second boundaries.
    this.time = (Math.round(this.time / STEP) + 1) * STEP
    this.sinceFood += dt
    this.noticeTime -= dt
    this.fx.tick(dt)
    this.fast -= dt
    this.power -= dt
    this.rage -= dt
    this.giant -= dt
    this.slow -= dt
    this.twin -= dt
    this.frenzy -= dt
    this.levels.tick(this, dt)
    s.tick(
      dt,
      this.levels.factor(this) * (this.rage > 0 ? 1.3 : this.fast > 0 ? 1.17 : 1),
      1 + l('dash') * 0.3 + this.pet.talent(13) * 0.06 + this.pet.bonus(8) * 0.09,
    )
    const mode = this.options.mode
    const before = this.map.rocks.length
    const rocksChanged = this.map.tick(
      dt,
      s,
      this.level,
      mode === 'endless',
      mode === 'survival' || this.levels.danger || (mode === 'endless' && this.time > 120),
    )
    if (rocksChanged || this.map.rocks.length !== before)
      this.food.items = this.food.items.filter((f) => this.map.valid(f, 18))
    const hit = this.map.collision(s, this.radius)
    if (hit) this.damage(hit)
    if (!this.hp) return
    if (!this.arena) {
      this.events(dt)
      this.enemies.tick(
        dt,
        s,
        this.level,
        this.slow > 0,
        mode === 'survival',
        this.map.border,
        1 - this.pet.talent(15) * 0.02 - this.pet.bonus(5) * 0.04,
        1 - this.pet.talent(14) * 0.03,
      )
    } else this.arena.tick(this, dt)
    this.combat(dt)
    if (!this.hp) return
    if (this.twin > 0) {
      let nearest: Point | undefined,
        dist = Infinity
      for (const f of this.food.items) {
        const d = sq(this.clone, f)
        if (d < dist) {
          dist = d
          nearest = f
        }
      }
      if (nearest) move(this.clone, angle(this.clone, nearest), dt * 106)
    }
    this.food.luck = l('luck') * 0.25 + this.pet.bonus(3) * 0.12 + this.pet.talent(22) * 0.05
    const reach =
      30 +
      this.pet.talent(23) * 3 +
      this.pet.bonus(6) * 6 +
      (l('eat') ? 5 + 15 * l('eat') + (this.giant > 0 ? 50 : 0) : 0)
    this.food.tick(
      dt,
      s,
      reach,
      l('coin') ? 10 + 40 * l('coin') : 0,
      this.eat,
      this.frenzy > 0 ? 4 : 1 + 0.32 * Math.sin(this.time / 18),
      this.twin > 0 ? this.clone : undefined,
    )
    if (this.status !== 'playing') return
    this.levels.check(this)
    if (this.status === 'playing' && this.skills.draft(this.revived)) {
      this.fx.cue('level')
      this.status = 'choosing'
      s.sprint = false
    }
  }
}
