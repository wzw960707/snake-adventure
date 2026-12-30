import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pack6 } from '../src/data/chapters/pack6'
import {
  adventureSlot,
  CHAPTERS,
  type AdventureLevel,
  type LevelNumber,
} from '../src/data/chapters/types'

type Level = AdventureLevel<6>
const numbers = Object.keys(pack6).map(Number) as LevelNumber<6>[]
const levels = numbers.map((n) => pack6[n])
const bosses = [
  [626, '电弧执政官', 'outerRing', 170, 26],
  [646, '黑曜时钟神', 'sideBays', 180, 25],
  [670, '陨星龙', 'center', 180, 28],
  [688, '过载审判机', 'diagonal', 180, 25],
  [710, '天穹双核', 'outerRing', 170, 26],
  [730, '年度终焉王', 'sideBays', 180, 25],
] as const

function floor({ terrain }: Level) {
  return terrain.kind === 'bossAltar' ? terrain.floor : terrain
}

function route(level: Level) {
  const { kind, variant } = floor(level)
  return `${kind}/${variant}`
}

// 去掉种子、关名、星级与难度参数，防止仅改数值或用祭坛外壳掩盖重复。
function signature(level: Level) {
  return JSON.stringify([
    level.terrain.kind,
    route(level),
    level.ecology.kind,
    level.mutators[0].kind,
    level.mutators[1]?.kind,
    level.kind === 'boss' ? level.leadInObjectives : undefined,
    level.objectives,
    level.waves.rhythm,
  ])
}

test('Pack 6 连续覆盖 610–730，含跨包的 305 日下半关和其后 60 个完整游戏日', () => {
  assert.deepEqual(
    numbers,
    Array.from({ length: 121 }, (_, i) => 610 + i),
  )
  assert.deepEqual(adventureSlot(numbers[0]), { stage: 609, day: 305, slot: 2 })
  for (let day = 306; day <= 365; day++) {
    const index = 1 + (day - 306) * 2
    assert.deepEqual(numbers.slice(index, index + 2).map(adventureSlot), [
      { stage: 2 * day - 2, day, slot: 1 },
      { stage: 2 * day - 1, day, slot: 2 },
    ])
  }
  assert.equal(new Set(levels.map((level) => level.name)).size, 121)
  for (const n of numbers) assert.equal(pack6[n].seed, 8001 + (n - 1) * 1637, `第 ${n} 关`)
  const expected = bosses.map(([n]) => n)
  assert.deepEqual(expected, CHAPTERS[6].bosses)
  assert.deepEqual(
    numbers.filter((n) => pack6[n].kind === 'boss'),
    expected,
  )
  assert.deepEqual(
    numbers.filter((n) => pack6[n].terrain.kind === 'bossAltar'),
    expected,
  )
})

test('15 条路线按表循环，祭坛继承对应底图，相邻路线与内容签名均不同', () => {
  const routes = [
    'laserGrid/rows',
    'arcGrid/relays',
    'conveyor/return',
    'pistonHall/jaws',
    'relayCircuit/parallel',
    'laserGrid/checker',
    'arcGrid/coils',
    'conveyor/junction',
    'pistonHall/stairs',
    'relayCircuit/series',
    'laserGrid/shutters',
    'arcGrid/insulators',
    'conveyor/sorter',
    'pistonHall/crank',
    'relayCircuit/bridge',
  ]
  const signatures = levels.map(signature)
  for (const [i, level] of levels.entries()) {
    const label = `第 ${numbers[i]} 关`
    assert.equal(route(level), routes[i % 15], label)
    assert.deepEqual([...floor(level).landmarks].sort(), ['A', 'B', 'C'], label)
    assert.ok(floor(level).laneWidthPx > 0 && floor(level).obstacleBudget > 0, label)
    if (i > 0) {
      assert.notEqual(route(level), route(levels[i - 1]), label)
      assert.notEqual(signatures[i], signatures[i - 1], label)
    }
    if (i >= 15) {
      const previous = levels[i - 15]
      assert.notEqual(level.ecology.kind, previous.ecology.kind, label)
      assert.notDeepEqual(level.objectives, previous.objectives, label)
      assert.notEqual(level.waves.rhythm, previous.waves.rhythm, label)
    }
  }
  assert.equal(new Set(signatures).size, 121)
})

