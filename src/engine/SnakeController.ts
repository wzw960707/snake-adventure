import { W, H, clamp, move, sq, wrap, type Point } from './core'
export class SnakeController implements Point {
  x = W / 2
  y = H / 2
  heading = 0
  private target = 0
  private turns: number[] = []
  private lock = 0
  length = 7
  body: Point[] = []
  speed = 124
  energy = 1
  sprint = false
  boosting = false
  hurt = 0
  chew = 0
  turn = 0
  constructor(x = W / 2, y = H / 2, dir = 0) {
    this.x = x
    this.y = y
    this.heading = this.target = dir
    for (let i = 1; i <= this.length; i++)
      this.body.push({ x: x - i * 14 * Math.cos(dir), y: y - i * 14 * Math.sin(dir) })
  }
  steer(rad: number) {
    this.turns.length = 0
    this.target = rad
  }
  key(rad: number) {
    const diff = Math.abs(wrap(rad - (this.turns.at(-1) ?? this.target)))
    if (diff < 0.01 || diff > Math.PI - 0.01 || this.turns.length >= 3) return
    this.turns.push(rad)
  }
  bounce(dir: number) {
    this.turns.length = 0
    this.heading = this.target = dir
    this.lock = 0.11
  }
  tick(dt: number, boost = 1, recharge = 1) {
    this.lock -= dt
    this.hurt = Math.max(0, this.hurt - dt)
    this.chew = Math.max(0, this.chew - dt)
    if (this.turns.length && this.lock <= 0) {
      this.heading = this.target = this.turns.shift()!
      this.lock = 0.12
      this.turn = 0.13
    }
    const delta = wrap(this.target - this.heading)
    this.heading += clamp(delta, -dt * 10, dt * 10)
    this.turn = Math.max(this.turn - dt, Math.abs(delta) > 0.12 ? 0.1 : 0)
    this.boosting = this.sprint && this.energy > 0
    this.energy = clamp(
      this.energy + dt * (this.boosting ? -0.48 : this.sprint ? 0 : 0.18 * recharge),
      0,
      1,
    )
    move(this, this.heading, this.speed * dt * boost * (this.boosting ? 1.5 : 1))
    const visible = Math.min(160, this.length)
    while (this.body.length < visible) {
      const last = this.body.at(-1)!
      this.body.push({ x: last.x, y: last.y })
    }
    // A chain of distance constraints keeps the neck attached through fast corners.
    let prev: Point = this
    for (const part of this.body) {
      const d2 = sq(prev, part)
      if (d2 > 196) {
        const t = 14 / Math.sqrt(d2)
        part.x = prev.x + (part.x - prev.x) * t
        part.y = prev.y + (part.y - prev.y) * t
      }
      prev = part
    }
  }
  hitsTail(radius: number) {
    for (let i = 4; i < this.body.length; i++)
      if (sq(this, this.body[i]) < (radius + 6) ** 2) return true
    return false
  }
}
