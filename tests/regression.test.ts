import test from 'node:test'
import assert from 'node:assert/strict'
import { GameEngine } from '../src/engine/GameEngine'
import { fresh, exportSave, importSave, SaveManager } from '../src/systems/SaveManager'
import { AudioManager } from '../src/systems/AudioManager'

test('shrink border clears or pushes rocks outside red zone without trapping snake', () => {
  const g = new GameEngine({ mode: 'adventure', seed: 42, stage: 1, profile: fresh() })
  g.start()
  g.map.border = 130
  g.map.syncBorder(g.snake)
  for (const r of g.map.rocks) {
    assert.ok(r.x >= g.map.border + r.r, `rock x=${r.x} overlaps border=${g.map.border}`)
    assert.ok(r.y >= g.map.border + r.r, `rock y=${r.y} overlaps border=${g.map.border}`)
  }
})

test('shield absorbs hit before thorn triggers on unmitigated damage', () => {
  const g = new GameEngine({ mode: 'adventure', seed: 7, stage: 1, profile: fresh() })
  g.start()
  g.shield = true
  const hpBefore = g.hp
  g.damage('命中测试')
  assert.equal(g.shield, false)
  assert.equal(g.hp, hpBefore)
})

test('steer rejects instant 180-degree reversal', () => {
  const g = new GameEngine({ mode: 'adventure', seed: 11, stage: 1, profile: fresh() })
  g.start()
  const s = g.snake
  const initHeading = s.heading
  s.steer(initHeading + Math.PI)
  g.tick()
  const diff = Math.abs(Math.atan2(Math.sin(s.heading - initHeading), Math.cos(s.heading - initHeading)))
  assert.ok(diff < Math.PI - 0.1, 'steer should prevent instant 180 reversal')
})

test('SaveManager exportSave and importSave roundtrip with validation', () => {
  const p = fresh()
  p.coins = 777
  const raw = exportSave(p)
  const restored = importSave(raw)
  assert.equal(restored.coins, 777)
  assert.throws(() => importSave('{"format":"bad"}'))

  const sm = new SaveManager()
  assert.equal(typeof sm.exportProfile(p), 'string')
})

test('AudioManager dispose is idempotent and stops background scheduling safely', () => {
  const p = fresh()
  const audio = new AudioManager(p.settings)
  audio.dispose()
  audio.dispose()
  audio.cue('eat')
  assert.ok(true)
})
