import assert from 'node:assert/strict'
import test from 'node:test'
import { pack5 } from '../src/data/chapters/pack5'
import { adventureSlot, type LevelNumber, type WavePlan } from '../src/data/chapters/types'

type Level = (typeof pack5)[LevelNumber<5>]
const numbers = Object.keys(pack5).map(Number) as LevelNumber<5>[]
const levels: Level[] = numbers.map((n) => pack5[n])
const bossNumbers = [508, 530, 546, 570, 590, 609] as const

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
    ...level.mutators.map((m) => m.kind),
    level.objectives,
    level.waves.rhythm,
  ])
}

function mainGoal(level: Level) {
  return level.kind === 'boss' ? 'boss' : level.objectives[0].goals[0].goal
}

function routeObjectives(level: Level) {
  return level.kind === 'boss' ? level.leadInObjectives : level.objectives
}

test('Pack 5 covers exactly 489–609, ending at the first slot of day 305', () => {
  assert.deepEqual(
    numbers,
    Array.from({ length: 121 }, (_, i) => 489 + i),
  )
  assert.equal(new Set(levels.map((l) => l.name)).size, 121)
  assert.equal(new Set(levels.map((l) => l.seed)).size, 121)
  for (const [i, n] of numbers.entries()) {
    assert.deepEqual(adventureSlot(n), {
      stage: 488 + i,
      day: 245 + Math.floor(i / 2),
      slot: 1 + (i % 2),
    })
    assert.ok(pack5[n].name.trim(), `关卡 ${n} 缺少名称`)
    assert.equal(pack5[n].seed, 8001 + (n - 1) * 1637)
  }
})

test('Pack 5 adjacent routes and content signatures differ, including both sides of each altar', () => {
  for (let i = 1; i < levels.length; i++) {
    const pair = `${numbers[i - 1]}–${numbers[i]}`
    assert.notEqual(route(levels[i]), route(levels[i - 1]), pair)
    assert.notEqual(signature(levels[i]), signature(levels[i - 1]), pair)
  }
  assert.equal(new Set(levels.map(signature)).size, levels.length)
})

test('every sliding six-level window has at least four topologies, three main goals and three rhythms', () => {
  for (let i = 0; i + 6 <= levels.length; i++) {
    const window = levels.slice(i, i + 6)
    const range = `${numbers[i]}–${numbers[i + 5]}`
    assert.ok(new Set(window.map((l) => l.terrain.kind)).size >= 4, `${range} 拓扑不足`)
    assert.ok(new Set(window.map((l) => floor(l).kind)).size >= 4, `${range} 底图拓扑不足`)
    assert.ok(new Set(window.map(mainGoal)).size >= 3, `${range} 目标主轴不足`)
    assert.ok(new Set(window.map((l) => l.waves.rhythm)).size >= 3, `${range} 波次节奏不足`)
  }
})

test('the 15 routes of 流沙遗城 include all landmarks and change encounters on each return', () => {
  const routes = [
    'sandChannels/ford',
    'oasisChain/arc',
    'spiralWell/breach',
    'ruins/courts',
    'duneLadder/rungs',
    'sandChannels/meander',
    'oasisChain/triangle',
    'spiralWell/double',
    'ruins/arches',
    'duneLadder/ridge',
    'sandChannels/islets',
    'oasisChain/wells',
    'spiralWell/terrace',
    'ruins/vault',
    'duneLadder/ravine',
  ]
  for (const [i, level] of levels.entries()) {
    const n = String(numbers[i])
    assert.equal(route(level), routes[i % 15], n)
    const terrain = floor(level)
    assert.deepEqual(new Set(terrain.landmarks), new Set(['A', 'B', 'C']), n)
    assert.ok(terrain.laneWidthPx > 0 && terrain.obstacleBudget > 0, n)
    if (level.kind === 'boss' || mainGoal(level) === 'combo') assert.ok(terrain.laneWidthPx >= 160, n)
    if (i < 15) continue
    const previous = levels[i - 15]
    assert.notEqual(level.ecology.kind, previous.ecology.kind, n)
    assert.notDeepEqual(level.objectives, previous.objectives, n)
    assert.notEqual(level.waves.rhythm, previous.waves.rhythm, n)
  }
})

