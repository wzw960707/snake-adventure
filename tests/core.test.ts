import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GameEngine } from '../src/engine/GameEngine'
import { SnakeController } from '../src/engine/SnakeController'
import { STEP, FixedClock, W, sq } from '../src/engine/core'
import { skills, synergies } from '../src/data/skills'
import { fresh, migrate, SaveManager, SAVE_KEY } from '../src/systems/SaveManager'
const game = () => new GameEngine({ mode: 'endless', seed: 342, stage: 0 })
test('fixed steps and pause freeze all timers', () => {
  const g = game(),
    c = new FixedClock()
  g.start()
  for (let i = 0; i < 120; i++) c.advance(1 / 120, () => g.tick())
  assert.ok(Math.abs(g.time - 1) < 0.0001)
  g.pause()
  const state = JSON.stringify(g)
  for (let i = 0; i < 50; i++) g.tick()
  assert.equal(JSON.stringify(g), state)
  g.start()
  g.tick()
  assert.ok(g.time > 1)
})
test('turn buffer blocks direct reversal and processes two perpendicular turns', () => {
  const s = new SnakeController()
  s.key(Math.PI)
  s.tick(STEP)
  assert.equal(s.heading, 0)
  s.key(Math.PI / 2)
  s.key(Math.PI)
  s.tick(STEP)
  assert.equal(s.heading, Math.PI / 2)
  for (let i = 0; i < 9; i++) s.tick(STEP)
  assert.equal(s.heading, Math.PI)
  for (let i = 0; i < s.body.length; i++) assert.ok(sq(s.body[i], i ? s.body[i - 1] : s) < 197)
})
test('wall, rock and tail have independent collision checks', () => {
  const g = game(),
    s = g.snake
  s.x = W - 8
  assert.equal(g.map.collision(s, 10), '撞到边界')
  Object.assign(s, g.map.rocks[0])
  assert.equal(g.map.collision(s, 10), '撞到岩石')
  s.body[5] = { x: s.x, y: s.y }
  assert.equal(g.map.collision(s, 10), '撞到自己')
})
test('eat, level up, present three distinct choices and freeze until selection', () => {
  const g = game()
  g.start()
  for (let i = 0; i < 240; i++) g.tick()
  assert.equal(g.status, 'choosing')
  assert.equal(new Set(g.skills.offers).size, 3)
  const t = g.time
  g.tick()
  assert.equal(t, g.time)
  g.choose(0)
  assert.equal(Object.keys(g.skills.levels).length, 1)
  assert.equal(g.status, 'playing')
})
test('skills, synergy effects and revive cap', () => {
  assert.ok(skills.length >= 30)
  assert.equal(new Set(skills.map((s) => s[3])).size, skills.length)
  const g = game()
  for (const s of skills) g.grant(s[0])
  assert.equal(g.skills.combos.length, synergies.length)
  g.start()
  g.tick()
  assert.ok(g.shield)
  g.damage('wall')
  assert.equal(g.hp, g.maxHp)
  const h = game()
  h.start()
  h.grant('revive')
  h.hp = 1
  h.damage('wall')
  assert.equal(h.hp, 1)
  h.snake.hurt = 0
  h.damage('wall')
  assert.equal(h.status, 'ended')
  const f = game()
  f.start()
  f.grant('xp')
  f.grant('combo')
  f.combo = 4
  f.sinceFood = 1
  f.eat(f.food.items[0])
  assert.ok(f.skills.xp > 12)
})
test('migration, backup and hostile values', () => {
  const data: Record<string, string> = {}
  const save = new SaveManager({
    getItem: (k) => data[k],
    setItem: (k, v) => {
      data[k] = v
    },
  })
  const p = fresh()
  p.coins = 234
  save.save(p)
  p.coins = 567
  save.save(p)
  data[SAVE_KEY] = '{'
  assert.equal(save.load().coins, 234)
  assert.equal(migrate('{"version":1,"gold":42}').coins, 42)
  assert.equal(migrate('{"version":2,"coins":-4,"outfit":{"skin":70}}').outfit.skin, 0)
})
