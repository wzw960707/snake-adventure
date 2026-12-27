import { SnakeController } from './SnakeController'
import { W, H, sq, angle, type Point, clamp } from './core'
import type { GameEngine } from './GameEngine'
export const styles = ['激进型', '保守型', '收集型', '追击型', '随机型']
export class Rival extends SnakeController {
  think = 0
  constructor(public style: number) {
    super([151, 924, 909, 151, 590][style], [143, 130, 681, 651, 124][style], style % 2 ? Math.PI : 0)
  }
  // Decisions use local geometry only. No access to future spawns, hidden
  // player input, or global food order. Randomness is passed as one sample.
  decide(
    dt: number,
    food: readonly (Point & { type: number })[],
    player: SnakeController,
    others: SnakeController[],
    random: number,
  ) {
    if ((this.think -= dt) > 0) return
    this.think = 0.16 + random * 0.13
    let best = Infinity,
      dir = this.heading
    const range = 195
    for (const f of food) {
      const d = sq(this, f)
      if (d > range ** 2) continue
      const cost = d / (f.type >= 4 && f.type <= 7 ? (this.style === 2 ? 8 : 2) : 1)
      if (cost < best) {
        best = cost
        dir = angle(this, f)
      }
    }
    const d = sq(this, player)
    if (this.style === 0 && d < 155 ** 2) dir = angle(this, player) + 0.64
    if (this.style === 3 && d < range ** 2) dir = angle(this, player)
    if (this.style === 1 && d < 130 ** 2) dir = angle(player, this)
    if (this.style === 4 && random < 0.23) dir = this.heading + random * 15 - 1.5
    const margin = 50
    if (this.x < margin || this.y < margin || this.x > W - margin || this.y > H - margin)
      dir = Math.atan2(H / 2 - this.y, W / 2 - this.x)
    const point = { x: this.x + Math.cos(dir) * 35, y: this.y + Math.sin(dir) * 35 }
    for (const other of others) {
      for (let i = other === this ? 5 : 0; i < other.body.length; i += 2) {
        if (sq(point, other.body[i]) < 23 ** 2) {
          dir += 1.18
          break
        }
      }
    }
    this.sprint = this.style === 0 && this.energy > 0.45 && d < 150 ** 2
    this.steer(dir)
  }
}
export class Arena {
  bots = styles.map((_, i) => new Rival(i))
  snakes: SnakeController[]
  constructor(player: SnakeController) {
    this.snakes = [player, ...this.bots]
  }
  get rank() {
    return 1 + this.bots.filter((b) => b.length > this.snakes[0].length).length
  }
  tick(g: GameEngine, dt: number) {
    const { food, snake } = g
    for (const bot of this.bots) {
      bot.decide(dt, food.items, snake, this.snakes, g.rng.next())
      bot.tick(dt)
      if (g.map.collision(bot, 10)) this.penalty(bot)
      for (let i = food.items.length - 1; i >= 0; i--) {
        const f = food.items[i]
        if (sq(bot, f) < 22 ** 2) {
          bot.length++
          bot.chew = 0.24
          food.items.splice(i, 1)
        }
      }
    }
    // Resolve all contacts from the same frame. Applying the first penalty
    // immediately used to make the other head invulnerable to that collision.
    const impacts: [SnakeController, number][] = []
    for (const s of this.snakes) {
      if (s.hurt > 0) continue
      const radius = s === snake ? g.radius : 10
      for (const other of this.snakes) {
        if (other === s || other.hurt > 0) continue
        const head = sq(s, other) < (radius + (other === snake ? g.radius : 10)) ** 2
        if (head ? other.length >= s.length : other.body.some((b) => sq(b, s) < (radius + 6) ** 2)) {
          impacts.push([s, angle(other, s)])
          break
        }
      }
    }
    for (const [s, direction] of impacts) {
      s.bounce(direction)
      if (s === snake) g.damage('撞到对手')
      else this.penalty(s)
    }
    while (food.items.length < 50) {
      const n = food.items.length
      food.spawn()
      if (food.items.length === n) break
    }
  }
  shrink(bot: SnakeController) {
    bot.length = clamp(bot.length - 8, 7, 999)
    bot.body.length = Math.min(bot.length, bot.body.length)
  }
  penalty(bot: SnakeController) {
    if (bot.hurt > 0) return
    bot.hurt = 2.1
    this.shrink(bot)
  }
}
