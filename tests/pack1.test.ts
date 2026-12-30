import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pack1 } from '../src/data/chapters/pack1'
import {
  adventureSlot,
  type LevelNumber,
  type Objective,
  type StarChallenge,
} from '../src/data/chapters/types'

type Level = (typeof pack1)[keyof typeof pack1]
const levels = Object.values(pack1)
const bossNumbers = [16, 36, 54, 78, 100, 122] as const

function floor(level: Level) {
  return level.kind === 'boss' ? level.terrain.floor : level.terrain
}

function route(level: Level) {
  const { kind, variant } = floor(level)
  return `${kind}/${variant}`
}

function routeObjectives(level: Level) {
  return level.kind === 'boss' ? level.leadInObjectives : level.objectives
}

// 不计关名和种子，防止仅改文案或随机数就被当作新关卡。
function signature(level: Level) {
  return JSON.stringify([
    level.terrain.kind,
    route(level),
    level.ecology.kind,
    ...level.mutators.map((m) => m.kind),
    level.objectives,
    level.waves.rhythm,
  ])
}

test('Pack 1 covers both slots on days 1–61 and the six fixed boss levels', () => {
  const numbers = Object.keys(pack1).map(Number) as LevelNumber<1>[]
  assert.deepEqual(
    numbers,
    Array.from({ length: 122 }, (_, i) => i + 1),
  )
  assert.deepEqual(
    levels.flatMap((l, i) => (l.kind === 'boss' ? [i + 1] : [])),
    bossNumbers,
  )
  assert.equal(new Set(levels.map((l) => l.name.trim())).size, 122)
  numbers.forEach((n, i) => {
    assert.deepEqual(adventureSlot(n), { stage: i, day: Math.floor(i / 2) + 1, slot: (i % 2) + 1 })
    assert.ok(pack1[n].name.trim(), `level ${n}`)
    assert.equal(pack1[n].seed, 8001 + i * 1637, `level ${n}`)
  })
})

test('adjacent levels change both the underlying route and the full content signature', () => {
  for (let i = 1; i < levels.length; i++) {
    const label = `levels ${i} and ${i + 1}`
    assert.notEqual(route(levels[i - 1]), route(levels[i]), label)
    assert.notEqual(signature(levels[i - 1]), signature(levels[i]), label)
  }
  assert.equal(new Set(levels.map(signature)).size, 122)
})

test('every sliding window of six covers 4+ topologies, 3+ primary objectives and 3+ rhythms', () => {
  for (let i = 0; i <= levels.length - 6; i++) {
    const block = levels.slice(i, i + 6)
    const label = `levels ${i + 1}–${i + 6}`
    assert.ok(new Set(block.map((l) => l.terrain.kind)).size >= 4, label)
    assert.ok(new Set(block.map((l) => floor(l).kind)).size >= 4, label)
    const goals = block.map((l) => (l.kind === 'boss' ? 'boss' : l.objectives[0].goals[0].goal))
    assert.ok(new Set(goals).size >= 3, label)
    assert.ok(new Set(block.map((l) => l.waves.rhythm)).size >= 3, label)
  }
})

test('each 15-level route cycle changes the ecology, follow-up objective and rhythm on revisits', () => {
  const previous = new Map<string, Level>()
  for (const [i, level] of levels.entries()) {
    if (i >= 14) assert.equal(new Set(levels.slice(i - 14, i + 1).map(route)).size, 15, level.name)
    const key = route(level)
    const last = previous.get(key)
    if (last) {
      assert.notEqual(last.ecology.kind, level.ecology.kind, level.name)
      assert.notEqual(last.waves.rhythm, level.waves.rhythm, level.name)
      const followUp = (l: Level) => routeObjectives(l).flatMap((phase) => phase.goals)[1]
      assert.notDeepEqual(followUp(last), followUp(level), level.name)
    }
    previous.set(key, level)
  }
})

function objectiveText(o: Objective): string {
  switch (o.goal) {
    case 'combo':
      assert.ok(Number.isInteger(o.target) && o.target > 0)
      return 'combo'
    case 'visit':
      return `visit(${o.route.join('→')})`
    case 'hold':
      return `hold(${o.anchor},${o.seconds}s)`
    case 'kill':
      return o.enemy === undefined ? `kill(${o.target})` : `kill(${o.enemy},${o.target})`
    case 'treasure':
      return `treasure(${o.target})`
    default:
      assert.fail(`unexpected Pack 1 objective: ${o.goal}`)
  }
}

