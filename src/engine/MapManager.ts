import { W, H, TAU, clamp, sq, angle, move, Random, type Point } from './core'
import type { SnakeController } from './SnakeController'
export interface Circle extends Point {
  r: number
}
export interface Danger extends Circle {
  time: number
}
const ROCK_BORDER_GAP = 28
const ROCK_PAIR_GAP = 36
const ROCK_HEAD_GAP = 56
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
      const radius = 21 + this.rng.next() * 11
      const pad = Math.max(95, this.border + radius + ROCK_BORDER_GAP)
      if (pad * 2 >= W || pad * 2 >= H) return
      const r = {
        x: pad + this.rng.next() * (W - pad * 2),
        y: pad + this.rng.next() * (H - pad * 2),
        r: radius,
      }
      if (sq(head, r) > 200 ** 2 && Math.abs(r.y - H / 2) > 70 && this.valid(r, 110)) {
        this.rocks.push(r)
        return r
      }
    }
  }
  syncBorder(head?: Point) {
    if (this.border <= 0) return false
    let changed = false
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const rock = this.rocks[i]
      const minEdge = this.border + rock.r + ROCK_BORDER_GAP
      const maxX = W - minEdge
      const maxY = H - minEdge
      if (rock.x >= minEdge && rock.x <= maxX && rock.y >= minEdge && rock.y <= maxY) continue
      changed = true
      if (minEdge >= maxX || minEdge >= maxY) {
        this.rocks.splice(i, 1)
        continue
      }
      const candidate = {
        x: clamp(rock.x, minEdge, maxX),
        y: clamp(rock.y, minEdge, maxY),
      }
      const clearOfHead = !head || sq(candidate, head) > (rock.r + ROCK_HEAD_GAP) ** 2
      const clearOfRocks = this.rocks.every(
        (other) => other === rock || sq(candidate, other) > (rock.r + other.r + ROCK_PAIR_GAP) ** 2,
      )
      if (clearOfHead && clearOfRocks) {
        rock.x = candidate.x
        rock.y = candidate.y
      } else {
        this.rocks.splice(i, 1)
      }
    }
    return changed
  }
  tick(dt: number, head: Point, level: number, endless: boolean, danger: boolean) {
    let changed = this.syncBorder(head)
    if (endless && this.rocks.length < 17 && (this.nextRock -= dt) <= 0) {
      if (this.obstacle(head)) changed = true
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
    return changed
  }
  private resolveRockOverlap(s: SnakeController, rock: Circle, radius: number, m: number) {
    const center = { x: W / 2, y: H / 2 }
    const clearDist = rock.r + radius + 1
    let dir = sq(rock, s) < 1e-6 ? angle(rock, center) : angle(rock, s)
    s.x = rock.x
    s.y = rock.y
    move(s, dir, clearDist)
    s.x = clamp(s.x, m, W - m)
    s.y = clamp(s.y, m, H - m)
    if (sq(s, rock) < (rock.r + radius) ** 2) {
      const base = angle(rock, center)
      let escaped = false
      for (let k = 0; k < 16; k++) {
        const offset = k === 0 ? 0 : Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (TAU / 16)
        const testDir = base + offset
        const tx = rock.x + Math.cos(testDir) * clearDist
        const ty = rock.y + Math.sin(testDir) * clearDist
        if (
          tx >= m &&
          tx <= W - m &&
          ty >= m &&
          ty <= H - m &&
          this.rocks.every((other) => sq({ x: tx, y: ty }, other) >= (other.r + radius) ** 2)
        ) {
          s.x = tx
          s.y = ty
          dir = testDir
          escaped = true
          break
        }
      }
      if (!escaped) {
        dir = angle(s, center)
        s.x = clamp(center.x, m, W - m)
        s.y = clamp(center.y, m, H - m)
      }
    }
    return dir
  }
  collision(s: SnakeController, radius: number) {
    const m = clamp(radius + this.border, 0, Math.min(W, H) / 2)
    if (s.x < m || s.x > W - m || s.y < m || s.y > H - m) {
      s.x = clamp(s.x, m, W - m)
      s.y = clamp(s.y, m, H - m)
      let dir = angle(s, { x: W / 2, y: H / 2 })
      for (const rock of this.rocks) {
        if (sq(s, rock) < (rock.r + radius) ** 2) {
          dir = this.resolveRockOverlap(s, rock, radius, m)
          break
        }
      }
      s.bounce(dir)
      return '撞到边界'
    }
    for (const rock of this.rocks)
      if (sq(s, rock) < (rock.r + radius) ** 2) {
        const dir = this.resolveRockOverlap(s, rock, radius, m)
        s.bounce(dir)
        return '撞到岩石'
      }
    for (const z of this.zones) if (z.time < 4 && sq(z, s) < z.r ** 2) return '进入危险区'
    if (s.hitsTail(radius)) return '撞到自己'
    return ''
  }
}
