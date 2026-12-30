import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, migrate, SAVE_KEY, SaveManager } from '../src/systems/SaveManager'
import { GameEngine } from '../src/engine/GameEngine'
import { settle } from '../src/systems/PlayerManager'
import { utcDay, utcMonth, utcWeek } from '../src/data/worlds'
import { claimEvent, rollover, claimPass, hasPassReward } from '../src/systems/SeasonManager'

test('an early quit after collecting and drafting gives no progression or boost consumption', () => {
  for (const time of [1, 14.99, 15]) {
    const p = fresh()
    p.boosts = 1
    const g = new GameEngine({ mode: 'adventure', seed: 123, stage: 0 })
    g.start()
    g.time = time
    for (const f of g.food.items.slice(0, 5)) g.eat(f)
    assert.ok(g.skills.draft())
    g.status = 'choosing'
    g.choose(0)
    g.finish(false, '主动结算')
    const r = settle(p, g)
    assert.equal(p.records.length, 1)
    assert.equal(r.coins > 0, time >= 15)
    assert.equal(r.xp > 0, time >= 15)
    assert.equal(p.boosts, Number(time < 15))
    if (time < 15) {
      assert.deepEqual({ ...p, records: [] }, { ...fresh(), boosts: 1 })
    } else {
      assert.equal(p.daily.picks, 1)
      assert.equal(p.activity.food, 5)
      assert.equal(p.stats.games, 1)
    }
  }
})

test('yesterday’s challenge cannot grant today’s trial or appear in today’s ranking', () => {
  const p = fresh()
  rollover(p)
  const g = new GameEngine({ mode: 'daily', stage: 0, seed: utcDay() - 1 })
  g.start()
  g.time = 180
  g.score = 5000
  g.finish(true, '生存成功')
  settle(p, g)
  assert.ok(p.xp > 0)
  assert.equal(p.stats.dailyWins, 1)
  assert.equal(p.records.length, 0)
  assert.equal(claimEvent(p, 1), false)
  assert.deepEqual(p.daily, {})
  assert.equal(p.weekly.dailyWins || 0, Number(utcWeek(g.options.seed) === utcWeek(p.day)))
  assert.equal(p.activity.dailyWins || 0, Number(utcMonth(g.options.seed) === utcMonth(p.day)))
})

test('stale writers must refresh, including a save created after opening an empty slot', () => {
  const data = new Map<string, string>()
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
  }
  const a = new SaveManager(storage),
    b = new SaveManager(storage)
  const first = a.load(),
    stale = b.load()
  first.coins += 80
  assert.ok(a.save(first))
  assert.equal(b.save(stale), false)
  const updated = b.refresh()!
  assert.equal(updated.coins, first.coins)
  updated.settings.mute = true
  assert.ok(b.save(updated))
  assert.equal(a.save(first), false)
  assert.ok(a.refresh()?.settings.mute)
  data.set(SAVE_KEY, '{')
  const recovered = b.load()
  assert.equal(recovered.coins, first.coins)
  assert.ok(b.save(recovered))
  assert.equal(migrate(data.get(SAVE_KEY + '.bak')!).coins, first.coins)
})

test('read errors never overwrite progress, failure of a backup alone allows primary saves', () => {
  let value = ''
  const broken = new SaveManager({
    getItem: () => {
      throw Error()
    },
    setItem: (_, v) => {
      value = v
    },
  })
  assert.equal(broken.save(broken.load()), false)
  assert.equal(value, '')
  const limited = new SaveManager({
    getItem: () => value || null,
    setItem: (k, v) => {
      if (k !== SAVE_KEY) throw Error()
      value = v
    },
  })
  const p = limited.load()
  p.xp = 250
  assert.ok(limited.save(p))
  assert.equal(limited.load().xp, 250)
})

test('malformed fractional skin indices cannot crash the home screen', () => {
  const p = migrate(JSON.stringify({ ...fresh(), owned: [0, 1.2], outfit: { skin: 1.2 } }))
  assert.deepEqual(p.owned, [0])
  assert.equal(p.outfit.skin, 0)
})

test('arena includes the last food before deciding the final rank and tied win', () => {
  const g = new GameEngine({ stage: 0, mode: 'arena', seed: 1 })
  g.start()
  g.snake.length = 9
  g.arena!.bots[0].length = 10
  g.food.items = [{ x: g.snake.x, y: g.snake.y, type: 0, phase: 0 }]
  g.time = 180 - 1 / 60
  g.tick()
  assert.equal(g.status, 'ended')
  assert.equal(g.snake.length, 10)
  assert.equal(g.arena!.rank, 1)
  assert.equal(g.won, true)
  assert.equal(g.reason, '长度第 1 名')
  const score = g.score
  g.tick()
  assert.equal(g.score, score)
})