function starText(star: StarChallenge) {
  if (star.kind === 'noSprint') return star.kind
  if (star.kind === 'finishWithin') return `finishWithin ${star.seconds}s`
  return `${star.kind} ${star.target}`
}

// §4.1《甜芽启航》逐关表的独立基准，按各列的最小重复段保存。
const routes = [
  'clearing/fan',
  'cross/elbow',
  'twinIslands/bridge',
  'clover/stem',
  'orchard/alleys',
  'clearing/crescent',
  'cross/fork',
  'twinIslands/ferry',
  'clover/chain',
  'orchard/diamond',
  'clearing/banks',
  'cross/bypass',
  'twinIslands/reef',
  'clover/petals',
  'orchard/terraces',
]
const effects = [
  'nectarBelt honeyGate reprieve',
  'sugarRain fruitTrail supply',
  'sugarRain honeyGate supply',
  'bloom fruitTrail reprieve',
  'bloom honeyGate reprieve',
  'nectarBelt fruitTrail supply',
  'nectarBelt honeyGate supply',
  'sugarRain fruitTrail reprieve',
  'sugarRain honeyGate reprieve',
  'bloom fruitTrail supply',
  'bloom honeyGate supply',
  'nectarBelt fruitTrail reprieve',
]
const encounters = [
  ['combo→treasure(2)', 'pincer', 'finishWithin 230s / maxHits 1 / treasure 3'],
  ['kill(charger,12)+visit(A→C)', 'siege', 'finishWithin 220s / noSprint / bestCombo 18'],
  ['treasure(4)+kill(15)', 'volley', 'finishWithin 210s / maxHits 0 / treasure 4'],
  ['hold(B,8s)+kill(10)', 'pincer', 'finishWithin 200s / bestCombo 22 / noSprint'],
  ['kill(charger,12)+visit(A→C)', 'ambush', 'finishWithin 190s / maxHits 0 / bestCombo 26'],
  ['combo→treasure(2)', 'volley', 'finishWithin 180s / treasure 6 / noSprint'],
  ['hold(B,8s)+kill(10)', 'siege', 'finishWithin 170s / maxHits 0 / bestCombo 30'],
  ['treasure(4)+kill(15)', 'ambush', 'finishWithin 240s / maxHits 2 / bestCombo 14'],
]
const bossRows = [
  ['布丁芽后', 'finishWithin 180s / maxHits 0 / bestCombo 25'],
  ['糖霜藤母', 'finishWithin 160s / maxHits 0 / bestCombo 24'],
  ['蜂蜜守望者', 'finishWithin 160s / maxHits 0 / bestCombo 28'],
  ['果园巨鹿', 'finishWithin 160s / maxHits 0 / bestCombo 24'],
  ['糖心女王', 'finishWithin 180s / maxHits 0 / bestCombo 25'],
  ['春芽年兽', 'finishWithin 170s / maxHits 0 / bestCombo 26'],
]

test('all 122 rows follow the routes, effects, goals, rhythms and stars of 甜芽启航', () => {
  levels.forEach((level, i) => {
    const label = `level ${i + 1} ${level.name}`
    const [goal, rhythm, challenges] = encounters[i % encounters.length]
    assert.equal(route(level), routes[i % routes.length], label)
    assert.equal(
      [level.ecology.kind, ...level.mutators.map((m) => m.kind)].join(' '),
      effects[i % effects.length],
      label,
    )
    assert.equal(level.waves.rhythm, rhythm, label)
    const goals = routeObjectives(level).map((phase) => {
      assert.equal(phase.mode, phase.goals.length === 1 ? 'single' : 'all', label)
      return phase.goals.map(objectiveText).join('+')
    })
    assert.equal(goals.join('→'), goal, label)
    const stars = [level.stars.second, ...level.stars.third].map(starText).join(' / ')
    if (level.kind === 'regular') assert.equal(stars, challenges, label)
    else {
      const [name, bossStars] = bossRows[bossNumbers.findIndex((n) => n === i + 1)]
      assert.equal(level.name, name, label)
      assert.equal(level.boss.name, name, label)
      assert.equal(stars, bossStars, label)
    }
  })
})

