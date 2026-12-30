import { SnakeController } from './SnakeController'
import { W, H, sq, angle, wrap, move, type Point, clamp } from './core'
import type { GameEngine } from './GameEngine'
import type { Circle } from './MapManager'

export const styles = ['激进型', '保守型', '收集型', '追击型', '随机型']

const FOOD_VALUE = [1, 2.1, 2.9, 2.8, 7.5, 5.2, 7.2, 4.8, 2.0]
const CANDIDATES = [-2.1, -1.65, -1.2, -0.8, -0.45, -0.2, 0, 0.2, 0.45, 0.8, 1.2, 1.65, 2.1]

export class Rival extends SnakeController {
  think = 0
  fast = 0
  magnet = 0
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
    rocks: readonly Circle[] = [],
  ) {
    if ((this.think -= dt) > 0) return
    this.think = 0.11 + random * 0.09
    const sense = 330 + Math.min(130, this.length * 1.5)
    const senseSq = sense ** 2

    // Locate the highest-value reachable food in local sensing radius.
    let targetFood: (Point & { type: number }) | undefined
    let bestFoodScore = -Infinity
    for (const f of food) {
      const d2 = sq(this, f)
      if (d2 > senseSq) continue
      const d = Math.sqrt(d2) + 28
      const base = FOOD_VALUE[f.type] ?? 1
      const styleMul = this.style === 2 && f.type >= 4 && f.type <= 7 ? 1.85 : 1
      const score = (base * styleMul * 120) / d
      if (score > bestFoodScore) {
        bestFoodScore = score
        targetFood = f
      }
    }

    // Identify nearest threat (longer/equal snake) and nearest prey (shorter snake) for interception.
    let prey: SnakeController | undefined
    let preyD2 = (240 + Math.min(80, this.length)) ** 2
    let threat: SnakeController | undefined
    let threatD2 = (this.style === 1 ? 185 : 140) ** 2
    for (const other of others) {
      if (other === this || other.hurt > 0) continue
      const d2 = sq(this, other)
      if (other.length >= this.length && d2 < threatD2) {
        threatD2 = d2
        threat = other
      } else if (this.length > other.length + 2 && d2 < preyD2) {
        preyD2 = d2
        prey = other
      }
    }

    // Intercept goal: cut 48px ahead of prey's heading to force a body collision.
    let intercept: Point | undefined
    const aggressive = this.style === 0 || this.style === 3
    if (prey && (aggressive || this.length >= prey.length + 6)) {
      intercept = {
        x: clamp(prey.x + Math.cos(prey.heading) * 48, 56, W - 56),
        y: clamp(prey.y + Math.sin(prey.heading) * 48, 56, H - 56),
      }
    } else if (this.style === 3 && sq(this, player) < 260 ** 2 && this.length >= player.length) {
      intercept = {
        x: clamp(player.x + Math.cos(player.heading) * 44, 56, W - 56),
        y: clamp(player.y + Math.sin(player.heading) * 44, 56, H - 56),
      }
    }

    // Evaluate multi-direction lookahead candidates within SnakeController's legal turn envelope.
    let bestDir = this.heading
    let bestCost = Infinity
    for (const offset of CANDIDATES) {
      const a = wrap(this.heading + offset)
      const dx = Math.cos(a)
      const dy = Math.sin(a)
      let cost = Math.abs(offset) * 14

      for (let step = 1; step <= 3; step++) {
        const dist = step * 30
        const px = this.x + dx * dist
        const py = this.y + dy * dist
        const edge = Math.min(px, W - px, py, H - py)
        if (edge < 24) cost += 900 / step
        else if (edge < 60) cost += ((60 - edge) * 6.5) / step

        for (const rock of rocks) {
          const rd = rock.r + 22
          if ((px - rock.x) ** 2 + (py - rock.y) ** 2 < rd ** 2) cost += 780 / step
        }

        for (const other of others) {
          const start = other === this ? 4 : 0
          for (let i = start; i < other.body.length; i += 2) {
            const b = other.body[i]
            if ((px - b.x) ** 2 + (py - b.y) ** 2 < 26 ** 2) {
              cost += (other === this ? 560 : 660) / step
              break
            }
          }
          if (other !== this && other.hurt <= 0 && other.length >= this.length) {
            const hx = other.x + Math.cos(other.heading) * 28
            const hy = other.y + Math.sin(other.heading) * 28
            if ((px - hx) ** 2 + (py - hy) ** 2 < 46 ** 2) cost += (this.style === 1 ? 620 : 420) / step
          }
        }
      }

      const probe = { x: this.x + dx * 42, y: this.y + dy * 42 }
      if (targetFood) {
        const foodWeight = targetFood.type >= 4 && targetFood.type <= 7 ? 1.55 : 1.05
        cost += Math.sqrt(sq(probe, targetFood)) * foodWeight
      }
      if (intercept) {
        cost += Math.sqrt(sq(probe, intercept)) * (aggressive ? 1.25 : 0.75)
      }
      if (threat) {
        const away = Math.sqrt(sq(probe, threat))
        cost -= Math.min(180, away) * (this.style === 1 ? 1.3 : 0.7)
      }
      if (this.style === 4) cost += (random - 0.5) * 45

      if (cost < bestCost) {
        bestCost = cost
        bestDir = a
      }
    }

    const racingRare =
      !!targetFood &&
      targetFood.type >= 4 &&
      targetFood.type <= 7 &&
      sq(this, targetFood) < 210 ** 2 &&
      others.some((o) => o !== this && sq(o, targetFood!) < 230 ** 2)
    const chasingPrey = !!intercept && sq(this, intercept) < 175 ** 2
    const escaping = !!threat && threatD2 < 120 ** 2
    this.sprint = this.energy > 0.32 && (racingRare || chasingPrey || escaping)
    this.steer(bestDir)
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
      bot.fast = Math.max(0, bot.fast - dt)
      bot.magnet = Math.max(0, bot.magnet - dt)
      bot.decide(dt, food.items, snake, this.snakes, g.rng.next(), g.map.rocks)
      // Balanced length-based AI scaling mirrors player arena skills without cheating.
      const boost = (bot.fast > 0 ? 1.15 : 1) * (1 + Math.min(0.1, (bot.length - 7) * 0.0014))
      const recharge = 1 + Math.min(0.45, (bot.length - 7) * 0.008)
      bot.tick(dt, boost, recharge)
      if (g.map.collision(bot, 10)) this.penalty(bot)
      const pullRadius = 22 + Math.min(44, Math.floor((bot.length - 7) * 0.7)) + (bot.magnet > 0 ? 28 : 0)
      for (let i = food.items.length - 1; i >= 0; i--) {
        const f = food.items[i]
        const d2 = sq(bot, f)
        if (dt > 0 && d2 < pullRadius ** 2 && d2 >= 22 ** 2) {
          move(f, angle(f, bot), dt * 210)
        }
        if (sq(bot, f) < 22 ** 2) {
          const gain = f.type === 4 || f.type === 6 ? 2 : 1
          bot.length += gain
          if (f.type === 2) bot.fast = 3
          if (f.type === 5) bot.magnet = 4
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
      if (dt > 0 && food.items.length < 75) {
        food.spawn(1, s)
        food.spawn(3, s)
      }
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
