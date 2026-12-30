import { H, W, TAU, move, angle, sq, clamp, Random, type Point, type Effects } from './core'
export interface Enemy extends Point {
  kind: number
  hp: number
  max: number
  r: number
  ice: number
  flash: number
  reload: number
  dir: number
}
export interface Shot extends Point {
  angle: number
  life: number
}
export class EnemyManager {
  list: Enemy[] = []
  shots: Shot[] = []
  spawnTimer = 4
  shotTimer = 0.4
  constructor(
    private rng: Random,
    private fx: Effects,
  ) {}
  spawn(head: Point, level: number, kind = 0, border = 0) {
    if (this.list.length >= 26) return
    const minX = border + 42
    const maxX = Math.max(minX, W - border - 42)
    const minY = border + 50
    const maxY = Math.max(minY, H - border - 50)
    const x = this.rng.next() > 0.5 ? maxX : minX
    const y = minY + this.rng.next() * (maxY - minY)
    const hp = kind === 3 ? 54 + level * 5 : 2 + level * 0.44 + (kind === 2 ? 1 : 0)
    const e: Enemy = {
      kind,
      x,
      y,
      r: kind === 3 ? 37 : kind === 2 ? 20 : 16,
      hp,
      max: hp,
      ice: 0,
      flash: 0,
      reload: 2,
      dir: 0,
    }
    if (sq(e, head) < 260 ** 2) e.x = W - x
    this.list.push(e)
    this.fx.add(e, 'ring', kind === 3 ? '#ff3856' : '#b36bff', e.r * 2, 0.75)
    if (kind === 3) this.fx.cue('boss')
  }
  nearest(p: Point, range: number) {
    let target: Enemy | undefined,
      dist = range ** 2
    for (const e of this.list) {
      const d = sq(e, p)
      if (d < dist && e.hp > 0) {
        target = e
        dist = d
      }
    }
    return target
  }
  hit(e: Enemy, dmg: number) {
    e.hp -= dmg
    e.flash = 0.14
  }
  tick(
    dt: number,
    head: Point,
    level: number,
    slow: boolean,
    survival: boolean,
    border: number,
    speed = 1,
    bulletSpeed = 1,
  ) {
    this.spawnTimer -= dt
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(1.65, 6.3 - level * 0.46) * (survival ? 0.72 : 1)
      this.spawn(
        head,
        level,
        this.rng.pick(survival || level >= 3 ? [0, 0, 1, 2] : level >= 1 ? [0, 1] : [0]),
        border,
      )
    }
    for (const e of this.list) {
      e.flash = Math.max(0, e.flash - dt)
      if (e.hp <= 0) continue
      if ((e.ice -= dt) > 0) {
        e.x = clamp(e.x, border + e.r, W - border - e.r)
        e.y = clamp(e.y, border + e.r, H - border - e.r)
        continue
      }
      const delta = dt * speed * (slow && sq(head, e) < 265 ** 2 ? 0.35 : 1)
      const a = angle(e, head)
      e.reload -= delta
      const boss = e.kind === 3
      if (e.kind === 1 || boss) {
        if (e.reload <= 0) {
          const n = boss ? 5 + Math.min(4, Math.floor(level * 0.7)) : 1
          for (let i = 0; i < n; i++)
            this.shots.push({ x: e.x, y: e.y, angle: a + (TAU * i) / n, life: 4 })
          e.reload = boss ? (e.hp < e.max / 2 ? 3.8 : 5.2) : 5
        }
        if (boss || sq(head, e) > 195 ** 2) move(e, a, delta * (boss ? 32 : 36))
      } else if (e.kind === 2) {
        if (e.reload <= 0) {
          e.dir = a
          e.reload = 3.5
        }
        if (e.reload > 2.9) move(e, e.dir, delta * 185)
        else if (e.reload > 0.6) move(e, a, delta * 39)
        else e.dir = a
      } else move(e, a, delta * (33 + Math.min(34, level * 4)))
      e.x = clamp(e.x, border + e.r, W - border - e.r)
      e.y = clamp(e.y, border + e.r, H - border - e.r)
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i],
        d = dt * (slow && sq(head, s) < 265 ** 2 ? 0.35 : 1)
      move(s, s.angle, d * 122 * bulletSpeed)
      if ((s.life -= d) <= 0 || s.x < 0 || s.x > W || s.y < 0 || s.y > H) this.shots.splice(i, 1)
    }
  }
}
