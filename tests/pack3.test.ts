import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pack3 } from '../src/data/chapters/pack3'
import {
  adventureSlot,
  type AdventureLevel,
  type LevelNumber,
  type RegularLevel,
  type StarChallenge,
} from '../src/data/chapters/types'

type Level = AdventureLevel<3>
const numbers = Object.keys(pack3).map(Number) as LevelNumber<3>[]
const levels: Level[] = numbers.map((n) => pack3[n])
const bossNumbers = [264, 280, 304, 322, 344, 366] as const

function floor(level: Level) {
  return level.kind === 'boss' ? level.terrain.floor : level.terrain
}

function route(level: Level) {
  const { kind, variant } = floor(level)
  return `${kind}/${variant}`
}

function signature(level: Level) {
  return JSON.stringify([
    level.terrain.kind,
    route(level),
    level.ecology.kind,
    level.mutators[0].kind,
    level.mutators[1]?.kind,
    level.objectives,
    level.waves.rhythm,
  ])
}

// reprieve 在每轮结束后插入额外的无兵窗口。
function cycleSeconds(level: Level) {
  const assist = level.mutators[1]
  return level.waves.periodSec + (assist?.kind === 'reprieve' ? assist.quietSec : 0)
}

test('Pack 3 covers levels 245–366 and both slots on each of days 123–183', () => {
  assert.deepEqual(
    numbers,
    Array.from({ length: 122 }, (_, i) => 245 + i),
  )
  assert.equal(new Set(levels.map((level) => level.name)).size, 122)
  assert.equal(new Set(levels.map((level) => level.seed)).size, 122)
  for (const [i, n] of numbers.entries()) {
    assert.deepEqual(adventureSlot(n), {
      stage: 244 + i,
      day: 123 + Math.floor(i / 2),
      slot: 1 + (i % 2),
    })
    assert.ok(pack3[n].name.trim(), `关卡 ${n} 缺少名称`)
    assert.equal(pack3[n].seed, 8001 + (n - 1) * 1637)
  }
})

test('only the six designated levels use an altar and a boss objective', () => {
  assert.deepEqual(
    numbers.filter((n) => pack3[n].kind === 'boss'),
    bossNumbers,
  )
  for (const level of levels) {
    if (level.kind === 'boss') {
      assert.equal(level.terrain.kind, 'bossAltar')
      assert.deepEqual(level.objectives, [{ goal: 'boss', target: 1 }])
      assert.equal(level.boss.name, level.name)
    } else {
      assert.equal(level.boss, undefined)
      assert.notEqual(level.terrain.kind, 'bossAltar')
      assert.ok(level.objectives.length > 0)
    }
  }
})

test('adjacent levels change both the underlying route and the content signature', () => {
  for (let i = 1; i < levels.length; i++) {
    const pair = `${numbers[i - 1]} → ${numbers[i]}`
    assert.notEqual(route(levels[i - 1]), route(levels[i]), pair)
    assert.notEqual(signature(levels[i - 1]), signature(levels[i]), pair)
  }
})

test('every rolling six levels cover four topologies, three primary goals and three rhythms', () => {
  for (let i = 0; i + 6 <= levels.length; i++) {
    const window = levels.slice(i, i + 6)
    const range = `${numbers[i]}–${numbers[i + 5]}`
    const goals = window.map((l) => (l.kind === 'boss' ? 'boss' : l.objectives[0].goals[0].goal))
    assert.ok(new Set(window.map((l) => l.terrain.kind)).size >= 4, `${range} 拓扑不足`)
    assert.ok(new Set(window.map((l) => floor(l).kind)).size >= 4, `${range} 基础拓扑不足`)
    assert.ok(new Set(goals).size >= 3, `${range} 目标不足`)
    assert.ok(new Set(window.map((l) => l.waves.rhythm)).size >= 3, `${range} 节奏不足`)
  }
})