test('全部 116 个连续六关窗口均有至少 4 种拓扑、3 种目标主轴、3 种节奏', () => {
  for (let start = 0; start <= levels.length - 6; start++) {
    const group = levels.slice(start, start + 6)
    const label = `第 ${numbers[start]}–${numbers[start + 5]} 关`
    const goals = group.map((level) =>
      level.kind === 'boss' ? 'boss' : level.objectives[0].goals[0].goal,
    )
    assert.ok(new Set(group.map((level) => level.terrain.kind)).size >= 4, label)
    assert.ok(new Set(group.map((level) => floor(level).kind)).size >= 4, label)
    assert.ok(new Set(goals).size >= 3, label)
    assert.ok(new Set(group.map((level) => level.waves.rhythm)).size >= 3, label)
  }
})

test('逐行核对普通关与召唤前练习的并行或分段目标，以及普通关星级', () => {
  const totems = [
    {
      mode: 'all',
      goals: [
        { goal: 'time', target: 210 },
        { goal: 'destroyTotems', target: 3 },
      ],
    },
  ]
  const treasure = [
    { mode: 'single', goals: [{ goal: 'treasure', target: 8 }] },
    { mode: 'single', goals: [{ goal: 'time', target: 180 }] },
  ]
  const gates = [
    { mode: 'single', goals: [{ goal: 'reachGates', target: 4 }] },
    { mode: 'single', goals: [{ goal: 'kill', enemy: 'elite', target: 8 }] },
  ]
  const combo = [
    { mode: 'single', goals: [{ goal: 'eat', target: 96 }] },
    { mode: 'single', goals: [{ goal: 'combo', target: 32 }] },
  ]
  const rows = [
    [totems, 180, { kind: 'treasure', target: 6 }, { kind: 'noSprint' }],
    [treasure, 170, { kind: 'maxHits', target: 0 }, { kind: 'bestCombo', target: 30 }],
    [gates, 240, { kind: 'maxHits', target: 2 }, { kind: 'bestCombo', target: 14 }],
    [totems, 230, { kind: 'maxHits', target: 1 }, { kind: 'treasure', target: 3 }],
    [combo, 220, { kind: 'noSprint' }, { kind: 'bestCombo', target: 18 }],
    [gates, 210, { kind: 'maxHits', target: 0 }, { kind: 'treasure', target: 4 }],
    [treasure, 200, { kind: 'bestCombo', target: 22 }, { kind: 'noSprint' }],
    [combo, 190, { kind: 'maxHits', target: 0 }, { kind: 'bestCombo', target: 26 }],
  ] as const
  for (const [i, level] of levels.entries()) {
    const [objectives, seconds, ...third] = rows[i % rows.length]
    const label = `第 ${numbers[i]} 关`
    if (level.kind === 'boss') {
      assert.deepEqual(level.leadInObjectives, objectives, label)
    } else {
      assert.deepEqual(level.objectives, objectives, label)
      assert.deepEqual(level.stars, { second: { kind: 'finishWithin', seconds }, third }, label)
    }
  }
})

test('追击关扣除首轮过门时间和每轮休整，剩余完整波次仍能投放足够的精英', () => {
  for (const [i, level] of levels.entries()) {
    if (level.kind === 'boss') continue
    const hunt = level.objectives[1]?.goals[0]
    if (hunt?.goal !== 'kill' || hunt.enemy !== 'elite') continue
    const deadline = level.stars.second
    assert.equal(deadline.kind, 'finishWithin')
    const { waves, periodSec } = level.waves
    const assist = level.mutators[1]
    const cycle = periodSec + (assist?.kind === 'reprieve' ? assist.quietSec : 0)
    const rounds = Math.floor(deadline.seconds / cycle) - 1
    const elites = waves.flatMap((wave) => wave.enemies).filter((kind) => kind === 'elite').length
    assert.ok(elites * rounds >= hunt.target, `第 ${numbers[i]} 关精英投放不足`)
  }
})

test('三种生态均有预警与休息，四种主词缀和两种辅助都有实际关卡', () => {
  const cycle = ['discharge', 'discharge', 'overdrive', 'overdrive', 'emp', 'emp']
  const assists = ['reprieve', 'reprieve', 'supply', 'supply']
  const primaries = new Set<string>()
  for (const [i, { ecology, mutators }] of levels.entries()) {
    const n = numbers[i]
    const label = `第 ${n} 关`
    assert.equal(ecology.kind, cycle[i % cycle.length], label)
    assert.ok(ecology.warningSec > 0 && ecology.activeSec > 0, label)
    assert.ok(ecology.warningSec + ecology.activeSec < ecology.periodSec, label)
    const [main, assist] = mutators
    primaries.add(main.kind)
    const expected = n === 625 ? 'grounding' : n === 709 ? 'polarity' : n % 2 ? 'battery' : 'fuse'
    assert.equal(main.kind, expected, label)
    assert.equal(assist?.kind, assists[i % assists.length], label)
  }
  assert.deepEqual(primaries, new Set(['grounding', 'polarity', 'fuse', 'battery']))
})