test('the 流沙遗城 schedule keeps ecology, primary modifier and assist in their own cycles', () => {
  const climate = ['shrink', 'quicksand', 'quicksand', 'oasis', 'oasis', 'shrink']
  const pairs = [
    ['caravan', 'reprieve'],
    ['sandAnchor', 'supply'],
    ['caravan', 'supply'],
    ['sandAnchor', 'reprieve'],
  ]
  for (const [i, { ecology, mutators }] of levels.entries()) {
    const n = String(numbers[i])
    assert.equal(ecology.kind, climate[i % 6], n)
    assert.ok(ecology.warningSec > 0 && ecology.activeSec > 0, n)
    assert.ok(ecology.warningSec + ecology.activeSec < ecology.periodSec, n)
    assert.deepEqual(
      mutators.map((m) => m.kind),
      pairs[i % 4],
      n,
    )
  }
})

test('level objectives, altar practice and ordinary star challenges match the eight encounters', () => {
  const forms = {
    treasure: [
      { mode: 'single', goals: [{ goal: 'treasure', target: 6 }] },
      { mode: 'single', goals: [{ goal: 'visit', route: ['A', 'B'] }] },
    ],
    visit: [
      {
        mode: 'all',
        goals: [
          { goal: 'visit', route: ['B', 'C', 'A'] },
          { goal: 'time', target: 175 },
        ],
      },
    ],
    combo: [
      {
        mode: 'all',
        goals: [
          { goal: 'combo', target: 28 },
          { goal: 'hold', anchor: 'C', seconds: 10 },
        ],
      },
    ],
    kill: [
      {
        mode: 'all',
        goals: [
          { goal: 'kill', enemy: 'mimic', target: 8 },
          { goal: 'combo', target: 24 },
        ],
      },
    ],
  }
  // 逐关表从 489 起的八种组合。祭坛占用其位置，星标另查。
  const schedule = [
    ['treasure', 190, 'maxHits 0 / bestCombo 26'],
    ['visit', 180, 'treasure 6 / noSprint'],
    ['combo', 170, 'maxHits 0 / bestCombo 30'],
    ['kill', 240, 'maxHits 2 / bestCombo 14'],
    ['visit', 230, 'maxHits 1 / treasure 3'],
    ['treasure', 220, 'noSprint / bestCombo 18'],
    ['kill', 210, 'maxHits 0 / treasure 4'],
    ['combo', 200, 'bestCombo 22 / noSprint'],
  ] as const
  for (const [i, level] of levels.entries()) {
    const n = String(numbers[i])
    const [goal, seconds, third] = schedule[i % 8]
    assert.deepEqual(routeObjectives(level), forms[goal], n)
    if (level.kind === 'boss') continue
    assert.deepEqual(level.stars.second, { kind: 'finishWithin', seconds }, n)
    const challenges = level.stars.third.map((c) => ('target' in c ? `${c.kind} ${c.target}` : c.kind))
    assert.equal(challenges.join(' / '), third, n)
  }
})

