import {
  ADVENTURE_LEVELS_PER_DAY,
  ADVENTURE_TOTAL_DAYS,
  ADVENTURE_TOTAL_LEVELS,
  CHAPTERS,
  adventureSlot,
  type AdventureLevel,
  type AdventureYear,
  type LevelNumber,
  type PackId,
} from './types'
import { pack1 } from './pack1'
import { pack2 } from './pack2'
import { pack3 } from './pack3'
import { pack4 } from './pack4'
import { pack5 } from './pack5'
import { pack6 } from './pack6'

export {
  ADVENTURE_LEVELS_PER_DAY,
  ADVENTURE_TOTAL_DAYS,
  ADVENTURE_TOTAL_LEVELS,
  CHAPTERS,
  adventureSlot,
}
export type { AdventureLevel, AdventureYear, LevelNumber, PackId }

export const ADVENTURE_YEAR: AdventureYear = {
  1: pack1,
  2: pack2,
  3: pack3,
  4: pack4,
  5: pack5,
  6: pack6,
}

export function packForStage(stage: number): PackId {
  const level = Math.max(1, Math.min(ADVENTURE_TOTAL_LEVELS, Math.floor(stage) + 1))
  for (const id of [1, 2, 3, 4, 5, 6] as const) {
    const [start, end] = CHAPTERS[id].levels
    if (level >= start && level <= end) return id
  }
  return 1
}

export function getAdventureLevel(stage: number): AdventureLevel {
  const level = Math.max(1, Math.min(ADVENTURE_TOTAL_LEVELS, Math.floor(stage) + 1)) as LevelNumber
  const packId = packForStage(level - 1)
  return (ADVENTURE_YEAR[packId] as Record<number, AdventureLevel>)[level]
}

import { worlds, worldRules, type Goal } from '../worlds'

function mapObjective(o: { goal: string; target?: number; seconds?: number }) {
  switch (o.goal) {
    case 'boss':
      return { goal: 'boss' as Goal, target: 1, description: '击败首领' }
    case 'eat':
      return { goal: 'eat' as Goal, target: o.target ?? 35, description: `收集 ${o.target ?? 35} 个食物` }
    case 'kill':
      return { goal: 'kill' as Goal, target: o.target ?? 10, description: `击败 ${o.target ?? 10} 只怪物` }
    case 'combo':
      return { goal: 'combo' as Goal, target: o.target ?? 12, description: `达成 ${o.target ?? 12} 连击` }
    case 'treasure':
      return { goal: 'treasure' as Goal, target: o.target ?? 3, description: `开启 ${o.target ?? 3} 个宝箱` }
    case 'time':
      return { goal: 'time' as Goal, target: o.target ?? 60, description: `存活 ${o.target ?? 60} 秒` }
    case 'visit':
      return { goal: 'eat' as Goal, target: 28, description: '巡游据点并收集 28 个食物' }
    case 'hold':
    case 'captureZones':
    case 'escortSeed':
      return { goal: 'time' as Goal, target: o.seconds ?? o.target ?? 20, description: `坚守区域 ${o.seconds ?? o.target ?? 20} 秒` }
    case 'destroyTotems':
      return { goal: 'kill' as Goal, target: o.target ?? 8, description: `摧毁目标并击败 ${o.target ?? 8} 只怪物` }
    case 'reachGates':
      return { goal: 'treasure' as Goal, target: o.target ?? 3, description: `穿越星门并开启 ${o.target ?? 3} 个宝箱` }
    default:
      return { goal: 'eat' as Goal, target: 30, description: '收集 30 个食物' }
  }
}

export function runtimeLevel(stage: number) {
  const id = Math.max(0, Math.min(ADVENTURE_TOTAL_LEVELS - 1, Math.floor(stage)))
  const packId = packForStage(id)
  const world = packId - 1
  const data = getAdventureLevel(id)
  const slot = adventureSlot((id + 1) as LevelNumber)
  const objs =
    data.kind === 'boss'
      ? [{ goal: 'boss' as Goal, target: 1, description: `击败 ${data.boss.name}` }]
      : data.objectives.flatMap((phase) => phase.goals.map((g) => mapObjective(g)))
  const main = objs[0] || { goal: 'eat' as Goal, target: 30, description: '收集 30 个食物' }
  const rocks =
    data.terrain.kind === 'bossAltar'
      ? data.terrain.floor.obstacleBudget
      : data.terrain.obstacleBudget
  return {
    id,
    goal: main.goal,
    target: main.target,
    world,
    rule: worldRules[world] || worldRules[0],
    name: data.name,
    code: `D${slot.day}·${slot.slot}`,
    rocks: Math.max(1, rocks),
    seed: data.seed,
    description: `${worlds[world][0]} · ${main.description}`,
    objectives: objs,
    meta: data,
  }
}

export function listPackLevels(packId: PackId): Array<{ level: number; stage: number; day: number; slot: 1 | 2; data: AdventureLevel }> {
  const [start, end] = CHAPTERS[packId].levels
  const pack = ADVENTURE_YEAR[packId] as Record<number, AdventureLevel>
  const out: Array<{ level: number; stage: number; day: number; slot: 1 | 2; data: AdventureLevel }> = []
  for (let n = start; n <= end; n++) {
    const info = adventureSlot(n as LevelNumber)
    out.push({ level: n, stage: info.stage, day: info.day, slot: info.slot, data: pack[n] })
  }
  return out
}