function cycleSeconds(level: Level) {
  const assist = level.mutators[1]
  return level.waves.periodSec + (assist?.kind === 'reprieve' ? assist.quietSec : 0)
}

function density(level: Level) {
  return level.waves.waves.flatMap((w) => w.enemies).length / cycleSeconds(level)
}

test('bosses rotate refuges and have distinct three-phase attacks, timings and summons', () => {
  const bosses = bossNumbers.map((n) => pack1[n].boss)
  assert.equal(new Set(bosses.map((b) => b.phases.map((p) => p.move).join())).size, 6)
  assert.equal(new Set(bosses.map((b) => b.phases.map((p) => p.warningSec).join())).size, 6)
  assert.equal(new Set(bosses.map((b) => b.phases.map((p) => p.recoverySec).join())).size, 6)
  assert.equal(new Set(bosses.map((b) => [...b.summonKinds].sort().join())).size, 6)
  bossNumbers.forEach((n, i) => {
    const level = pack1[n]
    const { boss, terrain, name } = level
    assert.equal(terrain.kind, 'bossAltar', name)
    assert.equal(terrain.refuge, ['outerRing', 'sideBays', 'center', 'diagonal'][i % 4], name)
    assert.deepEqual(level.objectives, [{ goal: 'boss', target: 1 }], name)
    assert.equal(boss.arenaRule, 'rotate', name)
    assert.equal(boss.phases.length, 3, name)
    assert.equal(new Set(boss.phases.map((p) => p.move)).size, 3, name)
    assert.ok(
      Object.values(boss.env).every((value) => Number.isFinite(value) && value > 0),
      name,
    )
    for (const phase of boss.phases) {
      assert.ok(phase.warningSec > 0 && phase.recoverySec > 0, name)
      assert.ok(phase.warningSec + phase.recoverySec < boss.env.bossSkillInterval, name)
    }
    const before = levels[n - 2]
    assert.ok(
      before.waves.waves.some((w) => w.enemies.includes(boss.summonKinds[0])),
      name,
    )
    if (n < levels.length) assert.ok(density(levels[n]) < density(level), name)
  })
})

test('routes have three landmarks, cycles allow rest, and missions have enough spawns before the time star', () => {
  levels.forEach((level, i) => {
    const { name, waves, ecology, stars } = level
    const terrain = floor(level)
    assert.deepEqual([...terrain.landmarks].sort(), ['A', 'B', 'C'], name)
    assert.ok(terrain.laneWidthPx > 0 && terrain.obstacleBudget >= 0, name)
    assert.ok(ecology.warningSec > 0 && ecology.activeSec > 0, name)
    assert.ok(ecology.warningSec + ecology.activeSec < ecology.periodSec, name)
    assert.ok(waves.warningSec > 0 && waves.maxAlive > 0, name)
    let earliest = waves.warningSec
    for (const wave of waves.waves) {
      assert.ok(earliest <= wave.atSec && wave.atSec < waves.periodSec, name)
      assert.ok(wave.enemies.length <= waves.maxAlive, name)
      earliest = wave.atSec
    }
    if (i % 2 === 1) assert.ok(density(levels[i - 1]) < density(level), name)
    assert.ok(stars.second.kind === 'finishWithin' && stars.second.seconds > 0, name)
    if (level.kind === 'boss') {
      assert.ok(level.boss.env.bossFallback < stars.second.seconds, name)
      return
    }
    // 保守地只数完整波次，计入 reprieve 额外增加的休息时间。
    const cycles = Math.floor(stars.second.seconds / cycleSeconds(level))
    const enemies = waves.waves.flatMap((w) => w.enemies)
    for (const { goals } of level.objectives) {
      for (const goal of goals) {
        if (goal.goal !== 'kill') continue
        const matches = enemies.filter((enemy) => goal.enemy === undefined || goal.enemy === enemy)
        assert.ok(matches.length * cycles >= goal.target, name)
      }
    }
  })
})
