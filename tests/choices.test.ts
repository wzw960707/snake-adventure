import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MAX_SKILL_RANK, skills, type Key } from '../src/data/skills'
import { GameEngine } from '../src/engine/GameEngine'
import { SkillManager } from '../src/engine/SkillManager'
import { Random } from '../src/engine/core'
import { choices } from '../src/ui/views'

const game = () => new GameEngine({ mode: 'endless', stage: 0, seed: 342 })
const keys = (m: SkillManager) => m.offers.map(([k]) => k)
const keepOnly = (m: SkillManager, allowed: Key[]) => {
  for (const [k] of skills) if (!allowed.includes(k)) m.levels[k] = MAX_SKILL_RANK
}

test('two free rerolls yield nine distinct skills and failed attempts cost nothing', () => {
  const m = new SkillManager(new Random(7))
  assert.equal(m.reroll(), false)
  assert.equal(m.rerolls, 2)
  m.add(m.next)
  assert.ok(m.draft())
  const shown = keys(m)
  for (const left of [1, 0]) {
    assert.ok(m.canReroll())
    assert.ok(m.reroll())
    assert.equal(m.rerolls, left)
    shown.push(...keys(m))
  }
  assert.equal(new Set(shown).size, 9)
  const last = m.offers
  assert.equal(m.canReroll(), false)
  assert.equal(m.reroll(), false)
  assert.equal(m.rerolls, 0)
  assert.equal(m.offers, last)
  assert.equal(m.level, 2)
  assert.equal(m.xp, 0)
})

test('rerolls still weight missing synergy partners ahead of ordinary skills and upgrades', () => {
  const rng = new Random(7)
  const m = new SkillManager(rng)
  m.gain('poison')
  assert.equal(m.synergyWeight('fire'), 3.2)
  assert.equal(m.synergyWeight('poison'), 1.35)
  assert.equal(m.synergyWeight('chain'), 1)
  // Draw from the end first. At 8% the next draw lands in fire's expanded
  // interval, beyond the first card's reach under uniform sampling.
  rng.next = () => 0.99
  m.add(m.next)
  assert.ok(m.draft())
  rng.next = () => 0.08
  assert.ok(m.reroll())
  assert.equal(keys(m)[0], 'fire')
  m.gain('fire')
  assert.equal(m.synergyWeight('fire'), 1.35)
  assert.equal(m.pendingSynergy('poison'), undefined)
})

test('small pools use every available replacement and never charge for just reordering cards', () => {
  for (const count of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const m = new SkillManager(new Random(42))
    keepOnly(
      m,
      skills.slice(0, count).map(([k]) => k),
    )
    m.add(m.next)
    assert.ok(m.draft())
    const before = keys(m)
    assert.equal(m.canReroll(), count > 3)
    assert.equal(m.reroll(), count > 3)
    if (count <= 3) {
      assert.deepEqual(keys(m), before)
      assert.equal(m.rerolls, 2)
    } else {
      assert.equal(new Set(keys(m)).size, 3)
      assert.equal(new Set([...before, ...keys(m)]).size, Math.min(count, 6))
      const seen = [...before, ...keys(m)]
      assert.ok(m.reroll())
      assert.equal(new Set([...seen, ...keys(m)]).size, count)
    }
  }
})

test('refresh respects arena, banned groups and spent revives, even with few skills left', () => {
  const arena = new GameEngine({ mode: 'arena', stage: 0, seed: 42 })
  arena.skills.banned = 2
  arena.start()
  arena.skills.add(arena.skills.next)
  arena.tick()
  const shown = keys(arena.skills)
  for (let i = 0; i < 2; i++) {
    assert.ok(arena.reroll())
    shown.push(...keys(arena.skills))
  }
  assert.deepEqual(new Set(shown), new Set(['shrink', 'clone', 'rage', 'eat', 'rain', 'dash', 'prism']))

  const g = game()
  g.revived = true
  keepOnly(g.skills, ['revive', 'chain', 'fire', 'thorn', 'seed'])
  g.start()
  g.skills.add(g.skills.next)
  g.tick()
  const first = keys(g.skills)
  assert.ok(g.reroll())
  assert.deepEqual(new Set([...first, ...keys(g.skills)]), new Set(['chain', 'fire', 'thorn', 'seed']))
  const remaining = first.find((k) => !keys(g.skills).includes(k))!
  g.skills.levels[remaining] = MAX_SKILL_RANK
  assert.equal(g.canReroll(), false)
  assert.equal(g.reroll(), false)
  assert.equal(g.skills.rerolls, 1)
  assert.match(choices(g), /data-action="reroll"[^>]*disabled/)
})

test('only an open draft can reroll, pause preserves it and only choosing resumes play', () => {
  const g = game()
  const m = g.skills
  assert.equal(g.reroll(), false)
  g.start()
  assert.equal(g.reroll(), false)
  m.add(90)
  g.tick()
  assert.equal(g.status, 'choosing')
  const time = g.time
  assert.ok(g.canReroll())
  assert.ok(g.reroll())
  const batch = keys(m)
  g.tick()
  assert.equal(g.time, time)
  assert.equal(g.status, 'choosing')
  assert.equal(g.picks, 0)
  assert.deepEqual(m.levels, {})
  assert.equal(m.xp, 54)
  g.pause()
  assert.equal(g.status, 'paused')
  assert.equal(g.canReroll(), false)
  assert.equal(g.reroll(), false)
  g.choose(1)
  g.start()
  assert.equal(g.status, 'choosing')
  assert.deepEqual(keys(m), batch)
  g.choose(1)
  assert.equal(g.status, 'playing')
  assert.equal(g.picks, 1)
  assert.equal(m.rank(batch[1]), 1)
  assert.deepEqual(m.offers, [])
  g.tick()
  assert.equal(g.status, 'choosing')
  assert.equal(m.rerolls, 1)
  g.finish(false, '主动结算')
  assert.equal(g.reroll(), false)
  assert.equal(m.rerolls, 1)
  assert.equal(game().skills.rerolls, 2)
})

test('cards preview the new rank and only highlight synergies that choosing would activate', () => {
  const g = game()
  g.grant('freeze')
  g.grant('fire')
  g.grant('poison')
  g.grant('poison')
  g.status = 'choosing'
  g.skills.offers = skills.filter(([k]) => k === 'chain' || k === 'poison' || k === 'fire')
  const html = choices(g)
  assert.match(html, /新获得 · Lv\.1/)
  assert.match(html, /Lv\.1 → Lv\.2/)
  assert.match(html, /Lv\.2 → Lv\.3 满级/)
  assert.match(html, /攻击/)
  assert.match(html, /可触发羁绊：极寒电弧/)
  assert.doesNotMatch(html, /炽焰毒雾/)
  g.choose(keys(g.skills).indexOf('chain'))
  assert.equal(g.notice, '羁绊激活 · 极寒电弧')
})