test('wave formations match the rhythm and spawn enough mimics before the timed challenge expires', () => {
  const rhythms = ['rush', 'volley', 'siege', 'rush', 'pincer', 'siege', 'volley', 'pincer'] as const
  const formations = {
    rush: ['charger', 'charger', 'charger'],
    volley: ['shooter', 'shooter', 'shooter'],
    siege: ['warden', 'splitter'],
    pincer: ['grazer', 'charger'],
  }
  for (const [i, level] of levels.entries()) {
    const { waves, periodSec, maxAlive, rhythm, warningSec } = level.waves
    const n = String(numbers[i])
    const expected = rhythms[i % 8]
    assert.equal(rhythm, expected, n)
    assert.ok(warningSec > 0 && warningSec <= waves[0].atSec, n)
    for (const [j, wave] of waves.entries()) {
      assert.ok(wave.atSec < periodSec && wave.enemies.length <= maxAlive, n)
      if (j > 0) assert.ok(wave.atSec >= waves[j - 1].atSec, n)
    }
    const enemies = waves.flatMap((w) => w.enemies)
    assert.deepEqual(
      enemies.filter((e) => e !== 'mimic'),
      formations[expected],
      n,
    )
    const objective = routeObjectives(level)[0].goals[0]
    if (objective.goal === 'kill') {
      const limit = level.stars.second
      assert.ok(limit.kind === 'finishWithin')
      const deadline = level.kind === 'boss' ? level.boss.env.bossFallback : limit.seconds
      const assist = level.mutators[1]
      const cycle = periodSec + (assist?.kind === 'reprieve' ? assist.quietSec : 0)
      let available = 0
      for (let start = 0; start < deadline; start += cycle) {
        for (const wave of waves) {
          if (start + wave.atSec < deadline)
            available += wave.enemies.filter((e) => e === objective.enemy).length
        }
      }
      assert.ok(available >= objective.target, n)
    } else {
      assert.ok(!enemies.includes('mimic'), n)
    }
  }
})

function density(plan: WavePlan) {
  return plan.waves.flatMap((w) => w.enemies).length / plan.periodSec
}

test('only the six designated levels use rotating altars with distinct three-phase bosses', () => {
  assert.deepEqual(
    numbers.filter((n) => pack5[n].kind === 'boss'),
    bossNumbers,
  )
  const bosses = bossNumbers.map((n) => pack5[n])
  assert.deepEqual(
    bosses.map((l) => l.boss.name),
    ['沙丘法老', '风蚀巨蝎', '绿洲幻王', '沉井守墓者', '黄金蜃龙', '秋分流沙神'],
  )
  assert.equal(new Set(bosses.map((l) => l.terrain.refuge)).size, 4)
  assert.equal(new Set(bosses.map((l) => [...l.boss.summonKinds].sort().join(','))).size, 6)
  for (const phase of [0, 1, 2]) {
    assert.equal(new Set(bosses.map((l) => l.boss.phases[phase]?.warningSec)).size, 6)
    assert.equal(new Set(bosses.map((l) => l.boss.phases[phase]?.recoverySec)).size, 6)
  }
  for (const [i, level] of bosses.entries()) {
    const { name, boss, terrain, objectives, waves, stars } = level
    assert.equal(name, boss.name)
    assert.equal(terrain.kind, 'bossAltar')
    assert.equal(boss.arenaRule, 'rotate')
    assert.deepEqual(objectives, [{ goal: 'boss', target: 1 }])
    assert.equal(boss.phases.length, 3, name)
    assert.deepEqual(new Set(boss.phases.map((p) => p.move)), new Set(['vortex', 'scarabs', 'sandVeil']))
    for (const { warningSec, recoverySec } of boss.phases) {
      assert.ok(warningSec > 0 && recoverySec > 0, name)
      assert.ok(warningSec + recoverySec < boss.env.bossSkillInterval, name)
    }
    assert.deepEqual(stars.second, { kind: 'finishWithin', seconds: [170, 160, 180, 180, 160, 180][i] })
    assert.deepEqual(stars.third, [
      { kind: 'maxHits', target: 0 },
      { kind: 'bestCombo', target: [29, 30, 25, 28, 27, 25][i] },
    ])
    const index = bossNumbers[i] - 489
    assert.equal(levels[index - 1].waves.warningSec, boss.phases[0].warningSec, name)
    assert.ok(density(levels[index - 1].waves) < density(waves), name)
    if (index + 1 < levels.length) assert.ok(density(levels[index + 1].waves) < density(waves), name)
  }
})
