import { skills, synergies, type Skill, type Key } from '../data/skills'
import { Random } from './core'

const ARENA_SKILLS: readonly Key[] = [
  'coin',
  'xp',
  'combo',
  'grow',
  'luck',
  'feast',
  'rain',
  'clone',
  'shrink',
  'eat',
  'dash',
  'prism',
  'rage',
]

export class SkillManager {
  levels: Partial<Record<Key, number>> = {}
  times: Partial<Record<Key, number>> = {}
  offers: Skill[] = []
  xp = 0
  level = 1
  total = 0
  arena = false
  rerolls = 2
  maxRerolls = 2
  constructor(
    private rng: Random,
    public banned = -1,
  ) {}
  get next() {
    return 36 + Math.min(210, (this.level - 1) * 14)
  }
  rank = (id: Key) => this.levels[id] || 0
  get combos() {
    return synergies.filter(([a, b]) => this.rank(a) && this.rank(b))
  }
  add(xp: number) {
    this.xp += xp
    this.total += xp
  }
  // Boost draw weight when the player already holds the partner half of an
  // incomplete synergy, and give slight preference to upgrading owned skills.
  synergyWeight(k: Key) {
    if (!this.rank(k)) {
      const completes = synergies.some(
        ([a, b]) => (a === k && this.rank(b) > 0) || (b === k && this.rank(a) > 0),
      )
      if (completes) return 3.2
    } else if (this.rank(k) < 3) {
      return 1.35
    }
    return 1
  }
  private eligible(revived: boolean) {
    return skills.filter(
      (s) =>
        this.rank(s[0]) < 3 &&
        !(revived && s[0] === 'revive') &&
        s[2] !== this.banned &&
        (!this.arena || ARENA_SKILLS.includes(s[0])),
    )
  }
  private pickWeighted(pool: Skill[]) {
    let total = 0
    for (const s of pool) total += this.synergyWeight(s[0])
    let r = this.rng.next() * total
    for (let i = 0; i < pool.length; i++) {
      r -= this.synergyWeight(pool[i][0])
      if (r <= 0) return i
    }
    return pool.length - 1
  }
  private fillOffers(pool: Skill[]) {
    this.offers = []
    while (pool.length && this.offers.length < 3) {
      const i = this.pickWeighted(pool)
      this.offers.push(pool[i])
      pool.splice(i, 1)
    }
    return this.offers.length > 0
  }
  draft(revived = false) {
    if (this.xp < this.next) return false
    this.xp -= this.next
    this.level++
    return this.fillOffers(this.eligible(revived))
  }
  canReroll(revived = false) {
    return this.rerolls > 0 && this.offers.length > 0 && this.eligible(revived).length > 0
  }
  reroll(revived = false) {
    if (!this.canReroll(revived)) return false
    const all = this.eligible(revived)
    const current = new Set(this.offers.map((s) => s[0]))
    const fresh = all.filter((s) => !current.has(s[0]))
    const pool = fresh.length >= 3 ? fresh : all
    this.rerolls--
    return this.fillOffers([...pool])
  }
  gain(k: Key) {
    this.levels[k] = Math.min(3, this.rank(k) + 1)
    this.times[k] = 0
  }
  ready(k: Key, dt: number, interval: number) {
    if (!this.rank(k)) return false
    const t = (this.times[k] ?? 0) - dt
    this.times[k] = t <= 0 ? interval : t
    return t <= 0
  }
}
