import { W, H, clamp, move, sq, wrap, type Point } from './core'
const MIN_TURN_DIST = 18
const REVERSE_LIMIT = Math.PI * 0.78
export class SnakeController implements Point {
  x = W / 2
  y = H / 2
  heading = 0
  private target = 0
  private turns: number[] = []
  private lock = 0
  private turnDist = MIN_TURN_DIST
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
    if (Math.abs(wrap(rad - this.heading)) > REVERSE_LIMIT) return
    this.turns.length = 0
    this.target = rad
  }
  key(rad: number) {
    const diff = Math.abs(wrap(rad - (this.turns.at(-1) ?? this.target)))
    if (diff < 0.01 || diff > REVERSE_LIMIT || this.turns.length >= 3) return
    this.turns.push(rad)
  }
  bounce(dir: number) {
    this.turns.length = 0
    this.heading = this.target = dir
    this.lock = 0.11
    this.turnDist = MIN_TURN_DIST
  }
  tick(dt: number, boost = 1, recharge = 1) {
    this.lock -= dt
    this.hurt = Math.max(0, this.hurt - dt)
    this.chew = Math.max(0, this.chew - dt)
    this.boosting = this.sprint && this.energy > 0
    const currentSpeed = this.speed * boost * (this.boosting ? 1.5 : 1)
    if (this.turns.length && this.lock <= 0 && this.turnDist >= MIN_TURN_DIST) {
      this.heading = this.target = this.turns.shift()!
      this.lock = Math.max(0.12, currentSpeed > 0 ? MIN_TURN_DIST / currentSpeed : 0.12)
      this.turnDist = 0
      this.turn = 0.13
    }
    const delta = wrap(this.target - this.heading)
    const maxRate = Math.min(10, currentSpeed / 17)
    const stepTurn = dt * maxRate
    if (Math.abs(delta) <= stepTurn) this.heading = this.target
    else this.heading = wrap(this.heading + clamp(delta, -stepTurn, stepTurn))
    this.turn = Math.max(this.turn - dt, Math.abs(delta) > 0.12 ? 0.1 : 0)
    this.energy = clamp(
      this.energy + dt * (this.boosting ? -0.48 : this.sprint ? 0 : 0.18 * recharge),
      0,
      1,
    )
    const stepDist = currentSpeed * dt
    move(this, this.heading, stepDist)
    this.turnDist += stepDist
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
