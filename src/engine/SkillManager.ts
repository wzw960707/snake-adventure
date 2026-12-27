import { skills, synergies, type Skill, type Key } from '../data/skills'
import { Random } from './core'
export class SkillManager {
  levels: Partial<Record<Key, number>> = {}
  times: Partial<Record<Key, number>> = {}
  offers: Skill[] = []
  xp = 0
  level = 1
  total = 0
  arena = false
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
  draft(revived = false) {
    if (this.xp < this.next) return false
    this.xp -= this.next
    this.level++
    const pool = skills.filter(
      (s) =>
        this.rank(s[0]) < 3 &&
        !(revived && s[0] === 'revive') &&
        s[2] !== this.banned &&
        (!this.arena ||
          [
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
          ].includes(s[0])),
    )
    this.offers = []
    while (pool.length && this.offers.length < 3) {
      const s = this.rng.pick(pool)
      this.offers.push(s)
      pool.splice(pool.indexOf(s), 1)
    }
    return this.offers.length > 0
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
