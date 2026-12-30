import { worldEnvs } from '../worlds'
import {
  CHAPTERS,
  type Anchor,
  type Assist,
  type BossLevel,
  type BossNumber,
  type BossPhase,
  type BossVariant,
  type ChapterPack,
  type Ecology,
  type EnemyWave,
  type LevelNumber,
  type Mutator,
  type Objective,
  type ObjectivePhase,
  type RegularLevel,
  type Routes,
  type StarChallenge,
  type WavePlan,
} from './types'

type Stage = RegularLevel<2>
type Variant = Routes[2]['variant']

// 净宽是基础通道的宽度。守点、冲刺出口和避难区由地形编译器局部加宽。
const lane = { laneWidthPx: 120, obstacleBudget: 4, landmarks: ['A', 'B', 'C'] } as const
const routes = {
  merge: { ...lane, kind: 'iceChutes', variant: 'merge' },
  split: { ...lane, kind: 'iceChutes', variant: 'split' },
  slalom: { ...lane, kind: 'iceChutes', variant: 'slalom' },
  shelf: { ...lane, kind: 'switchbacks', variant: 'shelf' },
  hairpin: { ...lane, kind: 'switchbacks', variant: 'hairpin' },
  cut: { ...lane, kind: 'switchbacks', variant: 'cut' },
  spokes: { ...lane, kind: 'ringCorridor', variant: 'spokes' },
  offset: { ...lane, kind: 'ringCorridor', variant: 'offset' },
  nested: { ...lane, kind: 'ringCorridor', variant: 'nested' },
  steps: { ...lane, kind: 'floes', variant: 'steps' },
  raft: { ...lane, kind: 'floes', variant: 'raft' },
  causeway: { ...lane, kind: 'floes', variant: 'causeway' },
  ladder: { ...lane, kind: 'braid', variant: 'ladder' },
  knot: { ...lane, kind: 'braid', variant: 'knot' },
  loop: { ...lane, kind: 'braid', variant: 'loop' },
} satisfies Record<Variant, Routes[2]>

const frost: Ecology<2> = { kind: 'frost', periodSec: 17, warningSec: 2, activeSec: 6 }
const glide: Ecology<2> = { kind: 'glide', periodSec: 20, warningSec: 3, activeSec: 5 }
const thaw: Ecology<2> = { kind: 'thaw', periodSec: 24, warningSec: 3, activeSec: 8 }

const iceWake: Mutator<2> = { kind: 'iceWake', lifetimeSec: 4 }
const brakePad: Mutator<2> = { kind: 'brakePad', radiusPx: 88 }
const snowBridge: Mutator<2> = { kind: 'snowBridge', openSec: 7 }
const coldSnap: Mutator<2> = { kind: 'coldSnap', freezeSec: 2 }
const supply: Assist = { kind: 'supply', everySec: 18 }
const reprieve: Assist = { kind: 'reprieve', quietSec: 4 }

function wave(atSec: number, entry: EnemyWave['entry'], ...enemies: EnemyWave['enemies']): EnemyWave {
  return { atSec, entry, enemies }
}

function plan(
  rhythm: WavePlan['rhythm'],
  periodSec: number,
  warningSec: number,
  maxAlive: number,
  ...waves: WavePlan['waves']
): WavePlan {
  return { rhythm, periodSec, warningSec, maxAlive, waves }
}

// 追、射、冲沿用 EnemyManager 的 0、1、2。同秒夹击分入口派发。
const drip = plan('drip', 23, 2, 4, wave(4, 'far', 0), wave(10, 'far', 0), wave(16, 'far', 0))
const pincer = plan(
  'pincer',
  24,
  2,
  6,
  wave(4, 'west', 0),
  wave(4, 'east', 0),
  wave(11, 'north', 1),
  wave(18, 'south', 0),
)
const volley = plan('volley', 22, 2, 5, wave(4, 'north', 1), wave(9, 'east', 0), wave(14, 'south', 1))
const rush = plan('rush', 24, 3, 5, wave(5, 'far', 2), wave(11, 'west', 0, 0), wave(18, 'east', 2))
const escort = plan(
  'escort',
  27,
  2,
  6,
  wave(4, 'west', 0, 1),
  wave(12, 'east', 0),
  wave(18, 'north', 0, 1),
)
const ambush = plan('ambush', 26, 3, 6, wave(6, 'south', 0, 0), wave(9, 'north', 2), wave(19, 'west', 1))
const relay = plan(
  'relay',
  25,
  2,
  5,
  wave(4, 'west', 0),
  wave(9, 'north', 1),
  wave(14, 'east', 2),
  wave(20, 'south', 0),
)
const siege = plan(
  'siege',
  30,
  3,
  7,
  wave(5, 'west', 0, 1),
  wave(5, 'east', 0),
  wave(14, 'south', 2),
  wave(21, 'north', 0, 1),
)