test('the 15-route cycle includes altar floors and changes the encounter on every return', () => {
  const routes = [
    'diagonalCanyon/saddle',
    'bunker/pillars',
    'caldera/rim',
    'lavaDelta/tributaries',
    'foundry/forge',
    'diagonalCanyon/fault',
    'bunker/pockets',
    'caldera/crater',
    'lavaDelta/levee',
    'foundry/chimneys',
    'diagonalCanyon/scree',
    'bunker/baffles',
    'caldera/tongues',
    'lavaDelta/estuary',
    'foundry/kilns',
  ]
  for (const [i, level] of levels.entries()) {
    const label = String(numbers[i])
    assert.equal(route(level), routes[i % 15], label)
    assert.deepEqual([...floor(level).landmarks].sort(), ['A', 'B', 'C'], label)
    assert.ok(floor(level).laneWidthPx > 0 && floor(level).obstacleBudget > 0, label)
    if (i < 15) continue
    const previous = levels[i - 15]
    assert.notEqual(level.ecology.kind, previous.ecology.kind, label)
    assert.notEqual(level.waves.rhythm, previous.waves.rhythm, label)
    assert.notDeepEqual(level.objectives, previous.objectives, label)
  }
})

function challenge(star: StarChallenge) {
  if (star.kind === 'noSprint') return star.kind
  return star.kind + ' ' + (star.kind === 'finishWithin' ? star.seconds + 's' : star.target)
}

function goals(level: RegularLevel<3>) {
  return level.objectives
    .map(({ mode, goals }) => {
      assert.equal(mode, goals.length === 1 ? 'single' : 'all')
      return goals
        .map((g) => {
          assert.ok('target' in g)
          const enemy = g.goal === 'kill' && g.enemy !== undefined ? g.enemy + ',' : ''
          return `${g.goal}(${enemy}${g.target})`
        })
        .join('+')
    })
    .join('→')
}

test('熔脉断层 matches the ecology, modifiers, objectives, rhythms and star conditions in §4.3', () => {
  const climates = ['lavaTide', 'eruption', 'eruption', 'steam', 'steam', 'lavaTide']
  const assists = ['reprieve', 'supply', 'supply', 'reprieve']
  const patterns = [
    ['eat(58)→time(170)', 'siege', 'finishWithin 210s / maxHits 0 / treasure 4'],
    ['treasure(6)+kill(charger,20)', 'drip', 'finishWithin 200s / bestCombo 22 / noSprint'],
    ['kill(17)→reachGates(3)', 'rush', 'finishWithin 190s / maxHits 0 / bestCombo 26'],
    ['kill(sniper,12)+combo(22)', 'siege', 'finishWithin 180s / treasure 6 / noSprint'],
    ['treasure(6)+kill(charger,20)', 'relay', 'finishWithin 170s / maxHits 0 / bestCombo 30'],
    ['eat(58)→time(170)', 'rush', 'finishWithin 240s / maxHits 2 / bestCombo 14'],
    ['kill(sniper,12)+combo(22)', 'drip', 'finishWithin 230s / maxHits 1 / treasure 3'],
    ['kill(17)→reachGates(3)', 'relay', 'finishWithin 220s / noSprint / bestCombo 18'],
  ]
  for (const [i, level] of levels.entries()) {
    const label = String(numbers[i])
    const [objectives, rhythm, stars] = patterns[i % 8]
    assert.equal(level.ecology.kind, climates[i % 6], label)
    assert.equal(level.mutators[0].kind, i % 2 ? 'heatSink' : 'aftershock', label)
    assert.equal(level.mutators[1]?.kind, assists[i % 4], label)
    assert.equal(level.waves.rhythm, rhythm, label)
    if (level.kind === 'boss') continue
    assert.equal(goals(level), objectives, label)
    assert.equal([level.stars.second, ...level.stars.third].map(challenge).join(' / '), stars, label)
  }
})

