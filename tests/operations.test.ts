import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, migrate } from '../src/systems/SaveManager'
import { claimEvent, rollover, claimPass, unlockPass } from '../src/systems/SeasonManager'
import { GameEngine } from '../src/engine/GameEngine'
import { LocalLeaderboard } from '../src/systems/Leaderboard'
import { utcDay, ruleFor } from '../src/data/worlds'
test('daily deterministic, all six rules reachable and identical for two players', () => {
  const rules = new Set<number>()
  for (let d = 20041; d <= 20046; d++) {
    rules.add(ruleFor(d))
    const create = () => new GameEngine({ mode: 'daily', stage: 0, seed: d })
    const a = create(),
      b = create()
    a.start()
    b.start()
    for (let t = 0; t < 900; t++) {
      for (const g of [a, b]) {
        g.tick()
        if (g.status === 'choosing') g.choose(1)
      }
    }
    assert.equal(JSON.stringify(a), JSON.stringify(b))
  }
  assert.equal(rules.size, 6)
})
test('calendar rollover, inventory migration and single claims', () => {
  const p = fresh()
  rollover(p, 20271)
  assert.ok(claimEvent(p, 0))
  assert.ok(!claimEvent(p, 0))
  p.seasonXp = 500
  assert.ok(claimPass(p, 4, false))
  assert.ok(!claimPass(p, 4, false))
  assert.ok(!claimPass(p, 2, true))
  assert.ok(!unlockPass(p))
  p.gems += 60
  assert.ok(unlockPass(p))
  assert.ok(!unlockPass(p))
  assert.ok(claimPass(p, 2, true))
  rollover(p, 20272)
  assert.ok(claimEvent(p, 0))
  assert.equal(p.seasonXp, 500)
  assert.equal(p.premium, true)
  rollover(p, 20301)
  assert.equal(p.seasonXp, 0)
  assert.equal(p.premium, false)
  const q = migrate(JSON.stringify(p))
  assert.ok(q.decor.includes('face1'))
  assert.ok(q.decor.includes('trail3'))
})
test('ranked data stays bounded, with separate modes and daily expiry', () => {
  const p = fresh(),
    board = new LocalLeaderboard(p)
  for (let i = 0; i < 70; i++)
    board.submit({ score: i, date: Date.now(), length: i, mode: 'endless', time: 40 })
  assert.equal(board.top('endless').length, 20)
  assert.equal(board.top('endless')[0].score, 69)
  board.submit({ score: 1000, date: (utcDay() - 1) * 86400000, length: 3, mode: 'daily', time: 4 })
  assert.equal(board.top('daily').length, 0)
})
