import { MAX_SKILL_RANK, skills, synergies, type Skill, type Key } from '../data/skills'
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
  maxRerolls = 2
  rerolls = this.maxRerolls
  private passed = new Set<Key>()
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
  pendingSynergy(k: Key) {
    if (this.rank(k)) return
    return synergies.find(([a, b]) => (a === k && this.rank(b) > 0) || (b === k && this.rank(a) > 0))
  }
  synergyWeight(k: Key) {
    if (this.pendingSynergy(k)) return 3.2
    const rank = this.rank(k)
    return rank > 0 && rank < MAX_SKILL_RANK ? 1.35 : 1
  }
  private eligible(revived: boolean) {
    return skills.filter(
      (s) =>
        this.rank(s[0]) < MAX_SKILL_RANK &&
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
  private fillOffers(...pools: Skill[][]) {
    this.offers = []
    for (const pool of pools) {
      while (pool.length && this.offers.length < 3) {
        const i = this.pickWeighted(pool)
        this.offers.push(pool[i])
        pool.splice(i, 1)
      }
    }
    return this.offers.length > 0
  }
  draft(revived = false) {
    if (this.xp < this.next) return false
    this.xp -= this.next
    this.level++
    this.passed.clear()
    return this.fillOffers(this.eligible(revived))
  }
  private rerollPools(revived: boolean) {
    if (this.rerolls <= 0 || !this.offers.length) return
    // Prefer unseen skills this level. Reuse the current cards only as a last resort.
    const fresh: Skill[] = [],
      previous: Skill[] = [],
      current: Skill[] = []
    for (const skill of this.eligible(revived)) {
      const key = skill[0]
      if (this.offers.some(([k]) => k === key)) current.push(skill)
      else if (this.passed.has(key)) previous.push(skill)
      else fresh.push(skill)
    }
    if (fresh.length || previous.length) return [fresh, previous, current]
  }
  canReroll(revived = false) {
    return !!this.rerollPools(revived)
  }
  reroll(revived = false) {
    const pools = this.rerollPools(revived)
    if (!pools) return false
    for (const [key] of this.offers) this.passed.add(key)
    this.rerolls--
    return this.fillOffers(...pools)
  }
  gain(k: Key) {
    this.levels[k] = Math.min(MAX_SKILL_RANK, this.rank(k) + 1)
    this.times[k] = 0
  }
  ready(k: Key, dt: number, interval: number) {
    if (!this.rank(k)) return false
    const t = (this.times[k] ?? 0) - dt
    this.times[k] = t <= 0 ? interval : t
    return t <= 0
  }
}
