import { Random, W, H, clamp, move, sq, angle, type Point } from './core'
export const foods = [
  ['苹果', 8, 0, 39, '#ff5145', '基础经验'],
  ['草莓', 6, 3, 17, '#ff5485', '经验与金币'],
  ['香蕉', 7, 0, 9, '#ffdc40', '加速 3 秒'],
  ['蓝莓', 15, 0, 14, '#685aff', '额外经验'],
  ['金色蛋糕', 36, 3, 2, '#ffba21', '大量经验'],
  ['魔法糖果', 12, 2, 4, '#ef76ed', '随机强化'],
  ['宝箱', 10, 8, 2, '#ff9333', '随机金币或恢复'],
  ['能量果实', 11, 0, 4, '#36dfda', '攻击强化 5 秒'],
  ['金币', 2, 5, 9, '#ffbe2a', '金币 +5'],
] as const
export interface Food extends Point {
  type: number
  phase: number
}
export class FoodManager {
  items: Food[] = []
  timer = 0
  luck = 0
  border = 0
  constructor(
    private rng: Random,
    private valid: (p: Point) => boolean,
  ) {}
  roll() {
    let r = this.rng.next() * (100 + 12 * this.luck)
    for (let i = 0; i < foods.length; i++) {
      r -= foods[i][3] * (i >= 4 && i <= 7 ? 1 + this.luck : 1)
      if (r < 0) return i
    }
    return 0
  }
  spawn(type = this.roll(), near?: Point, exact = false) {
    if (this.items.length >= 94) return
    const item = { type, x: 0, y: 0, phase: this.rng.next() * 6.28 }
    for (let i = 0; i < 36; i++) {
      const m = 24 + this.border
      item.x = clamp(
        near ? near.x + (exact ? 0 : this.rng.next() * 320 - 160) : this.rng.next() * W,
        m,
        W - m,
      )
      item.y = clamp(
        near ? near.y + (exact ? 0 : this.rng.next() * 320 - 160) : this.rng.next() * H,
        m,
        H - m,
      )
      if (this.valid(item) && this.items.every((f) => sq(f, item) > 1156)) {
        this.items.push(item)
        return
      }
    }
  }
  tick(
    dt: number,
    head: Point,
    reach: number,
    magnet: number,
    onEat: (f: Food) => void,
    rate = 1,
    clone?: Point,
  ) {
    this.timer -= dt
    if (this.items.length < 58 && this.timer <= 0) {
      this.spawn()
      this.timer = 0.35 / rate
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const f = this.items[i],
        d = sq(f, head)
      const range = reach + (f.type === 8 || f.type === 1 ? magnet : 0)
      if (d < 22 ** 2 || (clone && sq(f, clone) < 26 ** 2)) {
        this.items[i] = this.items[this.items.length - 1]
        this.items.pop()
        onEat(f)
      } else if (d < range ** 2) move(f, angle(f, head), dt * 320)
    }
  }
}
