import { W, H, clamp, sq, angle, move, Random, type Point } from './core'
import type { SnakeController } from './SnakeController'
export interface Circle extends Point {
  r: number
}
export interface Danger extends Circle {
  time: number
}
export class MapManager {
  rocks: Circle[] = []
  zones: Danger[] = []
  border = 0
  nextRock = 40
  nextZone = 10
  constructor(
    private rng: Random,
    count = 3,
  ) {
    for (let i = 0; i < count; i++) this.obstacle({ x: W / 2, y: H / 2 })
  }
  valid(p: Point, extra = 28) {
    return this.rocks.every((r) => sq(p, r) > (r.r + extra) ** 2)
  }
  obstacle(head: Point) {
    for (let i = 0; i < 30; i++) {
      const r = {
        x: 95 + this.rng.next() * (W - 190),
        y: 95 + this.rng.next() * (H - 190),
        r: 21 + this.rng.next() * 11,
      }
      if (sq(head, r) > 200 ** 2 && Math.abs(r.y - H / 2) > 70 && this.valid(r, 110)) {
        this.rocks.push(r)
        return r
      }
    }
  }
  tick(dt: number, head: Point, level: number, endless: boolean, danger: boolean) {
    if (endless && this.rocks.length < 17 && (this.nextRock -= dt) <= 0) {
      this.obstacle(head)
      this.nextRock = 32
    }
    if (danger && (this.nextZone -= dt) <= 0) {
      this.nextZone = Math.max(5, 9 - level * 0.55)
      for (let i = 0; i < 1 + Math.min(2, Math.floor(level * 0.45)); i++) {
        this.zones.push({
          x: this.rng.next() * W,
          y: this.rng.next() * H,
          r: 64 + this.rng.next() * 38,
          time: 6,
        })
      }
    }
    for (let i = this.zones.length - 1; i >= 0; i--)
      if ((this.zones[i].time -= dt) <= 0) this.zones.splice(i, 1)
  }
  collision(s: SnakeController, radius: number) {
    const m = radius + this.border
    if (s.x < m || s.x > W - m || s.y < m || s.y > H - m) {
      s.x = clamp(s.x, m, W - m)
      s.y = clamp(s.y, m, H - m)
      s.bounce(angle(s, { x: W / 2, y: H / 2 }))
      return '撞到边界'
    }
    for (const rock of this.rocks)
      if (sq(s, rock) < (rock.r + radius) ** 2) {
        const dir = angle(rock, s)
        s.x = rock.x
        s.y = rock.y
        move(s, dir, rock.r + radius + 1)
        s.bounce(dir)
        return '撞到岩石'
      }
    for (const z of this.zones) if (z.time < 4 && sq(z, s) < z.r ** 2) return '进入危险区'
    if (s.hitsTail(radius)) return '撞到自己'
    return ''
  }
}
