import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pack4 } from '../src/data/chapters/pack4'
import { adventureSlot, type LevelNumber } from '../src/data/chapters/types'

type Level = (typeof pack4)[LevelNumber<4>]
const numbers = Object.keys(pack4).map(Number) as LevelNumber<4>[]
const levels = numbers.map((n) => pack4[n])
const bosses = [382, 406, 428, 446, 466, 488] as const

// 祭坛也要比较底层路线，避免用 bossAltar 掩盖相邻的重复地形。
function floor(level: Level) {
  return level.kind === 'boss' ? level.terrain.floor : level.terrain
}

function route(level: Level) {
  const { kind, variant } = floor(level)
  return `${kind}/${variant}`
}

function signature(level: Level) {
  return [
    route(level),
    level.ecology.kind,
    level.mutators[0].kind,
    level.mutators[1]?.kind,
    level.objectives,
    level.waves.rhythm,
  ]
}

test('Pack 4 covers all 122 levels and both slots of days 184–244', () => {
  assert.deepEqual(
    numbers,
    Array.from({ length: 122 }, (_, i) => 367 + i),
  )
  for (const [i, n] of numbers.entries()) {
    assert.deepEqual(adventureSlot(n), {
      stage: 366 + i,
      day: 184 + Math.floor(i / 2),
      slot: 1 + (i % 2),
    })
    assert.ok(pack4[n].name.trim(), `level ${n}`)
    assert.equal(pack4[n].seed, 8001 + (n - 1) * 1637)
  }
  assert.equal(new Set(levels.map((level) => level.name)).size, 122)
  assert.equal(new Set(levels.map((level) => level.seed)).size, 122)
})

test('all 15 route variants cycle through regular levels and altar floors in order', () => {
  const expected = [
    'portalRooms/mirror',
    'figureEight/waist',
    'orbitalRings/tangent',
    'starHub/spokes',
    'cometFan/tail',
    'portalRooms/corners',
    'figureEight/overpass',
    'orbitalRings/eccentric',
    'starHub/satellites',
    'cometFan/wings',
    'portalRooms/lobby',
    'figureEight/lobes',
    'orbitalRings/moons',
    'starHub/binary',
    'cometFan/shards',
  ]
  for (const [i, level] of levels.entries()) {
    assert.equal(route(level), expected[i % 15], `level ${numbers[i]}`)
    assert.deepEqual([...floor(level).landmarks].sort(), ['A', 'B', 'C'])
  }
})

// 《镜门星海》§4.4 原表的生态、主词缀、辅助组合每 12 行重复。
test('the sky, main modifier and assist follow the Mirror Gate schedule', () => {
  const effects = [
    'gravity/slingshot/supply',
    'wormhole/returnGate/reprieve',
    'wormhole/slingshot/reprieve',
    'meteors/returnGate/supply',
    'meteors/slingshot/supply',
    'gravity/returnGate/reprieve',
    'gravity/slingshot/reprieve',
    'wormhole/returnGate/supply',
    'wormhole/slingshot/supply',
    'meteors/returnGate/reprieve',
    'meteors/slingshot/reprieve',
    'gravity/returnGate/supply',
  ]
  for (const [i, level] of levels.entries()) {
    const actual = [level.ecology, ...level.mutators].map((effect) => effect.kind).join('/')
    assert.equal(actual, effects[i % effects.length], `level ${numbers[i]}`)
  }
})

test('goal pairs, rhythms and regular star challenges match the eight rows of the mission cycle', () => {
  const link = [
    { goal: 'combo', target: 26 },
    { goal: 'visit', route: ['A', 'C'] },
  ]
  const hunt = [
    { goal: 'kill', enemy: 'charger', target: 22 },
    { goal: 'combo', target: 20 },
  ]
  const loot = [
    { goal: 'treasure', target: 7 },
    { goal: 'kill', target: 24 },
  ]
  const hold = [
    { goal: 'hold', anchor: 'B', seconds: 12 },
    { goal: 'kill', enemy: 'shooter', target: 16 },
  ]
  const schedule = [
    [link, 'ambush', 200, { kind: 'bestCombo', target: 22 }, { kind: 'noSprint' }],
    [hunt, 'drip', 190, { kind: 'maxHits', target: 0 }, { kind: 'bestCombo', target: 26 }],
    [loot, 'escort', 180, { kind: 'treasure', target: 6 }, { kind: 'noSprint' }],
    [hold, 'ambush', 170, { kind: 'maxHits', target: 0 }, { kind: 'bestCombo', target: 30 }],
    [hunt, 'rush', 240, { kind: 'maxHits', target: 2 }, { kind: 'bestCombo', target: 14 }],
    [link, 'escort', 230, { kind: 'maxHits', target: 1 }, { kind: 'treasure', target: 3 }],
    [hold, 'drip', 220, { kind: 'noSprint' }, { kind: 'bestCombo', target: 18 }],
    [loot, 'rush', 210, { kind: 'maxHits', target: 0 }, { kind: 'treasure', target: 4 }],
  ] as const
  for (const [i, level] of levels.entries()) {
    const label = `level ${numbers[i]}`
    const [goals, rhythm, seconds, ...third] = schedule[i % schedule.length]
    const phases = level.kind === 'boss' ? level.leadInObjectives : level.objectives
    assert.deepEqual(phases, [{ mode: 'all', goals }], label)
    assert.equal(level.waves.rhythm, rhythm, label)
    if (level.kind === 'regular') {
      assert.deepEqual(level.stars, { second: { kind: 'finishWithin', seconds }, third }, label)
    }
  }
})

