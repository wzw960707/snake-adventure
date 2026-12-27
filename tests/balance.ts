import { GameEngine } from '../src/engine/GameEngine'
import { sq, TAU, wrap, type Mode, clamp, W, H } from '../src/engine/core'
import { levels } from '../src/data/worlds'
// A fallible player who checks a small number of directions 6 times per second.
// Never writes positions, score, items, or health. Useful for tuning, not a human study.
function steer(g: GameEngine) {
  const s = g.snake,
    m = g.map.border
  let best = Infinity,
    direction = s.heading
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16,
      turn = Math.abs(wrap(a - s.heading))
    if (turn > 2.25) continue
    const dx = Math.cos(a),
      dy = Math.sin(a)
    const probe = { x: s.x, y: s.y }
    let cost = turn * 11
    for (let j = 1; j <= 4; j++) {
      probe.x += dx * 19
      probe.y += dy * 19
      const distance = Math.min(probe.x, W - probe.x, probe.y, H - probe.y) - m
      if (distance < 22) cost += 650 / j
      if (!g.map.valid(probe, 18)) cost += 640 / j
      if (s.hurt > 0) continue
      for (const e of g.enemies.list) if (sq(probe, e) < (e.r + 23) ** 2 && g.giant <= 0) cost += 350 / j
      for (const p of g.enemies.shots) if (sq(probe, p) < 23 ** 2) cost += 160 / j
      for (const z of g.map.zones) if (sq(probe, z) < (z.r + 5) ** 2) cost += 160 / j
      for (let k = 5; k < s.body.length - j; k += 2) if (sq(probe, s.body[k]) < 24 ** 2) cost += 450 / j
    }
    const boss = g.enemies.list.find((e) => e.kind === 3)
    if (boss) cost += clamp(Math.sqrt(sq(probe, boss)) - 156, 0, 900) * 0.65
    let min = 1e5
    for (const f of g.food.items) {
      const score =
        Math.sqrt(sq(f, probe)) + (f.type === 6 && g.levels.current.goal === 'treasure' ? -500 : 0)
      if (score < min) min = score
    }
    cost += min
    if (cost < best) {
      best = cost
      direction = a
    }
  }
  s.steer(direction)
}
function run(mode: Mode, stage: number, seed: number) {
  const g = new GameEngine({ mode, seed, stage })
  g.start()
  for (let i = 0; i < 60 * 481 && g.status !== 'ended'; i++) {
    if (g.status === 'choosing') {
      const top = g.skills.offers.findIndex((s) =>
        [
          'shield',
          'regen',
          'health',
          'shrink',
          'fire',
          'seed',
          'chain',
          'eat',
          'revive',
          'clone',
        ].includes(s[0]),
      )
      g.choose(Math.max(0, top))
    }
    if (i % 10 === 0) steer(g)
    g.tick()
  }
  return {
    win: +g.won,
    time: Math.round(g.time),
    count: g.count,
    lv: g.skills.level,
    hits: g.hits,
    score: g.score,
    reason: g.reason,
  }
}
const repeats = Number(process.env.REPEATS || 5)
for (let id = 0; id < 28; id++) {
  const mode: Mode =
    id < 24 ? 'adventure' : (['endless', 'arena', 'survival', 'daily'] as const)[id - 24]
  const runs = Array.from({ length: repeats }, (_, i) => run(mode, id % 24, 20462 + i))
  const avg = (k: 'count' | 'time' | 'lv' | 'hits') =>
    Math.round(runs.reduce((sum, r) => sum + r[k], 0) / repeats)
  const passed = runs.filter((r) => r.win)
  const successTime = passed.length
    ? Math.round(passed.reduce((sum, r) => sum + r.time, 0) / passed.length)
    : '-'
  console.log(
    '| ' +
      [
        levels[id]?.name || mode,
        mode === 'endless'
          ? runs.filter((r) => !r.reason).length + ' 局达模拟上限'
          : passed.length + '/' + repeats,
        avg('time'),
        successTime,
        avg('count'),
        avg('lv'),
        avg('hits'),
      ].join(' | ') +
      ' |',
  )
}
