import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GameEngine } from '../src/engine/GameEngine'
import { fresh } from '../src/systems/SaveManager'
import { settle } from '../src/systems/PlayerManager'
import { levels } from '../src/data/worlds'
import { achievements, collectionCount, metric } from '../src/systems/AchievementManager'
import { claim } from '../src/systems/QuestManager'
import { purchase, invest, upgradePet } from '../src/systems/EconomyManager'
import type { Mode } from '../src/engine/core'
test('each configured adventure objective unlocks stars and the next map', () => {
  const p = fresh()
  const sampleIds = [...new Set([...levels.map((l) => l.id), 15, 139, 263, 381, 507, 625])]
  for (const id of sampleIds) {
    const g = new GameEngine({ mode: 'adventure', seed: 1, stage: id })
    const level = g.levels.data
    g.start()
    g.count = g.kills = g.time = g.bestCombo = g.eaten[6] = Math.max(level.target, 60)
    if (level.goal === 'boss') {
      g.time = 110
      g.tick()
      assert.ok(g.levels.bossSeen)
      const boss = g.enemies.list.find((e) => e.kind === 3)!
      assert.ok(boss.hp > 0)
      boss.hp = 0
    }
    g.tick()
    for (let i = 1; i < level.objectives.length; i++) {
      g.count += 200
      g.eaten[6] += 20
      g.kills += 50
      g.time += 120
      g.tick()
    }
    assert.equal(g.won, true)
    settle(p, g)
    assert.equal(p.stars[id], 3)
    assert.throws(() => settle(p, g))
  }
  assert.equal(collectionCount(p, 5), 6)
  assert.equal(metric(p, 'stars'), sampleIds.length * 3)
  assert.ok(achievements.length >= 40)
  assert.ok(claim(p, 0, 3))
  assert.ok(!claim(p, 0, 3))
})
test('skins, pet upgrades and talents are bounded and ignored in ranked modes', () => {
  const p = fresh()
  assert.ok(!invest(p, 0))
  p.xp = 450
  assert.ok(invest(p, 0))
  assert.ok(!invest(p, 0))
  assert.ok(purchase(p, 'skin', 1))
  assert.ok(!purchase(p, 'skin', 1))
  assert.ok(upgradePet(p, 0))
  assert.equal(p.petLevels[0], 2)
  const game = (mode: Mode) => new GameEngine({ mode, seed: 50, stage: 0, profile: p })
  assert.ok(game('adventure').pet.xp > 1)
  assert.ok(game('survival').pet.power > 1)
  for (const mode of ['arena', 'daily', 'endless'] as const) {
    assert.equal(game(mode).pet.xp, 1)
    assert.equal(game(mode).pet.power, 1)
  }
})
test('AI snakes steer, eat and resolve ranking', () => {
  const g = new GameEngine({ mode: 'arena', seed: 32, stage: 0 })
  g.start()
  for (let i = 0; i < 600; i++) {
    if (g.status === 'choosing') g.choose(0)
    g.tick()
  }
  const bots = g.arena!.bots
  assert.equal(bots.length, 5)
  assert.ok(bots.some((s) => s.length > 7))
  g.time = 180
  g.snake.length = 120
  g.tick()
  assert.ok(g.won)
})
test('danger zones warn before damage and the survival round ends at 180s', () => {
  const g = new GameEngine({ mode: 'survival', seed: 3, stage: 0 })
  g.start()
  g.map.zones.push({ x: g.snake.x, y: g.snake.y, r: 60, time: 5 })
  g.tick()
  assert.equal(g.hp, 3)
  g.map.zones[0].time = 3
  g.tick()
  assert.equal(g.hp, 2)
  g.time = 180
  g.tick()
  assert.ok(g.won)
})
