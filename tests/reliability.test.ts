import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SAVE_KEY, fresh, migrate, SaveManager } from '../src/systems/SaveManager'
import { GameEngine } from '../src/engine/GameEngine'
import { skills } from '../src/data/skills'
import { Random, STEP } from '../src/engine/core'
import { SnakeController } from '../src/engine/SnakeController'
import { FoodManager } from '../src/engine/FoodManager'
import { settle } from '../src/systems/PlayerManager'
test('future versions stay intact and unavailable storage falls back to session', () => {
  const raw = JSON.stringify({ ...fresh(), version: 80 }),
    data: Record<string, string> = { [SAVE_KEY]: raw }
  const s = new SaveManager({
    getItem: (k) => data[k],
    setItem: (k, v) => {
      data[k] = v
    },
  })
  const p = s.load()
  assert.equal(s.save(p), false)
  assert.equal(data[SAVE_KEY], raw)
  const offline = new SaveManager({
    getItem: () => {
      throw Error()
    },
    setItem: () => {
      throw Error()
    },
  })
  assert.equal(offline.load().version, 2)
  assert.equal(offline.save(fresh()), false)
  assert.ok(offline.warning.length)
  assert.throws(() => migrate('{}'))
  const bad = migrate(
    JSON.stringify({
      ...fresh(),
      pet: 55,
      stage: 88,
      name: '<bad>',
      claimed: [{}],
      coins: -9,
      talents: [null, 9],
      records: [false, { mode: 'foo' }],
      outfit: { skin: 99, hat: 22 },
    }),
  )
  assert.deepEqual(bad, fresh())
})
test('defeat grants progress but instant quit cannot farm', () => {
  for (const loss of [true, false]) {
    const g = new GameEngine({ mode: 'adventure', stage: 0, seed: 10 }),
      p = fresh()
    g.start()
    if (loss) {
      g.hp = 1
      g.damage('test')
    } else g.finish(false, 'quit')
    const { coins, xp } = settle(p, g)
    assert.equal(coins > 0, loss)
    assert.equal(xp > 0, loss)
  }
})
test('chain and freeze inflict double damage, shield thorns burst on recharge', () => {
  const g = new GameEngine({ mode: 'endless', stage: 0, seed: 7 })
  g.start()
  g.grant('chain')
  g.grant('freeze')
  g.enemies.spawn(g.snake, 18, 0)
  const e = g.enemies.list[0]
  e.x = g.snake.x + 85
  e.y = g.snake.y
  g.tick()
  assert.ok(e.ice > 0)
  assert.equal(e.max - e.hp, 5.5)
  g.grant('shield')
  g.grant('thorn')
  g.tick()
  assert.equal(e.max - e.hp, 7.5)
})
test('all upgrades respect caps and timers at maximum load', () => {
  const g = new GameEngine({ mode: 'survival', stage: 0, seed: 45 })
  for (const [key] of skills) {
    for (let i = 0; i < 5; i++) g.grant(key)
    assert.equal(g.skills.rank(key), 3)
  }
  g.start()
  for (let i = 0; i < 3600; i++) {
    if (i % 70 === 0) g.snake.key(((i / 70 + 1) * Math.PI) / 2)
    g.tick()
    assert.ok(g.fx.active.length <= 211 && g.food.items.length <= 94 && g.enemies.list.length <= 26)
  }
  assert.ok(Number.isFinite(g.score) && Number.isFinite(g.time) && Number.isFinite(g.snake.x))
})
test('continuous controller can turn, dash and recover energy with bounded tail', () => {
  const s = new SnakeController()
  s.sprint = true
  s.steer(Math.PI / 2)
  s.length = 1000
  for (let i = 0; i < 240; i++) s.tick(STEP)
  assert.equal(s.heading, Math.PI / 2)
  assert.equal(s.energy, 0)
  assert.equal(s.body.length, 160)
  s.sprint = false
  for (let i = 0; i < 400; i++) s.tick(STEP)
  assert.equal(s.energy, 1)
})
test('rare food luck scales weights without eliminating standard foods', () => {
  const manager = new FoodManager(new Random(753), () => true)
  const count = (luck: number) => {
    manager.luck = luck
    let n = 0
    for (let i = 0; i < 20000; i++) {
      const x = manager.roll()
      if (x >= 4 && x <= 7) n++
    }
    return n
  }
  assert.ok(count(0.75) > count(0) * 1.4)
})
