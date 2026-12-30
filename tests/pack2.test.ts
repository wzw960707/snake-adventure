import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pack2 } from '../src/data/chapters/pack2'
import {
  adventureSlot,
  CHAPTERS,
  type AdventureLevel,
  type LevelNumber,
  type Objective,
  type RegularLevel,
} from '../src/data/chapters/types'
import { worldEnvs } from '../src/data/worlds'

type Level = AdventureLevel<2>
const stages: Level[] = Object.values(pack2)
const bosses = [140, 162, 182, 204, 222, 244] as const

function floor(level: Level) {
  return level.kind === 'boss' ? level.terrain.floor : level.terrain
}

function variant(level: Level) {
  const route = floor(level)
  return route.kind + '/' + route.variant
}

function signature(level: Level) {
  return JSON.stringify([
    variant(level),
    level.ecology.kind,
    level.mutators.map((m) => m.kind),
    level.objectives,
    level.waves.rhythm,
  ])
}

test('Pack 2 完整覆盖第 123–244 关和第 62–122 天的两个槽位', () => {
  const ids = Object.keys(pack2).map((n) => Number(n) as LevelNumber<2>)
  assert.deepEqual(
    ids,
    Array.from({ length: 122 }, (_, i) => 123 + i),
  )
  assert.deepEqual(CHAPTERS[2].days, [62, 122])
  assert.equal(new Set(stages.map((level) => level.name)).size, 122)
  for (const [i, id] of ids.entries()) {
    assert.deepEqual(adventureSlot(id), {
      stage: 122 + i,
      day: 62 + Math.floor(i / 2),
      slot: 1 + (i % 2),
    })
    assert.equal(pack2[id].seed, 8001 + (id - 1) * 1637)
    assert.ok(pack2[id].name.trim())
  }
})

test('Pack 2 仅在指定六关使用首领祭坛和单独的击败首领目标', () => {
  assert.deepEqual(CHAPTERS[2].bosses, bosses)
  assert.deepEqual(
    stages.flatMap((level, i) => (level.kind === 'boss' ? [123 + i] : [])),
    bosses,
  )
  for (const [i, level] of stages.entries()) {
    if (level.kind === 'boss') {
      assert.equal(level.terrain.kind, 'bossAltar')
      assert.equal(level.boss.name, level.name)
      assert.deepEqual(level.objectives, [{ goal: 'boss', target: 1 }])
    } else {
      assert.equal(level.boss, undefined)
      assert.ok(level.objectives.length > 0, String(123 + i))
    }
  }
})

test('六场首领战的预演路线、避难区、换招和支援池与阶段设计一致', () => {
  const expected = [
    ['雪橇卫士', 'merge', 'sideBays', 50, ['iceLance', 'frostNova'], 'summon', [0]],
    ['雪线信使', 'cut', 'diagonal', 54, ['avalanche', 'iceLance'], 'rotate', [1, 0]],
    ['棱镜城主', 'offset', 'center', 58, ['frostNova', 'avalanche'], 'invert', [2]],
    ['浮冰领航员', 'raft', 'outerRing', 62, ['iceLance', 'avalanche'], 'collapse', [0, 1]],
    ['绳桥猎手', 'ladder', 'center', 66, ['avalanche', 'frostNova'], 'split', [2, 0]],
    ['冰晶雪怪', 'slalom', 'diagonal', 71, ['frostNova', 'iceLance', 'avalanche'], 'overload', [1, 2]],
  ] as const
  for (const [i, id] of bosses.entries()) {
    const { boss, terrain, mutators } = pack2[id]
    const [name, route, refuge, bossHp, moves, rule, summons] = expected[i]
    assert.equal(terrain.floor.variant, route)
    assert.equal(terrain.refuge, refuge)
    assert.equal(mutators[1]?.kind, 'reprieve')
    assert.deepEqual(boss, {
      id: 'frostColossus',
      name,
      env: { ...worldEnvs[1], bossHp },
      phases: moves.map((move, j) => ({
        move,
        warningSec: 2,
        recoverySec: j === moves.length - 1 ? 1.5 : 2,
      })),
      arenaRule: rule,
      summonKinds: summons,
    })
    const practice = stages[id - 123 - 4]
    assert.equal(practice.kind, 'regular')
    assert.equal(practice.terrain.kind, terrain.floor.kind)
    assert.notEqual(practice.terrain.variant, route)
    const next = stages[id - 123 + 1]
    if (next) {
      assert.equal(next.mutators[1]?.kind, 'supply')
      assert.ok(!highPressure(next))
    }
  }
})

