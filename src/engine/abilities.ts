import type { Key } from '../data/skills'
import type { GameEngine } from './GameEngine'
import { sq } from './core'

// Register a new periodic or instant ability here and give it an entry in
// data/skills.ts. Each active tick hook is registered only on the first rank.
interface Ability {
  learn?: (game: GameEngine, rank: number) => void
  tick?: (game: GameEngine, dt: number) => void
}
const recovery = (g: GameEngine) => 60 - g.skills.rank('regen') * 10 - 2 * g.pet.talent(17)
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
      for (let i = 0; i <= g.skills.rank('rain'); i++) g.food.spawn(undefined, g.snake)
      g.fx.add(g.snake, 'ring', '#ff97ef', 150, 0.7)
    },
  },
  clear: {
    tick(g, dt) {
      if (!g.skills.ready('clear', dt, 19 - g.skills.rank('clear') * 3)) return
      g.enemies.shots = g.enemies.shots.filter((p) => sq(p, g.snake) > 220 ** 2)
      g.map.zones = g.map.zones.filter((p) => sq(p, g.snake) > 220 ** 2)
      g.pulse(220, 0, '#fff9a9')
    },
  },
}