test('每种波型的首批敌人符合规划，四拍按预警、分流、过载、回收依次入场', () => {
  const rhythms = ['volley', 'escort', 'pincer', 'siege', 'escort', 'volley', 'siege', 'pincer'] as const
  const opening = {
    volley: ['shooter', 'shooter', 'shooter'],
    escort: ['grazer', 'shooter'],
    pincer: ['grazer', 'elite'],
    siege: ['warden', 'elite'],
  }
  for (const [i, level] of levels.entries()) {
    const label = `第 ${numbers[i]} 关`
    const { rhythm, waves, periodSec, warningSec, maxAlive } = level.waves
    const expected = rhythms[i % rhythms.length]
    assert.equal(rhythm, expected, label)
    assert.equal(waves.length, 4, label)
    assert.deepEqual(waves[0].enemies, opening[expected], label)
    assert.ok(warningSec > 0, label)
    assert.notEqual(waves[0].entry, waves[1].entry, label)
    let previous = 0
    for (const wave of waves) {
      assert.ok(wave.atSec - previous >= warningSec && wave.atSec < periodSec, label)
      assert.ok(wave.enemies.length > 0 && wave.enemies.length <= maxAlive, label)
      previous = wave.atSec
    }
  }
})

test('六座祭坛各有三阶段、独立预警和恢复窗口、不同召唤组合及专属星级', () => {
  for (const [n, name, refuge, seconds, target] of bosses) {
    const { boss, terrain, objectives, stars } = pack6[n]
    assert.equal(boss.name, name)
    assert.equal(terrain.refuge, refuge, name)
    assert.deepEqual(objectives, [{ goal: 'boss', target: 1 }], name)
    assert.deepEqual(
      stars,
      {
        second: { kind: 'finishWithin', seconds },
        third: [
          { kind: 'maxHits', target: 0 },
          { kind: 'bestCombo', target },
        ],
      },
      name,
    )
    assert.equal(boss.phases.length, 3, name)
    assert.deepEqual(
      new Set(boss.phases.map((p) => p.move)),
      new Set(['blackout', 'laserSweep', 'droneRush']),
      name,
    )
    assert.ok(
      Object.values(boss.env).every((value) => value > 0),
      name,
    )
    assert.ok(boss.env.bossFallback < seconds, name)
    for (const phase of boss.phases) {
      assert.ok(phase.warningSec > 0 && phase.recoverySec > 0, name)
      assert.ok(phase.warningSec + phase.recoverySec < boss.env.bossSkillInterval, name)
    }
  }
  const variants = bosses.map(([n]) => pack6[n].boss)
  assert.equal(new Set(variants.map((b) => b.summonKinds.join(','))).size, 6)
  assert.equal(new Set(variants.map((b) => b.phases.map((p) => p.move).join(','))).size, 6)
  for (const index of [0, 1, 2]) {
    assert.equal(new Set(variants.map((b) => b.phases[index].warningSec)).size, 6)
    assert.equal(new Set(variants.map((b) => b.phases[index].recoverySec)).size, 6)
  }
})

test('首领战前单独预演召唤物，战后切换拓扑并降低波次密度', () => {
  const density = (plan: Level['waves']) =>
    plan.waves.reduce((total, wave) => total + wave.enemies.length, 0) / plan.periodSec
  for (const [n, name] of bosses) {
    const { boss, waves, terrain } = pack6[n]
    const before = levels[n - 610 - 1].waves
    assert.equal(before.warningSec, boss.phases[0].warningSec, name)
    assert.deepEqual(before.waves[1].enemies, [boss.summonKinds[0]], name)
    if (n === 730) continue
    const after = levels[n - 610 + 1]
    assert.notEqual(floor(after).kind, terrain.floor.kind, name)
    assert.ok(density(after.waves) < density(waves), name)
    assert.ok(after.waves.maxAlive < waves.maxAlive, name)
    assert.ok(after.waves.periodSec > waves.periodSec, name)
    assert.ok(after.waves.warningSec > waves.warningSec, name)
  }
})
