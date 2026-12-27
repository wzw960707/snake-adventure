import { GameEngine } from '../src/engine/GameEngine'
import type { Mode } from '../src/engine/core'
import { levels } from '../src/data/worlds'
import { steer, pick } from './pilot'
function run(mode: Mode, stage: number, seed: number) {
  const g = new GameEngine({ mode, seed, stage })
  g.start()
  for (let i = 0; i < 60 * 481 && g.status !== 'ended'; i++) {
    if (g.status === 'choosing') g.choose(pick(g))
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