test('adjacent levels never share a route variant or a full gameplay signature', () => {
  for (let i = 1; i < levels.length; i++) {
    const previous = levels[i - 1]
    const current = levels[i]
    const pair = `${numbers[i - 1]}–${numbers[i]}`
    assert.notEqual(route(previous), route(current), pair)
    assert.notDeepEqual(signature(previous), signature(current), pair)
  }
})

test('every six-level window has at least four topologies, three main goals and three rhythms', () => {
  for (let i = 0; i + 6 <= levels.length; i++) {
    const window = levels.slice(i, i + 6)
    const range = `${numbers[i]}–${numbers[i + 5]}`
    const goals = window.map((level) =>
      level.kind === 'boss' ? 'boss' : level.objectives[0].goals[0].goal,
    )
    assert.ok(new Set(window.map((level) => level.terrain.kind)).size >= 4, `topologies ${range}`)
    assert.ok(new Set(window.map((level) => floor(level).kind)).size >= 4, `floors ${range}`)
    assert.ok(new Set(goals).size >= 3, `main goals ${range}`)
    assert.ok(new Set(window.map((level) => level.waves.rhythm)).size >= 3, `rhythms ${range}`)
  }
})

test('the six named bosses have distinct three-phase fights and the planned star challenges', () => {
  assert.deepEqual(
    numbers.filter((n) => pack4[n].kind === 'boss'),
    bosses,
  )
  const names = ['虫洞水母', '镜像双生体', '轨道吞星者', '星门引航者', '彗尾猎王', '群星终局体']
  const fights = bosses.map((n) => pack4[n].boss)
  assert.equal(new Set(fights.map((boss) => boss.summonKinds.join(','))).size, 6)
  for (const phase of [0, 1, 2] as const) {
    assert.equal(new Set(fights.map((boss) => boss.phases[phase]?.warningSec)).size, 6)
    assert.equal(new Set(fights.map((boss) => boss.phases[phase]?.recoverySec)).size, 6)
  }
  for (const [i, n] of bosses.entries()) {
    const { boss, terrain, objectives, ecology, stars } = pack4[n]
    assert.equal(boss.name, names[i])
    assert.equal(terrain.kind, 'bossAltar')
    assert.equal(terrain.refuge, ['outerRing', 'sideBays', 'center', 'diagonal'][i % 4])
    assert.deepEqual(objectives, [{ goal: 'boss', target: 1 }])
    assert.equal(boss.phases.length, 3)
    assert.equal(boss.phases[0].move, ecology.kind === 'meteors' ? 'starfall' : 'blink')
    assert.deepEqual(
      new Set(boss.phases.map((phase) => phase.move)),
      new Set(['blink', 'satellite', 'starfall']),
    )
    for (const phase of boss.phases) {
      assert.ok(phase.warningSec > 0 && phase.recoverySec > 0)
      assert.ok(phase.warningSec + phase.recoverySec < boss.env.bossSkillInterval)
    }
    assert.deepEqual(stars, {
      second: { kind: 'finishWithin', seconds: [180, 180, 170, 170, 180, 170][i] },
      third: [
        { kind: 'maxHits', target: 0 },
        { kind: 'bestCombo', target: [25, 28, 29, 26, 25, 26][i] },
      ],
    })
  }
})

test('each boss has a preview and the next available level reduces wave density', () => {
  function density({ waves }: Level) {
    return waves.waves.reduce((total, wave) => total + wave.enemies.length, 0) / waves.periodSec
  }
  for (const n of bosses) {
    const i = numbers.indexOf(n)
    const { boss } = pack4[n]
    const preview = levels[i - 1].waves
    assert.equal(preview.warningSec, boss.phases[0].warningSec)
    assert.ok(preview.waves[0].enemies.includes(boss.summonKinds[0]))
    if (i + 1 < levels.length) assert.ok(density(levels[i + 1]) < density(pack4[n]), `after ${n}`)
  }
})

test('wave timing and enemy counts allow every kill target within the star time limit', () => {
  for (const [i, level] of levels.entries()) {
    const { waves, ecology, stars } = level
    const label = `level ${numbers[i]}`
    assert.ok(ecology.warningSec + ecology.activeSec < ecology.periodSec, label)
    assert.ok(waves.periodSec > 0 && waves.warningSec > 0, label)
    let last = -1
    for (const wave of waves.waves) {
      assert.ok(
        wave.atSec >= waves.warningSec && wave.atSec > last && wave.atSec < waves.periodSec,
        label,
      )
      assert.ok(wave.enemies.length <= waves.maxAlive, label)
      last = wave.atSec
    }
    const phases = level.kind === 'boss' ? level.leadInObjectives : level.objectives
    assert.equal(stars.second.kind, 'finishWithin')
    const assist = level.mutators[1]
    const period = waves.periodSec + (assist?.kind === 'reprieve' ? assist.quietSec : 0)
    for (const goal of phases[0].goals) {
      if (goal.goal !== 'kill') continue
      let count = 0
      for (const wave of waves.waves) {
        const spawns = Math.max(0, Math.ceil((stars.second.seconds - wave.atSec) / period))
        count +=
          spawns *
          wave.enemies.filter((enemy) => goal.enemy === undefined || enemy === goal.enemy).length
      }
      assert.ok(count >= goal.target, `${label}: ${count} available for ${goal.target} kills`)
    }
  }
})