test('arena resolves simultaneous heads fairly, including the shorter opponent and shrink radius', () => {
  for (const [a, b, expectedA, expectedB] of [
    [20, 20, 12, 12],
    [20, 21, 12, 21],
    [21, 20, 21, 12],
  ]) {
    const g = new GameEngine({ stage: 0, mode: 'arena', seed: 1 })
    g.start()
    const bot = g.arena!.bots[0]
    g.snake.length = a
    bot.length = b
    Object.assign(bot, { x: g.snake.x + 8, y: g.snake.y })
    g.tick()
    assert.equal(g.snake.length, expectedA)
    assert.equal(bot.length, expectedB)
  }
  const g = new GameEngine({ stage: 0, mode: 'arena', seed: 1 })
  g.start()
  g.snake.length = 20
  for (let i = 0; i < 3; i++) g.grant('shrink')
  const bot = g.arena!.bots[0]
  bot.length = 20
  Object.assign(bot, { x: g.snake.x + 18, y: g.snake.y })
  // Face the player with the body trailing away, clear of the player's head.
  bot.body = Array.from({ length: bot.length }, (_, i) => ({ x: bot.x + 14 * (i + 1), y: bot.y }))
  bot.bounce(Math.PI)
  g.food.items = []
  g.arena!.tick(g, 0)
  assert.equal(g.snake.length, 20)
  assert.equal(bot.length, 20)
})

test('expired combo is reset in the objective but the personal best is retained', () => {
  const g = new GameEngine({ stage: 0, mode: 'adventure', seed: 1 })
  g.start()
  g.eat(g.food.items[0])
  g.eat(g.food.items[1])
  assert.match(g.goal, /2\/\d+/)
  g.sinceFood = 4
  assert.match(g.goal, /0\/\d+/)
  g.eat(g.food.items[2])
  assert.equal(g.combo, 1)
  assert.equal(g.bestCombo, 2)
})

test('spent revives never occupy another draft and health cannot exceed its skill cap', () => {
  const g = new GameEngine({ stage: 0, mode: 'adventure', seed: 1 })
  g.start()
  g.grant('revive')
  g.hp = 1
  g.damage('test')
  assert.ok(g.revived)
  for (let k = 0; k < 60; k++) {
    g.skills.add(250)
    assert.ok(g.skills.draft(g.revived))
    assert.ok(g.skills.offers.every((s) => s[0] !== 'revive'))
  }
  for (let k = 0; k < 5; k++) g.grant('health')
  assert.equal(g.maxHp, 6)
})

test('fixed ticks reach the expected level and time limits on the exact frame', () => {
  const g = new GameEngine({ stage: 0, mode: 'survival', seed: 44 })
  g.start()
  g.time = 179
  g.snake.hurt = 2
  g.food.items = []
  for (let k = 0; k < 59; k++) g.tick()
  assert.equal(g.status, 'playing')
  g.tick()
  assert.equal(g.time, 180)
  assert.equal(g.status, 'ended')
  assert.equal(g.won, true)
})

test('only chosen skills count, including repeat upgrades and a pending draft on quit', () => {
  const p = fresh()
  const g = new GameEngine({ mode: 'endless', stage: 0, seed: 11 })
  g.time = 20
  g.start()
  g.skills.add(90)
  g.tick()
  g.choose(1)
  g.tick()
  assert.equal(g.status, 'choosing')
  g.finish(false, '主动结算')
  settle(p, g)
  assert.equal(p.daily.picks, 1)
  assert.equal(p.activity.picks, 1)
  const d = new GameEngine({ mode: 'daily', stage: 0, seed: utcDay() })
  d.time = 30
  d.start()
  d.finish(false, '主动结算')
  settle(p, d)
  assert.equal(p.daily.picks, 1)
})

test('the pass indicator only advertises rewards currently claimable without spending', () => {
  const p = fresh()
  assert.equal(hasPassReward(p), false)
  p.seasonXp = 100
  assert.ok(hasPassReward(p))
  assert.ok(claimPass(p, 0, false))
  assert.equal(hasPassReward(p), false)
  p.premium = true
  assert.ok(hasPassReward(p))
  assert.ok(claimPass(p, 0, true))
  assert.equal(hasPassReward(p), false)
})

test('an invalid calendar cannot block rendering the season expiry', () => {
  const p = migrate(JSON.stringify({ ...fresh(), day: 100_000_000 }))
  assert.equal(p.day, 0)
  assert.ok(rollover(p))
  assert.equal(p.day, utcDay())
})