function highPressure(level: Level) {
  return ['ambush', 'rush', 'siege'].includes(level.waves.rhythm)
}

test('Pack 2 覆盖全部 15 条路线，相邻关卡不复用底图变体或内容签名', () => {
  assert.equal(new Set(stages.map(variant)).size, 15)
  const ice = new Set(['iceChutes', 'floes'])
  for (let i = 1; i < stages.length; i++) {
    const pair = `${122 + i} → ${123 + i}`
    const prev = stages[i - 1]
    const current = stages[i]
    assert.notEqual(variant(current), variant(prev), pair)
    assert.notEqual(signature(current), signature(prev), pair)
    assert.ok(!(ice.has(floor(prev).kind) && ice.has(floor(current).kind)), pair)
    assert.ok(!(highPressure(prev) && highPressure(current)), pair)
  }
})

test('Pack 2 任意连续 6 关至少有 4 种拓扑', () => {
  for (let i = 0; i <= stages.length - 6; i++) {
    const topologies = new Set(stages.slice(i, i + 6).map((level) => level.terrain.kind))
    assert.ok(topologies.size >= 4, `第 ${123 + i}–${128 + i} 关仅有 ${[...topologies]}`)
  }
})

// 忽略阈值、指定兵种和地标，段内条件排序，段间保持先后关系。
function structure(level: Level) {
  if (level.kind === 'boss') return 'boss'
  return level.objectives.map((p) => [p.mode, ...p.goals.map((g) => g.goal).sort()].join(':')).join('→')
}

test('忽略数值和路线变体后，关卡和普通关的目标搭配仍各自唯一', () => {
  const layouts = stages.map((level) =>
    [floor(level).kind, level.ecology.kind, level.mutators[0].kind, level.waves.rhythm].join('/'),
  )
  const regular = stages.filter((level) => level.kind === 'regular')
  assert.equal(new Set(layouts).size, 122)
  assert.equal(
    new Set(regular.map((level) => [structure(level), level.waves.rhythm].join('/'))).size,
    116,
  )
  assert.equal(
    new Set(regular.map((level) => [structure(level), level.terrain.kind].join('/'))).size,
    116,
  )
})

test('短窗口轮换路线、主词缀、起手目标和波型，每 14 关覆盖完整冰原机制', () => {
  const rows = stages.map((level) => ({
    family: floor(level).kind,
    variant: variant(level),
    ecology: level.ecology.kind,
    main: level.mutators[0].kind,
    first: level.kind === 'boss' ? 'boss' : level.objectives[0].goals[0].goal,
    rhythm: level.waves.rhythm,
    structure: structure(level),
  }))
  function check(field: keyof (typeof rows)[number], length: number, min = length) {
    for (let i = 0; i <= rows.length - length; i++) {
      const values = new Set(rows.slice(i, i + length).map((row) => row[field]))
      assert.ok(values.size >= min, `第 ${123 + i}–${122 + i + length} 关 ${field} 仅有 ${[...values]}`)
    }
  }
  check('family', 3)
  check('variant', 9)
  check('ecology', 2)
  check('main', 3)
  check('first', 3)
  check('rhythm', 4)
  check('structure', 13)
  check('family', 14, 4)
  check('ecology', 14, 3)
  check('main', 14, 4)
  check('first', 14, 6)
  check('rhythm', 14, 6)
})

