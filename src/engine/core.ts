export interface Point {
  x: number
  y: number
}
export const W = 1120,
  H = 800,
  STEP = 1 / 60,
  TAU = Math.PI * 2
export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
export const sq = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
export const angle = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export function move(p: Point, a: number, d: number) {
  p.x += d * Math.cos(a)
  p.y += d * Math.sin(a)
}
export class Random {
  constructor(private state: number) {}
  next() {
    let t = (this.state += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  pick<T>(a: readonly T[]) {
    return a[Math.floor(this.next() * a.length)]
  }
}
export type Mode = 'endless' | 'adventure' | 'survival' | 'arena' | 'daily'
export type Cue = 'eat' | 'coin' | 'level' | 'hit' | 'cast' | 'win' | 'lose' | 'click' | 'boss' | 'combo'
export interface Effect extends Point {
  kind: string
  color: string
  ttl: number
  life: number
  r: number
  dx: number
  dy: number
  text: string
}
export class Effects {
  active: Effect[] = []
  private free: Effect[] = []
  constructor(public cue: (s: Cue) => void = () => {}) {}
  add(p: Point, kind: string, color: string, r = 30, life = 0.45, text = '', dx = 0, dy = 0) {
    if (this.active.length > 210) return
    const e = this.free.pop() || ({} as Effect)
    e.x = p.x
    e.y = p.y
    e.kind = kind
    e.color = color
    e.r = r
    e.life = e.ttl = life
    e.dx = dx
    e.dy = dy
    e.text = text
    this.active.push(e)
  }
  burst(p: Point, color: string, n = 9) {
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n,
        v = 42 + ((i * 31) % 62)
      this.add(
        p,
        'spark',
        color,
        3 + (i % 4),
        0.32 + (i % 3) * 0.08,
        '',
        Math.cos(a) * v,
        Math.sin(a) * v,
      )
    }
  }
  tick(dt: number) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const e = this.active[i]
      if ((e.ttl -= dt) <= 0) {
        this.free.push(e)
        this.active[i] = this.active[this.active.length - 1]
        this.active.pop()
      }
    }
  }
}
export class FixedClock {
  private lag = 0
  advance(dt: number, step: () => void) {
    if (!Number.isFinite(dt) || dt <= 0) return
    this.lag += Math.min(dt, 0.15)
    while (this.lag + 1e-10 >= STEP) {
      this.lag -= STEP
      step()
    }
  }
  reset() {
    this.lag = 0
  }
}