test('six distinct three-phase bosses rotate refuges, with a rehearsal and a quieter exit', () => {
  const names = ['熔脉霸主', '灰烬门神', '蒸汽巨钳', '断层炎龙', '炉心审判官', '夏至火山王']
  const limits = [170, 160, 160, 160, 180, 170]
  const combos = [29, 24, 27, 24, 25, 26]
  const bosses = bossNumbers.map((n) => pack3[n].boss)
  assert.equal(new Set(bosses.map((b) => b.summonKinds.join(','))).size, 6)
  assert.equal(new Set(bosses.map((b) => b.phases.map((p) => p.move).join(','))).size, 6)
  const phases = bosses.flatMap((b) => b.phases)
  assert.equal(new Set(phases.map((p) => p.warningSec)).size, 18)
  assert.equal(new Set(phases.map((p) => p.recoverySec)).size, 18)

  const density = (l: Level) => l.waves.waves.flatMap((w) => w.enemies).length / cycleSeconds(l)
  for (const [i, n] of bossNumbers.entries()) {
    const level = pack3[n]
    const { boss, stars, terrain } = level
    assert.equal(boss.id, 'cinderBehemoth')
    assert.equal(boss.name, names[i])
    assert.ok(Object.values(boss.env).every((value) => Number.isFinite(value) && value > 0))
    assert.equal(boss.arenaRule, 'rotate')
    assert.equal(terrain.refuge, ['outerRing', 'sideBays', 'center', 'diagonal'][i % 4])
    assert.deepEqual(stars.second, { kind: 'finishWithin', seconds: limits[i] })
    assert.deepEqual(stars.third, [
      { kind: 'maxHits', target: 0 },
      { kind: 'bestCombo', target: combos[i] },
    ])
    assert.deepEqual(boss.phases.map((p) => p.move).sort(), ['cinderWall', 'lavaSlam', 'magmaMark'])
    for (const phase of boss.phases) {
      assert.ok(phase.warningSec > 0 && phase.recoverySec > 0)
      assert.ok(phase.warningSec + phase.recoverySec < boss.env.bossSkillInterval)
    }
    const index = numbers.indexOf(n)
    assert.equal(levels[index - 1].waves.warningSec, boss.phases[0].warningSec)
    const next = levels[index + 1]
    if (next) {
      assert.notEqual(floor(next).kind, terrain.floor.kind)
      assert.ok(density(next) < density(level), `${n} 关后应降低出怪密度`)
      assert.ok(next.waves.maxAlive < level.waves.maxAlive)
    }
  }
})

test('wave formations keep the core enemies and attack order of each rhythm', () => {
  for (const { name, waves } of levels) {
    const enemies = waves.waves.flatMap((w) => w.enemies)
    switch (waves.rhythm) {
      case 'siege':
        assert.deepEqual(waves.waves[0].enemies, ['warden', 'sniper'], name)
        break
      case 'drip':
        assert.equal(enemies.filter((kind) => kind === 'grazer').length, 3, name)
        break
      case 'rush':
        assert.deepEqual(enemies, ['charger', 'charger', 'charger'], name)
        break
      case 'relay':
        assert.deepEqual(
          waves.waves.map((w) => w.enemies[0]),
          ['grazer', 'sniper', 'charger'],
          name,
        )
        break
      default:
        assert.fail(`${name} 的波次节奏不在熔脉断层表中`)
    }
  }
})

test('every wave is telegraphed and offers enough enemies before the time challenge expires', () => {
  for (const level of levels) {
    const { ecology, waves, stars, name } = level
    assert.ok(ecology.warningSec > 0 && ecology.activeSec > 0, name)
    assert.ok(ecology.warningSec + ecology.activeSec < ecology.periodSec, name)
    assert.ok(waves.warningSec > 0 && waves.waves.length > 0, name)
    const period = cycleSeconds(level)
    assert.ok(Number.isFinite(period) && period >= waves.periodSec, name)
    let last = 0
    for (const w of waves.waves) {
      assert.ok(w.atSec >= last && w.atSec >= waves.warningSec && w.atSec < waves.periodSec, name)
      assert.ok(w.enemies.length > 0 && w.enemies.length <= waves.maxAlive, name)
      last = w.atSec
    }
    assert.ok(stars.second.kind === 'finishWithin')
    const limit = stars.second.seconds
    if (level.kind === 'boss') {
      assert.ok(level.boss.env.bossFallback < limit, name)
      continue
    }
    for (const goal of level.objectives.flatMap((p) => p.goals)) {
      if (goal.goal === 'time') assert.ok(goal.target < limit, name)
      if (goal.goal !== 'kill') continue
      let available = 0
      for (let start = 0; start < limit; start += period) {
        for (const w of waves.waves) {
          if (start + w.atSec >= limit) break
          available += w.enemies.filter((kind) => goal.enemy === undefined || kind === goal.enemy).length
        }
      }
      assert.ok(available >= goal.target, `${name} 只能刷出 ${available} 个目标敌人`)
    }
  }
})