const eat = (target: number): Objective => ({ goal: 'eat', target })
const kill = (target: number): Objective => ({ goal: 'kill', target })
const shooters = (target: number): Objective => ({ goal: 'kill', target, enemy: 1 })
const chargers = (target: number): Objective => ({ goal: 'kill', target, enemy: 2 })
const time = (target: number): Objective => ({ goal: 'time', target })
const combo = (target: number): Objective => ({ goal: 'combo', target })
const boxes = (target: number): Objective => ({ goal: 'treasure', target })
const hold = (anchor: Anchor, seconds: number): Objective => ({ goal: 'hold', anchor, seconds })
const visit = (...route: [Anchor, Anchor, ...Anchor[]]): Objective => ({ goal: 'visit', route })
const all = (a: Objective, b: Objective): ObjectivePhase => ({ mode: 'all', goals: [a, b] })
const any = (a: Objective, b: Objective): ObjectivePhase => ({ mode: 'any', goals: [a, b] })

type Step = Objective | ObjectivePhase
function phase(step: Step): ObjectivePhase {
  return 'mode' in step ? step : { mode: 'single', goals: [step] }
}

const minHp = (target: number): StarChallenge => ({ kind: 'minHp', target })
const maxHits = (target: number): StarChallenge => ({ kind: 'maxHits', target })
const bestCombo = (target: number): StarChallenge => ({ kind: 'bestCombo', target })
const treasure = (target: number): StarChallenge => ({ kind: 'treasure', target })
const within = (seconds: number): StarChallenge => ({ kind: 'finishWithin', seconds })
const noSprint: StarChallenge = { kind: 'noSprint' }

function stars(second: StarChallenge, ...third: Stage['stars']['third']): Stage['stars'] {
  return { second, third }
}

function regular(
  level: Exclude<LevelNumber<2>, BossNumber<2>>,
  name: string,
  route: Variant,
  ecology: Ecology<2>,
  mutators: Stage['mutators'],
  waves: WavePlan,
  [first, ...rest]: [Step, ...Step[]],
  stars: Stage['stars'],
): Stage {
  return {
    kind: 'regular',
    name,
    seed: 8001 + (level - 1) * 1637,
    terrain: routes[route],
    ecology,
    mutators,
    waves,
    objectives: [phase(first), ...rest.map(phase)],
    stars,
  }
}

type Move = BossPhase<2>['move']
type Encounter = Pick<BossVariant<2>, 'arenaRule' | 'summonKinds'> & {
  refuge: BossLevel<2>['terrain']['refuge']
  hpScale: number
  moves: [Move, Move, Move?]
}

function boss(
  level: BossNumber<2>,
  name: string,
  route: Variant,
  ecology: Ecology<2>,
  mutators: Stage['mutators'],
  waves: WavePlan,
  stars: Stage['stars'],
  { refuge, hpScale, moves: [first, second, last], arenaRule, summonKinds }: Encounter,
): BossLevel<2> {
  const env = worldEnvs[CHAPTERS[2].world]
  const attack = (move: Move, recoverySec: number): BossPhase<2> => ({
    move,
    warningSec: 2,
    recoverySec,
  })
  return {
    kind: 'boss',
    name,
    seed: 8001 + (level - 1) * 1637,
    terrain: { kind: 'bossAltar', floor: routes[route], refuge },
    ecology,
    mutators,
    waves,
    objectives: [{ goal: 'boss', target: 1 }],
    stars,
    boss: {
      id: 'frostColossus',
      name,
      env: { ...env, bossHp: Math.round(env.bossHp * hpScale) },
      phases: last
        ? [attack(first, 2), attack(second, 2), attack(last, 1.5)]
        : [attack(first, 2), attack(second, 1.5)],
      arenaRule,
      summonKinds,
    },
  }
}

