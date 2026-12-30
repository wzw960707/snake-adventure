import type { Key } from '../data/skills'
import type { GameEngine } from './GameEngine'
import { sq, move, angle, clamp } from './core'

// Register a new periodic or instant ability here and give it an entry in
// data/skills.ts. Each active tick hook is registered only on the first rank.
interface Ability {
  learn?: (game: GameEngine, rank: number) => void
  tick?: (game: GameEngine, dt: number) => void
}

// Snake-length positive scaling: every 10 segments beyond 12 grants a resonance
// tier (capped at 8) that amplifies length-linked skills and synergies.
export const lengthTier = (length: number) => clamp(Math.floor((length - 12) / 10), 0, 8)
export function lengthBonus(length: number) {
  const tier = lengthTier(length)
  return {
    tier,
    damageMul: 1 + tier * 0.1,
    reachBonus: tier * 12,
    scoreBonus: tier * 12,
  }
}

const recovery = (g: GameEngine) =>
  Math.max(16, 60 - g.skills.rank('regen') * 10 - 2 * g.pet.talent(17) - Math.min(4, Math.floor(lengthTier(g.snake.length) / 2)))

export const abilityHooks: Partial<Record<Key, Ability>> = {
  health: {
    learn(g) {
      g.maxHp++
      g.hp++
    },
  },
  regen: {
    learn(g) {
      g.skills.times.regen = recovery(g)
    },
    tick(g, dt) {
      if (g.skills.ready('regen', dt, recovery(g))) g.heal()
    },
  },
  rain: {
    tick(g, dt) {
      if (!g.skills.ready('rain', dt, 18)) return
      const tier = lengthTier(g.snake.length)
      for (let i = 0; i <= g.skills.rank('rain'); i++) {
        g.food.spawn(i === 0 && tier >= 2 ? (tier >= 4 ? 4 : 3) : undefined, g.snake)
      }
      g.fx.add(g.snake, 'ring', '#ff97ef', 150 + tier * 8, 0.7)
    },
  },
  clear: {
    tick(g, dt) {
      if (!g.skills.ready('clear', dt, 19 - g.skills.rank('clear') * 3)) return
      const reach = 220 + lengthTier(g.snake.length) * 14
      const before = g.enemies.shots.length
      g.enemies.shots = g.enemies.shots.filter((p) => sq(p, g.snake) > reach ** 2)
      g.map.zones = g.map.zones.filter((p) => sq(p, g.snake) > reach ** 2)
      const cleared = before - g.enemies.shots.length
      if (cleared > 0) g.score += cleared * 15
      g.pulse(reach, 0, '#fff9a9')
    },
  },
  grow: {
    learn(g) {
      g.snake.length += 2
      g.highLength = Math.max(g.highLength, g.snake.length)
      g.skills.times.grow = 5.5
    },
    tick(g, dt) {
      if (!g.skills.ready('grow', dt, 6)) return
      const { tier, damageMul, reachBonus, scoreBonus } = lengthBonus(g.snake.length)
      const body = g.snake.body
      const anchor = body[Math.floor(body.length / 2)] || g.snake
      const radius = 105 + reachBonus
      const rank = g.skills.rank('grow')
      const elemental = g.skills.rank('fire') > 0 || g.skills.rank('poison') > 0
      const dmg = (0.9 + rank * 0.45) * damageMul * (elemental ? 1.25 : 1)
      let hits = 0
      for (const e of g.enemies.list) {
        if (e.hp > 0 && sq(anchor, e) < (radius + e.r) ** 2) {
          g.enemies.hit(e, dmg)
          hits++
        }
      }
      if (hits > 0 || tier > 0) {
        g.score += scoreBonus + hits * 18
        g.fx.add(anchor, 'ring', elemental ? '#ff8b4d' : '#7ef27a', radius, 0.48)
      }
    },
  },
  eat: {
    learn(g) {
      g.skills.times.eat = 4.5
    },
    tick(g, dt) {
      if (!g.skills.ready('eat', dt, 5)) return
      const { tier, reachBonus, scoreBonus } = lengthBonus(g.snake.length)
      const rank = g.skills.rank('eat')
      const giantBoost = g.giant > 0 ? 1.4 : 1
      const radius = (95 + rank * 25 + reachBonus) * giantBoost
      let pulled = 0
      for (const f of g.food.items) {
        const d = sq(g.snake, f)
        if (d > 14 ** 2 && d < radius ** 2) {
          move(f, angle(f, g.snake), Math.min(58, Math.sqrt(d) * 0.45))
          pulled++
        }
      }
      if (pulled > 0) {
        if (tier > 0) g.score += scoreBonus
        g.fx.add(g.snake, 'ring', '#80f5d8', radius * 0.65, 0.4)
      }
    },
  },
  feast: {
    learn(g) {
      g.skills.times.feast = 10
    },
    tick(g, dt) {
      const rank = g.skills.rank('feast')
      if (!g.skills.ready('feast', dt, 14 - rank * 2)) return
      const tier = lengthTier(g.snake.length)
      if (tier < 1) return
      const tail = g.snake.body.at(-1) || g.snake
      g.food.spawn(tier >= 3 ? 3 : 1, tail)
      if (g.skills.rank('combo') > 0 || g.skills.rank('xp') > 0) g.skills.add(4 + tier * 2)
      g.fx.add(tail, 'ring', '#ffba52', 64, 0.45)
    },
  },
  blade: {
    learn(g) {
      g.skills.times.blade = 3.5
    },
    tick(g, dt) {
      if (!g.skills.ready('blade', dt, 3.6)) return
      const { tier, damageMul } = lengthBonus(g.snake.length)
      if (tier < 1) return
      const mid = g.snake.body[Math.floor(g.snake.body.length * 0.6)] || g.snake
      const radius = 84 + tier * 9
      const slowSynergy = g.slow > 0 ? 1.5 : 1
      const dmg = (0.75 + g.skills.rank('blade') * 0.35) * damageMul * slowSynergy
      let hit = false
      for (const e of g.enemies.list) {
        if (e.hp > 0 && sq(mid, e) < (radius + e.r) ** 2) {
          g.enemies.hit(e, dmg)
          hit = true
        }
      }
      if (hit) g.fx.add(mid, 'ring', '#7feaff', radius, 0.38)
    },
  },
  comet: {
    learn(g) {
      g.skills.times.comet = 7.5
    },
    tick(g, dt) {
      if (!g.skills.ready('comet', dt, 8)) return
      const { tier, damageMul } = lengthBonus(g.snake.length)
      if (tier < 2) return
      let target = g.enemies.list.find((e) => e.kind === 3 && e.hp > 0)
      if (!target) {
        for (const e of g.enemies.list) {
          if (e.hp > 0 && (!target || e.hp > target.hp)) target = e
        }
      }
      if (!target) return
      const synergy = (g.rage > 0 ? 1.35 : 1) * (target.ice > 0 ? 1.25 : 1)
      const dmg = (1.6 + g.skills.rank('comet') * 0.6) * damageMul * synergy
      g.enemies.hit(target, dmg)
      g.fx.add(target, 'ring', '#ffb84d', 64, 0.45)
    },
  },
  dash: {
    learn(g) {
      g.skills.times.dash = 0.6
    },
    tick(g, dt) {
      if (!g.snake.boosting || !g.skills.ready('dash', dt, 0.65)) return
      const { tier, damageMul } = lengthBonus(g.snake.length)
      const wake = g.snake.body[Math.min(3, g.snake.body.length - 1)] || g.snake
      const radius = 82 + tier * 6
      const dmg = 0.55 * g.skills.rank('dash') * damageMul
      for (const e of g.enemies.list) {
        if (e.hp > 0 && sq(wake, e) < (radius + e.r) ** 2) {
          g.enemies.hit(e, dmg)
          move(e, angle(wake, e), 16)
        }
      }
      g.fx.add(wake, 'ring', '#6ef0ff', radius * 0.7, 0.28)
    },
  },
  prism: {
    learn(g) {
      g.skills.times.prism = 2.8
    },
    tick(g, dt) {
      if (!(g.fast > 0 || g.power > 0 || g.rage > 0)) return
      if (!g.skills.ready('prism', dt, 2.8)) return
      const { tier, damageMul, reachBonus, scoreBonus } = lengthBonus(g.snake.length)
      const radius = 120 + reachBonus + tier * 4
      const dmg = (0.7 + g.skills.rank('prism') * 0.4) * damageMul
      for (const e of g.enemies.list) {
        if (e.hp > 0 && sq(g.snake, e) < (radius + e.r) ** 2) g.enemies.hit(e, dmg)
      }
      g.score += 20 + scoreBonus
      g.fx.add(g.snake, 'ring', '#e28cff', radius, 0.45)
    },
  },
}