test('第 123 关承接前包首领后的补给，首场练习关同时练习刹车和夹击', () => {
  const start = pack2[123]
  // 第 122 关以接棒结束，第 245 关以点射开始。
  assert.notEqual(start.waves.rhythm, 'relay')
  assert.notEqual(pack2[244].waves.rhythm, 'volley')
  assert.deepEqual(start.mutators, [
    { kind: 'snowBridge', openSec: 7 },
    { kind: 'supply', everySec: 18 },
  ])
  assert.deepEqual(start.objectives, [
    { mode: 'single', goals: [{ goal: 'kill', target: 8 }] },
    { mode: 'single', goals: [{ goal: 'combo', target: 10 }] },
  ])
  assert.deepEqual(start.stars, {
    second: { kind: 'minHp', target: 2 },
    third: [
      { kind: 'maxHits', target: 0 },
      { kind: 'finishWithin', seconds: 300 },
    ],
  })
  const practice = pack2[136]
  assert.deepEqual(practice.mutators, [{ kind: 'brakePad', radiusPx: 88 }])
  assert.equal(practice.waves.rhythm, 'pincer')
  assert.deepEqual(practice.waves.waves.slice(0, 2), [
    { atSec: 4, entry: 'west', enemies: [0] },
    { atSec: 4, entry: 'east', enemies: [0] },
  ])
})

test('地标齐全，生态和波次均留有预警且所有敌人按时入场', () => {
  assert.equal(new Set(stages.map((level) => level.waves.rhythm)).size, 8)
  for (const [i, level] of stages.entries()) {
    const id = String(123 + i)
    const terrain = floor(level)
    assert.deepEqual(terrain.landmarks, ['A', 'B', 'C'], id)
    assert.equal(terrain.laneWidthPx, 120, id)
    assert.equal(terrain.obstacleBudget, 4, id)
    const { warningSec, activeSec, periodSec } = level.ecology
    assert.ok(warningSec > 0 && activeSec > 0 && warningSec + activeSec < periodSec, id)
    const plan = level.waves
    let previous = plan.warningSec
    assert.ok(previous > 0 && plan.waves.length > 0, id)
    for (const wave of plan.waves) {
      assert.ok(previous <= wave.atSec && wave.atSec < plan.periodSec, id)
      assert.ok(wave.enemies.length > 0 && wave.enemies.length <= plan.maxAlive, id)
      previous = wave.atSec
    }
  }
})

// 只估算等待下界。假定即时击杀腾出名额，切段后仅使用本段开始后的新出怪。
function earliestFinish(level: RegularLevel<2>, deadline: number) {
  const { waves, periodSec } = level.waves
  const assist = level.mutators[1]
  const cycle = periodSec + (assist?.kind === 'reprieve' ? assist.quietSec : 0)
  const spawns = Array.from({ length: Math.ceil(deadline / cycle) }, (_, i) =>
    waves.flatMap((w) => w.enemies.map((enemy) => ({ at: i * cycle + w.atSec, enemy }))),
  ).flat()
  let start = 0
  function earliest(goal: Objective) {
    if (goal.goal === 'hold') return start + goal.seconds
    if (goal.goal === 'time') return start + goal.target
    if (goal.goal === 'kill') {
      const available = spawns.filter(
        (s) => s.at > start && (goal.enemy === undefined || goal.enemy === s.enemy),
      )
      return available[goal.target - 1]?.at ?? Infinity
    }
    return start
  }
  for (const phase of level.objectives) {
    const times = phase.goals.map(earliest)
    start = phase.mode === 'any' ? Math.min(...times) : Math.max(...times)
  }
  return start
}

test('普通关的指定兵种有来源，强制时长和刷怪等待不超过通关或加星时限', () => {
  for (const [i, level] of stages.entries()) {
    if (level.kind === 'boss') continue
    const id = String(123 + i)
    const enemies = level.waves.waves.flatMap((wave) => wave.enemies)
    for (const { goals } of level.objectives) {
      for (const goal of goals) {
        if (goal.goal === 'kill' && goal.enemy !== undefined) assert.ok(enemies.includes(goal.enemy), id)
      }
    }
    const challenges = [level.stars.second, ...level.stars.third]
    const limits = challenges.flatMap((s) => (s.kind === 'finishWithin' ? [s.seconds] : []))
    const deadline = Math.min(480, ...limits)
    assert.ok(earliestFinish(level, deadline) < deadline, id)
  }
})