// 按逐关表固定编排。目标数组逐段执行，all 和 any 只在本段内结算。
// prettier-ignore
export const pack2 = {
  // 初雪车道 · 第 62–70 天，第 136 关练习
  123: regular(123, '融雪岔口', 'split', thaw, [snowBridge, supply], escort,
    [kill(8), combo(10)], stars(minHp(2), maxHits(0), within(300))),
  124: regular(124, '霜门回巡', 'offset', frost, [iceWake, supply], ambush,
    [all(visit('C', 'B', 'A'), shooters(2)), time(60)], stars(bestCombo(8), treasure(3))),
  125: regular(125, '冰柱壁台', 'shelf', thaw, [coldSnap], pincer,
    [hold('B', 9), all(combo(8), boxes(3))], stars(minHp(2), maxHits(0), within(300))),
  126: regular(126, '三川缓湾', 'merge', glide, [brakePad, supply], rush,
    [all(combo(11), hold('B', 13)), visit('C', 'A', 'B')], stars(treasure(1), maxHits(1))),
  127: regular(127, '雪桥绳结', 'knot', frost, [snowBridge], volley,
    [all(eat(46), hold('B', 17))], stars(minHp(2), treasure(3))),
  128: regular(128, '筏尾藏箱', 'raft', thaw, [iceWake], relay,
    [all(boxes(3), hold('C', 18))], stars(bestCombo(8), within(270))),
  129: regular(129, '风轮中庭', 'spokes', glide, [brakePad], drip,
    [all(time(70), hold('B', 16))], stars(treasure(1), noSprint)),
  130: regular(130, '旗湾连珠', 'slalom', frost, [snowBridge, supply], siege,
    [all(combo(10), hold('B', 12))], stars(maxHits(2), minHp(3), within(300))),
  131: regular(131, '半坡哨线', 'cut', thaw, [coldSnap], volley,
    [visit('A', 'C', 'B'), all(eat(50), shooters(3))], stars(minHp(2), maxHits(1))),
  132: regular(132, '双环守望', 'nested', glide, [iceWake, supply], ambush,
    [all(kill(8), boxes(2)), hold('A', 15)], stars(bestCombo(8), noSprint)),
  133: regular(133, '横梯果站', 'ladder', frost, [brakePad], escort,
    [hold('B', 14), all(eat(49), boxes(2))], stars(minHp(2), bestCombo(16))),
  134: regular(134, '碎冰落脚', 'steps', glide, [coldSnap], drip,
    [boxes(2), all(hold('C', 10), eat(48))], stars(maxHits(2), minHp(3), within(300))),
  135: regular(135, '错门融池', 'offset', thaw, [iceWake, supply], siege,
    [all(time(80), eat(48))], stars(bestCombo(8), noSprint)),
  136: regular(136, '岔口制动', 'split', frost, [brakePad], pincer,
    [all(combo(10), boxes(2)), kill(9)], stars(minHp(2), within(270))),
  137: regular(137, '双弯飞桥', 'hairpin', glide, [snowBridge], relay,
    [eat(43), all(combo(11), boxes(3))], stars(maxHits(2), noSprint)),
  138: regular(138, '冰梭伏哨', 'loop', thaw, [coldSnap, supply], ambush,
    [hold('A', 15), any(boxes(2), shooters(2))], stars(bestCombo(8), maxHits(0), within(300))),
  139: regular(139, '霜轮折返', 'spokes', frost, [brakePad], drip,
    [kill(9), all(visit('C', 'A', 'B'), combo(9))], stars(treasure(1), within(270))),
  140: boss(140, '雪橇卫士', 'merge', glide, [iceWake, reprieve], pincer,
    stars(minHp(2), maxHits(0), within(300)), {
      refuge: 'sideBays', hpScale: 0.75, moves: ['iceLance', 'frostNova'],
      arenaRule: 'summon', summonKinds: [0],
    }),

  // 断崖邮路 · 第 71–81 天，第 158 关练习
  141: regular(141, '崖顶邮亭', 'shelf', thaw, [snowBridge, supply], volley,
    [visit('C', 'A'), hold('B', 15)], stars(bestCombo(8), maxHits(1))),
  142: regular(142, '冰堤岔路', 'causeway', glide, [coldSnap, supply], rush,
    [time(75), any(kill(6), combo(10))], stars(treasure(1), maxHits(0), within(300))),
  143: regular(143, '绳结驿站', 'knot', frost, [iceWake], relay,
    [hold('B', 14), all(boxes(2), time(70))], stars(minHp(2), noSprint)),
  144: regular(144, '半坡取件', 'cut', glide, [brakePad, reprieve], siege,
    [all(combo(8), visit('A', 'B', 'C')), boxes(2)], stars(maxHits(2), minHp(3), within(300))),
  145: regular(145, '跳石粮道', 'steps', frost, [snowBridge], escort,
    [all(eat(51), kill(9)), hold('C', 9)], stars(bestCombo(8), maxHits(0), within(300))),
  146: regular(146, '双门递信', 'offset', thaw, [iceWake], drip,
    [boxes(2), visit('A', 'C')], stars(maxHits(2), minHp(3), within(300))),
  147: regular(147, '弯道暗箱', 'hairpin', frost, [coldSnap, supply], rush,
    [all(time(85), boxes(3))], stars(bestCombo(8), within(270))),
  148: regular(148, '归筏停靠', 'raft', thaw, [brakePad], pincer,
    [all(visit('B', 'C', 'A'), kill(8)), hold('A', 11)], stars(minHp(2), treasure(3))),
  149: regular(149, '云梯换岗', 'ladder', glide, [snowBridge], escort,
    [all(kill(7), hold('B', 14))], stars(treasure(1), minHp(3), within(300))),
  150: regular(150, '雪旗路标', 'slalom', frost, [coldSnap], relay,
    [all(boxes(3), kill(7)), visit('C', 'A', 'B')], stars(bestCombo(8), noSprint)),
  151: regular(151, '断崖果径', 'shelf', thaw, [brakePad, reprieve], ambush,
    [eat(56), visit('A', 'C')], stars(minHp(2), treasure(3))),
  152: regular(152, '冰梭邮袋', 'loop', frost, [iceWake], volley,
    [all(visit('A', 'C', 'B'), time(65)), boxes(3)], stars(bestCombo(8), maxHits(1))),
  153: regular(153, '长堤狙击', 'causeway', glide, [coldSnap], pincer,
    [hold('C', 13), shooters(2)], stars(treasure(1), bestCombo(16))),
  154: regular(154, '双环截骑', 'nested', thaw, [brakePad, supply], siege,
    [all(time(90), chargers(2))], stars(maxHits(2), within(270))),
  155: regular(155, '汇流桥头', 'merge', glide, [snowBridge], relay,
    [all(kill(9), hold('A', 15)), visit('B', 'C', 'A')], stars(bestCombo(8), maxHits(1))),
  156: regular(156, '交叉邮袋', 'knot', thaw, [iceWake], escort,
    [combo(12), any(boxes(3), shooters(3))], stars(minHp(2), maxHits(0), within(300))),
  157: regular(157, '冰筏逆行', 'raft', frost, [brakePad, reprieve], rush,
    [eat(44), all(visit('C', 'B', 'A'), chargers(3))], stars(treasure(1), maxHits(1))),
  158: regular(158, '弯桥回程', 'hairpin', glide, [snowBridge], drip,
    [visit('A', 'B'), kill(8), boxes(3)], stars(minHp(2), within(270))),
  159: regular(159, '双道快递', 'split', thaw, [iceWake, reprieve], siege,
    [boxes(2), all(visit('C', 'A', 'B'), chargers(3))], stars(maxHits(2), minHp(3), within(300))),
  160: regular(160, '悬梯哨位', 'ladder', glide, [coldSnap], escort,
    [all(hold('A', 12), combo(8)), kill(8)], stars(minHp(2), treasure(3))),
  161: regular(161, '车轮信标', 'spokes', frost, [snowBridge], volley,
    [kill(9), all(visit('B', 'A', 'C'), time(60))], stars(bestCombo(8), minHp(3), within(300))),
  162: boss(162, '雪线信使', 'cut', glide, [brakePad, reprieve], pincer,
    stars(maxHits(2), bestCombo(16)), {
      refuge: 'diagonal', hpScale: 0.82, moves: ['avalanche', 'iceLance'],
      arenaRule: 'rotate', summonKinds: [1, 0],
    }),

  // 极光内城 · 第 82–91 天，第 178 关练习
  163: regular(163, '城旗折线', 'slalom', thaw, [iceWake, supply], relay,
    [hold('A', 12), visit('C', 'B')], stars(bestCombo(8), maxHits(1))),
  164: regular(164, '内环冰库', 'nested', frost, [coldSnap, supply], ambush,
    [eat(45), all(hold('C', 13), boxes(3))], stars(maxHits(2), bestCombo(16))),
  165: regular(165, '堤岸双港', 'causeway', glide, [snowBridge], escort,
    [visit('B', 'C'), all(boxes(2), time(65))], stars(bestCombo(8), within(270))),
  166: regular(166, '云台寻珍', 'shelf', thaw, [iceWake], volley,
    [all(time(55), combo(10)), boxes(3)], stars(minHp(2), maxHits(0), within(300))),
  167: regular(167, '回梭拦截', 'loop', frost, [coldSnap, reprieve], siege,
    [eat(53), chargers(2)], stars(maxHits(2), treasure(3))),
  168: regular(168, '浮阶果链', 'steps', thaw, [snowBridge], relay,
    [combo(11), all(eat(49), boxes(3))], stars(minHp(2), within(270))),
  169: regular(169, '错门追兵', 'offset', glide, [iceWake, reprieve], rush,
    [boxes(3), chargers(2)], stars(bestCombo(8), maxHits(1))),
  170: regular(170, '冰结望楼', 'knot', frost, [coldSnap], pincer,
    [time(55), all(hold('C', 9), boxes(3))], stars(maxHits(2), bestCombo(16))),
  171: regular(171, '城墙转角', 'hairpin', thaw, [snowBridge], escort,
    [hold('B', 10), any(kill(7), combo(11))], stars(treasure(1), maxHits(1))),
  172: regular(172, '光轮驿亭', 'spokes', glide, [brakePad, supply], ambush,
    [all(boxes(2), hold('B', 13)), visit('C', 'A', 'B')], stars(bestCombo(8), noSprint)),
  173: regular(173, '长夜旗阵', 'slalom', frost, [coldSnap], drip,
    [kill(6), all(boxes(2), time(75))], stars(minHp(2), maxHits(1))),
  174: regular(174, '横梯巡城', 'ladder', thaw, [iceWake, supply], rush,
    [time(65), all(visit('A', 'B', 'C'), chargers(3))], stars(maxHits(2), bestCombo(16))),
  175: regular(175, '半坡射台', 'cut', frost, [brakePad], pincer,
    [combo(10), shooters(2)], stars(treasure(1), maxHits(1))),
  176: regular(176, '三川入城', 'merge', glide, [snowBridge, reprieve], ambush,
    [visit('C', 'A', 'B'), any(boxes(3), chargers(2))], stars(bestCombo(8), maxHits(0), within(300))),
  177: regular(177, '冰梭暗仓', 'loop', frost, [iceWake], drip,
    [all(kill(6), visit('B', 'C', 'A')), boxes(2)], stars(maxHits(2), noSprint)),
  178: regular(178, '融门入庭', 'nested', thaw, [coldSnap], volley,
    [boxes(3), all(time(55), eat(49))], stars(bestCombo(8), maxHits(1))),
  179: regular(179, '长堤抉择', 'causeway', frost, [brakePad, reprieve], siege,
    [visit('C', 'A', 'B'), any(kill(7), combo(9))], stars(minHp(2), noSprint)),
  180: regular(180, '飞桥夜巡', 'shelf', glide, [snowBridge], escort,
    [combo(8), all(visit('B', 'C', 'A'), time(75))], stars(maxHits(2), minHp(3), within(300))),
  181: regular(181, '分道寒锋', 'split', frost, [coldSnap, reprieve], ambush,
    [all(eat(46), combo(8)), kill(8)], stars(treasure(1), noSprint)),
  182: boss(182, '棱镜城主', 'offset', thaw, [iceWake, reprieve], volley,
    stars(maxHits(2), bestCombo(16)), {
      refuge: 'center', hpScale: 0.88, moves: ['frostNova', 'avalanche'],
      arenaRule: 'invert', summonKinds: [2],
    }),

  // 碎冰船坞 · 第 92–102 天，第 200 关练习
  183: regular(183, '归港浮筏', 'raft', frost, [brakePad, supply], drip,
    [all(boxes(3), visit('C', 'B')), combo(10)], stars(minHp(2), within(270))),
  184: regular(184, '舷梯冲锋', 'ladder', glide, [coldSnap, supply], rush,
    [all(combo(10), chargers(3)), time(60)], stars(maxHits(2), treasure(3))),
  185: regular(185, '航标旗湾', 'slalom', thaw, [snowBridge], relay,
    [hold('C', 9), all(visit('A', 'B', 'C'), shooters(2))], stars(bestCombo(8), noSprint)),
  186: regular(186, '斜坡尾流', 'cut', glide, [iceWake, supply], siege,
    [all(time(70), combo(10)), kill(6)], stars(minHp(2), maxHits(1))),
  187: regular(187, '碎冰跳板', 'steps', thaw, [brakePad], escort,
    [kill(5), visit('B', 'A'), eat(43)], stars(maxHits(2), noSprint)),
  188: regular(188, '锚轮栈桥', 'spokes', glide, [snowBridge], volley,
    [eat(45), all(boxes(3), time(65))], stars(minHp(2), within(270))),
  189: regular(189, '缆道追逐', 'loop', frost, [iceWake, reprieve], rush,
    [visit('B', 'A'), chargers(2)], stars(bestCombo(8), treasure(3))),
  190: regular(190, '入港缓流', 'merge', glide, [brakePad], relay,
    [all(hold('A', 8), kill(6)), boxes(3)], stars(maxHits(2), bestCombo(16))),
  191: regular(191, '双闸货仓', 'nested', thaw, [snowBridge, supply], siege,
    [all(eat(47), hold('C', 12))], stars(minHp(2), maxHits(0), within(300))),
  192: regular(192, '筏头守夜', 'raft', glide, [coldSnap], volley,
    [all(time(80), hold('A', 15))], stars(maxHits(2), bestCombo(16))),
  193: regular(193, '回弯补给', 'hairpin', thaw, [brakePad], drip,
    [kill(8), hold('C', 9), eat(47)], stars(minHp(2), within(270))),
  194: regular(194, '水手结', 'knot', frost, [iceWake, supply], ambush,
    [all(boxes(3), time(75)), visit('C', 'A', 'B')], stars(bestCombo(8), maxHits(0), within(300))),
  195: regular(195, '堤湾宝链', 'causeway', glide, [coldSnap], relay,
    [combo(11), boxes(3), hold('B', 11)], stars(maxHits(2), noSprint)),
  196: regular(196, '错门引航', 'offset', thaw, [brakePad], volley,
    [all(eat(41), hold('C', 12)), visit('A', 'B', 'C')], stars(minHp(2), treasure(3))),
  197: regular(197, '吊桥货梯', 'ladder', frost, [snowBridge, supply], siege,
    [visit('B', 'C', 'A'), all(hold('A', 10), boxes(2))], stars(bestCombo(8), minHp(3), within(300))),
  198: regular(198, '双渠冰库', 'split', thaw, [coldSnap], pincer,
    [combo(9), all(hold('B', 10), boxes(3))], stars(maxHits(2), within(270))),
  199: regular(199, '舵轮短巷', 'spokes', frost, [brakePad, reprieve], rush,
    [boxes(2), kill(5), eat(39)], stars(minHp(2), maxHits(1))),
  200: regular(200, '踏冰牵引', 'steps', glide, [iceWake], drip,
    [all(kill(8), time(80)), boxes(2)], stars(maxHits(2), noSprint)),
  201: regular(201, '崖棚哨兵', 'shelf', thaw, [snowBridge], relay,
    [hold('B', 16), shooters(2)], stars(minHp(2), bestCombo(16))),
  202: regular(202, '风旗补给', 'slalom', frost, [coldSnap, supply], siege,
    [all(time(80), eat(49)), boxes(2)], stars(bestCombo(8), noSprint)),
  203: regular(203, '回梭渡口', 'loop', glide, [brakePad], escort,
    [eat(57), visit('B', 'A')], stars(treasure(1), bestCombo(16))),
  204: boss(204, '浮冰领航员', 'raft', frost, [iceWake, reprieve], pincer,
    stars(maxHits(2), within(270)), {
      refuge: 'outerRing', hpScale: 0.94, moves: ['iceLance', 'avalanche'],
      arenaRule: 'collapse', summonKinds: [0, 1],
    }),

  // 冰绳竞渡 · 第 103–111 天，第 218 关练习
  205: regular(205, '首弯争先', 'hairpin', glide, [coldSnap, supply], drip,
    [all(visit('B', 'A'), kill(5)), combo(9)], stars(minHp(2), maxHits(1))),
  206: regular(206, '绳结飞桥', 'knot', thaw, [snowBridge, reprieve], ambush,
    [all(combo(9), kill(9)), visit('B', 'C', 'A')], stars(treasure(1), minHp(3), within(300))),
  207: regular(207, '长堤射手', 'causeway', glide, [brakePad], volley,
    [all(boxes(2), shooters(3)), time(70)], stars(maxHits(2), bestCombo(16))),
  208: regular(208, '斜坡避锋', 'cut', frost, [iceWake, supply], rush,
    [all(time(80), chargers(3)), visit('B', 'C', 'A')], stars(treasure(1), maxHits(0), within(300))),
  209: regular(209, '双环接力', 'nested', thaw, [snowBridge], relay,
    [all(kill(8), combo(10)), eat(49)], stars(minHp(2), within(270))),
  210: regular(210, '分道冰亭', 'split', frost, [coldSnap], escort,
    [hold('B', 13), boxes(3), eat(46)], stars(maxHits(2), noSprint)),
  211: regular(211, '横梯终点', 'ladder', thaw, [brakePad, supply], siege,
    [all(time(55), kill(5)), hold('C', 11)], stars(minHp(2), within(270))),
  212: regular(212, '跳岛取旗', 'steps', glide, [snowBridge], drip,
    [visit('C', 'B', 'A'), all(combo(8), boxes(3))], stars(maxHits(2), noSprint)),
  213: regular(213, '崖架巡线', 'shelf', thaw, [coldSnap, supply], rush,
    [hold('B', 9), visit('C', 'A'), kill(7)], stars(treasure(1), maxHits(1))),
  214: regular(214, '轮心岔路', 'spokes', glide, [iceWake], pincer,
    [boxes(2), any(kill(6), combo(10))], stars(minHp(2), within(270))),
  215: regular(215, '雪桥汇流', 'merge', frost, [snowBridge, reprieve], ambush,
    [all(eat(44), visit('A', 'C', 'B')), combo(9)], stars(maxHits(2), noSprint)),
  216: regular(216, '外弯藏箱', 'hairpin', glide, [brakePad], relay,
    [kill(7), all(hold('C', 11), boxes(3))], stars(minHp(2), bestCombo(16))),
  217: regular(217, '门前连珠', 'offset', thaw, [coldSnap, supply], rush,
    [all(combo(9), hold('A', 12))], stars(treasure(1), minHp(3), within(300))),
  218: regular(218, '绳桥暖岸', 'knot', frost, [snowBridge], pincer,
    [hold('C', 9), all(eat(47), kill(7))], stars(bestCombo(8), within(270))),
  219: regular(219, '冰筏换道', 'raft', thaw, [iceWake, reprieve], ambush,
    [all(eat(49), kill(8)), visit('B', 'A', 'C')], stars(minHp(2), maxHits(0), within(300))),
  220: regular(220, '切弯取舍', 'cut', frost, [brakePad], volley,
    [kill(7), any(eat(39), combo(11))], stars(treasure(1), minHp(3), within(300))),
  221: regular(221, '双道连击', 'split', thaw, [coldSnap], relay,
    [boxes(3), all(combo(10), kill(9))], stars(minHp(2), within(270))),
  222: boss(222, '绳桥猎手', 'ladder', frost, [iceWake, reprieve], pincer,
    stars(bestCombo(8), maxHits(1)), {
      refuge: 'center', hpScale: 1, moves: ['avalanche', 'frostNova'],
      arenaRule: 'split', summonKinds: [2, 0],
    }),

  // 冰晶高塔 · 第 112–122 天，第 240 关练习
  223: regular(223, '双环塔门', 'nested', glide, [brakePad, supply], escort,
    [combo(9), visit('C', 'A'), kill(8)], stars(minHp(2), treasure(3))),
  224: regular(224, '浮阶架桥', 'steps', thaw, [snowBridge, supply], siege,
    [time(70), any(boxes(2), chargers(3))], stars(maxHits(2), noSprint)),
  225: regular(225, '回梭望台', 'loop', glide, [coldSnap], drip,
    [visit('C', 'A'), hold('B', 16)], stars(bestCombo(8), treasure(3))),
  226: regular(226, '融水钟口', 'merge', frost, [iceWake, supply], rush,
    [all(hold('C', 15), time(65)), boxes(2)], stars(minHp(2), maxHits(0), within(300))),
  227: regular(227, '星轮天桥', 'spokes', thaw, [snowBridge], volley,
    [eat(41), hold('C', 13), kill(5)], stars(treasure(1), bestCombo(16))),
  228: regular(228, '高堤暗格', 'causeway', frost, [brakePad], pincer,
    [boxes(3), any(eat(36), shooters(2))], stars(bestCombo(8), minHp(3), within(300))),
  229: regular(229, '极光绳结', 'knot', glide, [coldSnap, supply], ambush,
    [all(time(65), visit('C', 'A', 'B')), combo(9)], stars(treasure(1), maxHits(1))),
  230: regular(230, '旗门哨塔', 'slalom', frost, [snowBridge], escort,
    [all(hold('B', 9), shooters(3)), time(55)], stars(bestCombo(8), minHp(3), within(300))),
  231: regular(231, '塔侧捷径', 'cut', thaw, [iceWake, supply], rush,
    [kill(7), boxes(3), hold('A', 9)], stars(minHp(2), maxHits(1))),
  232: regular(232, '双环巡卫', 'nested', glide, [coldSnap], relay,
    [all(visit('B', 'A', 'C'), combo(11)), kill(8)], stars(maxHits(2), within(270))),
  233: regular(233, '浮阶冷锋', 'steps', frost, [brakePad, supply], ambush,
    [combo(9), all(boxes(3), time(65))], stars(minHp(2), maxHits(1))),
  234: regular(234, '云上壁架', 'shelf', glide, [iceWake], drip,
    [all(time(65), hold('C', 13)), visit('B', 'A')], stars(treasure(1), within(270))),
  235: regular(235, '错门雪桥', 'offset', frost, [snowBridge, reprieve], rush,
    [kill(7), combo(9)], stars(minHp(2), maxHits(1))),
  236: regular(236, '汇流密库', 'merge', glide, [brakePad], pincer,
    [eat(42), any(boxes(3), shooters(2))], stars(maxHits(2), bestCombo(16))),
  237: regular(237, '冰柱弯道', 'hairpin', thaw, [coldSnap, reprieve], siege,
    [boxes(3), chargers(2)], stars(bestCombo(8), maxHits(1))),
  238: regular(238, '天堤折返', 'causeway', frost, [iceWake], relay,
    [visit('B', 'C', 'A'), hold('A', 9), kill(7)], stars(treasure(1), noSprint)),
  239: regular(239, '回梭争光', 'loop', glide, [snowBridge, supply], rush,
    [all(combo(9), kill(8)), hold('A', 13)], stars(maxHits(2), minHp(3), within(300))),
  240: regular(240, '融口急转', 'split', thaw, [brakePad], drip,
    [eat(43), combo(8), boxes(3)], stars(minHp(2), noSprint)),
  241: regular(241, '霜环长夜', 'nested', frost, [iceWake], volley,
    [time(65), visit('B', 'A', 'C'), kill(7)], stars(bestCombo(8), within(270))),
  242: regular(242, '筏桥观星', 'raft', glide, [coldSnap, supply], ambush,
    [hold('B', 15), visit('C', 'A')], stars(maxHits(2), treasure(3))),
  243: regular(243, '破晓横切', 'cut', frost, [brakePad], escort,
    [kill(6), combo(10), boxes(2)], stars(minHp(2), noSprint)),
  244: boss(244, '冰晶雪怪', 'slalom', thaw, [iceWake, reprieve], drip,
    stars(maxHits(2), minHp(3), within(300)), {
      refuge: 'diagonal', hpScale: 1.08, moves: ['frostNova', 'iceLance', 'avalanche'],
      arenaRule: 'overload', summonKinds: [1, 2],
    }),
} satisfies ChapterPack<2>
