import { worldEnvs } from '../worlds'
import {
  CHAPTERS,
  type BossLevel,
  type BossNumber,
  type BossPhase,
  type BossVariant,
  type ChapterPack,
  type Ecology,
  type EnemyWave,
  type LevelNumber,
  type RegularLevel,
  type Routes,
  type StarChallenge,
  type WavePlan,
} from './types'

type Stage = RegularLevel<3>
type Altar = BossLevel<3>
const chapter = CHAPTERS[3]

function path(laneWidthPx: number, obstacleBudget: number, ...landmarks: Routes[3]['landmarks']) {
  return { laneWidthPx, obstacleBudget, landmarks }
}

// 祭坛也占用一个路线位。按地形留出不同宽度的换道空间和地标顺序。
const floors: readonly Routes[3][] = [
  { kind: 'diagonalCanyon', variant: 'saddle', ...path(156, 5, 'A', 'B', 'C') },
  { kind: 'bunker', variant: 'pillars', ...path(144, 8, 'B', 'A', 'C') },
  { kind: 'caldera', variant: 'rim', ...path(164, 6, 'C', 'A', 'B') },
  { kind: 'lavaDelta', variant: 'tributaries', ...path(136, 6, 'A', 'C', 'B') },
  { kind: 'foundry', variant: 'forge', ...path(152, 7, 'B', 'C', 'A') },
  { kind: 'diagonalCanyon', variant: 'fault', ...path(148, 6, 'C', 'B', 'A') },
  { kind: 'bunker', variant: 'pockets', ...path(132, 7, 'A', 'C', 'B') },
  { kind: 'caldera', variant: 'crater', ...path(172, 5, 'B', 'C', 'A') },
  { kind: 'lavaDelta', variant: 'levee', ...path(144, 7, 'C', 'B', 'A') },
  { kind: 'foundry', variant: 'chimneys', ...path(140, 9, 'B', 'A', 'C') },
  { kind: 'diagonalCanyon', variant: 'scree', ...path(136, 8, 'C', 'A', 'B') },
  { kind: 'bunker', variant: 'baffles', ...path(128, 9, 'A', 'B', 'C') },
  { kind: 'caldera', variant: 'tongues', ...path(148, 7, 'C', 'B', 'A') },
  { kind: 'lavaDelta', variant: 'estuary', ...path(160, 5, 'A', 'B', 'C') },
  { kind: 'foundry', variant: 'kilns', ...path(144, 8, 'B', 'C', 'A') },
]

const eruption: Ecology<3> = { kind: 'eruption', periodSec: 16, warningSec: 2, activeSec: 4 }
const lavaTide: Ecology<3> = { kind: 'lavaTide', periodSec: 22, warningSec: 3, activeSec: 6 }
const steam: Ecology<3> = { kind: 'steam', periodSec: 18, warningSec: 2, activeSec: 5 }
const climates = [lavaTide, eruption, eruption, steam, steam, lavaTide]

// 「熔脉断层」逐关表的词缀和辅助每四关重复一次，与六关生态周期错开。
const aftershock = { kind: 'aftershock', delaySec: 3 } as const
const heatSink = { kind: 'heatSink', coolSec: 6 } as const
const reprieve = { kind: 'reprieve', quietSec: 4 } as const
const supply = { kind: 'supply', everySec: 18 } as const
const modifiers: readonly Stage['mutators'][] = [
  [aftershock, reprieve],
  [heatSink, supply],
  [aftershock, supply],
  [heatSink, reprieve],
]

const survive: Stage['objectives'] = [
  { mode: 'single', goals: [{ goal: 'eat', target: 58 }] },
  { mode: 'single', goals: [{ goal: 'time', target: 170 }] },
]
const salvage: Stage['objectives'] = [
  {
    mode: 'all',
    goals: [
      { goal: 'treasure', target: 6 },
      { goal: 'kill', enemy: 'charger', target: 20 },
    ],
  },
]
// 表中未标数量的 kill 沿用 worlds.ts 分段狩猎目标 13 + world × 2。
const gates: Stage['objectives'] = [
  { mode: 'single', goals: [{ goal: 'kill', target: 13 + chapter.world * 2 }] },
  { mode: 'single', goals: [{ goal: 'reachGates', target: 3 }] },
]
const sharpshooters: Stage['objectives'] = [
  {
    mode: 'all',
    goals: [
      { goal: 'kill', enemy: 'sniper', target: 12 },
      { goal: 'combo', target: 22 },
    ],
  },
]

function timed(seconds: number, a: StarChallenge, b: StarChallenge): Stage['stars'] {
  return { second: { kind: 'finishWithin', seconds }, third: [a, b] }
}
const combo = (target: number): StarChallenge => ({ kind: 'bestCombo', target })
const hits = (target: number): StarChallenge => ({ kind: 'maxHits', target })
const treasure = (target: number): StarChallenge => ({ kind: 'treasure', target })
const noSprint = { kind: 'noSprint' } as const

// 第 4.3 节的八关节奏。每种目标分别配两种波型和两套星标。
const encounters = [
  { objectives: survive, rhythm: 'siege', stars: timed(210, hits(0), treasure(4)) },
  { objectives: salvage, rhythm: 'drip', stars: timed(200, combo(22), noSprint) },
  { objectives: gates, rhythm: 'rush', stars: timed(190, hits(0), combo(26)) },
  { objectives: sharpshooters, rhythm: 'siege', stars: timed(180, treasure(6), noSprint) },
  { objectives: salvage, rhythm: 'relay', stars: timed(170, hits(0), combo(30)) },
  { objectives: survive, rhythm: 'rush', stars: timed(240, hits(2), combo(14)) },
  { objectives: sharpshooters, rhythm: 'drip', stars: timed(230, hits(1), treasure(3)) },
  { objectives: gates, rhythm: 'relay', stars: timed(220, noSprint, combo(18)) },
] as const

function phase(move: BossPhase<3>['move'], warningSec: number, recoverySec: number): BossPhase<3> {
  return { move, warningSec, recoverySec }
}

interface Guardian extends Pick<BossVariant<3>, 'name' | 'summonKinds'> {
  refuge: Altar['terrain']['refuge']
  phases: readonly [BossPhase<3>, BossPhase<3>, BossPhase<3>]
  stars: Altar['stars']
}

// 依次为出场、半血、四分之一血。前一关预演出场技能的预警时长。
const guardians: Record<BossNumber<3>, Guardian> = {
  264: {
    name: '熔脉霸主',
    refuge: 'outerRing',
    summonKinds: ['shooter', 'grazer'],
    phases: [phase('magmaMark', 2.2, 2.95), phase('cinderWall', 1.9, 2.6), phase('lavaSlam', 1.6, 2.25)],
    stars: timed(170, hits(0), combo(29)),
  },
  280: {
    name: '灰烬门神',
    refuge: 'sideBays',
    summonKinds: ['warden', 'charger'],
    phases: [phase('cinderWall', 2.1, 2.85), phase('lavaSlam', 1.8, 2.5), phase('magmaMark', 1.5, 2.15)],
    stars: timed(160, hits(0), combo(24)),
  },
  304: {
    name: '蒸汽巨钳',
    refuge: 'center',
    summonKinds: ['splitter', 'shooter'],
    phases: [phase('cinderWall', 2, 2.75), phase('magmaMark', 1.7, 2.4), phase('lavaSlam', 1.4, 2.05)],
    stars: timed(160, hits(0), combo(27)),
  },
  322: {
    name: '断层炎龙',
    refuge: 'diagonal',
    summonKinds: ['charger', 'sniper'],
    phases: [phase('lavaSlam', 1.95, 2.7), phase('magmaMark', 1.65, 2.35), phase('cinderWall', 1.35, 2)],
    stars: timed(160, hits(0), combo(24)),
  },
  344: {
    name: '炉心审判官',
    refuge: 'outerRing',
    summonKinds: ['sniper', 'elite'],
    phases: [
      phase('lavaSlam', 1.85, 2.55),
      phase('cinderWall', 1.55, 2.2),
      phase('magmaMark', 1.25, 1.85),
    ],
    stars: timed(180, hits(0), combo(25)),
  },
  366: {
    name: '夏至火山王',
    refuge: 'sideBays',
    summonKinds: ['grazer', 'elite', 'charger'],
    phases: [
      phase('magmaMark', 1.75, 2.45),
      phase('lavaSlam', 1.45, 2.1),
      phase('cinderWall', 1.15, 1.75),
    ],
    stars: timed(170, hits(0), combo(26)),
  },
}

const compass = ['north', 'east', 'south', 'west'] as const

function wave(atSec: number, entry: EnemyWave['entry'], ...enemies: EnemyWave['enemies']): EnemyWave {
  return { atSec, entry, enemies }
}

function wavePlan(
  number: LevelNumber<3>,
  encounter: (typeof encounters)[number],
  ecology: Ecology<3>,
): WavePlan {
  const index = number - chapter.levels[0]
  const upcoming = chapter.bosses.find((n) => n === number + 1)
  const resting = chapter.bosses.some((n) => n === number - 1)
  const boss = chapter.bosses.some((n) => n === number)
  const { rhythm } = encounter
  const primary = encounter.objectives[0].goals[0].goal
  // 相同节奏再次出现时换进攻方向，每次重访路线时改变包抄侧。
  const direction = (index + Math.floor(index / encounters.length)) % 4
  const front = compass[direction]
  const rear = compass[(direction + 2) % 4]
  const flank = compass[(direction + (Math.floor(index / floors.length) % 2 ? 3 : 1)) % 4]
  const warningSec = upcoming ? guardians[upcoming].phases[0].warningSec : resting ? 3 : 2
  const maxAlive = resting || upcoming ? 4 : rhythm === 'siege' ? 7 : 6
  // 用热区持续时间安排第二个方向的出兵时机，突袭和接力可提前切入。
  const shift = 3 + ecology.activeSec

  function cycle(periodSec: number, ...waves: WavePlan['waves']): WavePlan {
    return { rhythm, periodSec, warningSec, maxAlive, waves }
  }

  switch (rhythm) {
    case 'siege':
      if (boss) {
        return cycle(
          13,
          wave(3, front, 'warden', 'sniper'),
          wave(5, flank, 'warden'),
          wave(shift, rear, 'sniper'),
          wave(shift + 3, front, 'warden'),
        )
      }
      return cycle(
        16,
        wave(3, front, 'warden', 'sniper'),
        wave(shift, rear, 'warden'),
        wave(shift + 3, flank, 'sniper'),
      )
    case 'rush':
      return primary === 'kill'
        ? cycle(14, wave(3, front, 'charger'), wave(5, flank, 'charger'), wave(shift, rear, 'charger'))
        : cycle(
            boss ? 11 : 16,
            wave(3, rear, 'charger'),
            wave(shift - 2, front, 'charger'),
            wave(shift, flank, 'charger'),
          )
    case 'relay':
      // 祭坛后的寻宝关已有 4 秒歇息，保留原周期，让第 20 只冲锋怪在限时前留足出场时间。
      return primary === 'treasure'
        ? cycle(
            12,
            wave(3, front, 'grazer'),
            wave(shift - 2, flank, 'sniper'),
            wave(shift + 1, rear, 'charger', 'charger'),
          )
        : cycle(
            16,
            wave(3, rear, 'grazer'),
            wave(shift, flank, 'sniper'),
            wave(shift + 3, front, 'charger'),
          )
    case 'drip': {
      // 三批追兵之间补足定向猎杀的兵种。祭坛不需要任务兵。
      const a = wave(3, front, 'grazer')
      const b = wave(shift, flank, 'grazer')
      const c = wave(13, rear, 'grazer')
      if (boss) return cycle(18, a, b, c)
      return primary === 'treasure'
        ? cycle(
            16,
            a,
            wave(5, rear, 'charger'),
            b,
            wave(10, front, 'charger'),
            c,
            wave(15, 'far', 'charger'),
          )
        : cycle(resting ? 21 : 18, a, wave(6, 'far', 'sniper'), b, wave(11, front, 'sniper'), c)
    }
  }
}

function stageData(number: LevelNumber<3>) {
  const index = number - chapter.levels[0]
  const floor = floors[index % floors.length]
  const encounter = encounters[index % encounters.length]
  const ecology = climates[index % climates.length]
  return {
    seed: 8001 + (number - 1) * 1637,
    terrain: floor,
    ecology,
    mutators: modifiers[index % modifiers.length],
    waves: wavePlan(number, encounter, ecology),
    objectives: encounter.objectives,
    stars: encounter.stars,
  }
}

function regular(number: Exclude<LevelNumber<3>, BossNumber<3>>, name: string): Stage {
  return { kind: 'regular', name, ...stageData(number) }
}

function altar(number: BossNumber<3>): Altar {
  const opening = stageData(number)
  const { name, refuge, phases, summonKinds, stars } = guardians[number]
  const env = worldEnvs[chapter.world]
  const rank = chapter.bosses.indexOf(number)
  // 祭坛保留原路线和登场前波型，换成独立的首领目标和星标。
  return {
    ...opening,
    kind: 'boss',
    name,
    terrain: { kind: 'bossAltar', floor: opening.terrain, refuge },
    objectives: [{ goal: 'boss', target: 1 }],
    boss: {
      id: 'cinderBehemoth',
      name,
      env: {
        ...env,
        bossHp: env.bossHp + rank * 4,
        bossSkillInterval: env.bossSkillInterval - rank * 0.25,
      },
      arenaRule: 'rotate',
      phases,
      summonKinds,
    },
    stars,
  }
}

export const pack3 = {
  // 第 123–132 天 · 沿潮痕下到锻炉
  245: regular(245, '熔潮鞍口'),
  246: regular(246, '石柱藏宝间'),
  247: regular(247, '环山三道关'),
  248: regular(248, '雾中交叉火力'),
  249: regular(249, '锻台下的宝箱'),
  250: regular(250, '逆潮翻断崖'),
  251: regular(251, '暗堡枪眼'),
  252: regular(252, '穿越喷火坑'),
  253: regular(253, '赤堤守夜'),
  254: regular(254, '白烟寻宝'),
  255: regular(255, '乱石坡开路'),
  256: regular(256, '绕墙避火线'),
  257: regular(257, '火舌夺金'),
  258: regular(258, '河口飞火'),
  259: regular(259, '窑背伏兵'),
  260: regular(260, '雾锁山隘'),
  261: regular(261, '汽柱迷阵'),
  262: regular(262, '沿环岸拾遗'),
  263: regular(263, '支流引火'),
  264: altar(264),

  // 第 133–140 天 · 穿过灰烬关隘
  265: regular(265, '裂谷拾金'),
  266: regular(266, '雾堡藏身处'),
  267: regular(267, '坑底冷枪'),
  268: regular(268, '踏浪过三桥'),
  269: regular(269, '烟囱下的潮声'),
  270: regular(270, '火雨淘金'),
  271: regular(271, '折墙突围'),
  272: regular(272, '雾里三叉口'),
  273: regular(273, '失落的渡船'),
  274: regular(274, '窑群追潮'),
  275: regular(275, '鞍口对狙'),
  276: regular(276, '穿柱叩关'),
  277: regular(277, '火山边的晚餐'),
  278: regular(278, '雾汊打捞'),
  279: regular(279, '锻炉破阵'),
  280: altar(280),

  // 第 141–152 天 · 在蒸汽和掩体间换位
  281: regular(281, '潮退见暗仓'),
  282: regular(282, '熔坑急行'),
  283: regular(283, '长堤哨位'),
  284: regular(284, '烟道接力'),
  285: regular(285, '迷雾碎坡'),
  286: regular(286, '墙脚漂来的箱子'),
  287: regular(287, '火舌间的闸口'),
  288: regular(288, '滩头封锁线'),
  289: regular(289, '窑火接宝'),
  290: regular(290, '白雾翻山'),
  291: regular(291, '柱间回声'),
  292: regular(292, '逆流过外环'),
  293: regular(293, '分汊守滩'),
  294: regular(294, '火花下的矿箱'),
  295: regular(295, '断崖踏火'),
  296: regular(296, '密室里的准星'),
  297: regular(297, '雾坑寻矿'),
  298: regular(298, '漫堤前一刻'),
  299: regular(299, '高炉暗哨'),
  300: regular(300, '碎岩三重门'),
  301: regular(301, '火光照折墙'),
  302: regular(302, '热雾夺宝'),
  303: regular(303, '河口分兵'),
  304: altar(304),

  // 第 153–161 天 · 迎着熔河追击
  305: regular(305, '潮头驮队'),
  306: regular(306, '熔柱间觅食'),
  307: regular(307, '环崖瞭望台'),
  308: regular(308, '白汽三岔路'),
  309: regular(309, '锻台守粮'),
  310: regular(310, '裂岸沉箱'),
  311: regular(311, '水线下的暗门'),
  312: regular(312, '火坑交火'),
  313: regular(313, '堤坝运金'),
  314: regular(314, '浓烟中穿行'),
  315: regular(315, '雾坡猎手'),
  316: regular(316, '潮墙换道'),
  317: regular(317, '三股熔流'),
  318: regular(318, '喷泉边的货船'),
  319: regular(319, '窑巷破门'),
  320: regular(320, '双谷烟幕'),
  321: regular(321, '石柱间诱冲'),
  322: altar(322),

  // 第 162–172 天 · 从碎坡潜入炉心
  323: regular(323, '浅汊静候'),
  324: regular(324, '火砧开道'),
  325: regular(325, '断层余烬'),
  326: regular(326, '暗格里的火种'),
  327: regular(327, '穿雾出坑'),
  328: regular(328, '堤岸狙击线'),
  329: regular(329, '烟塔潮市'),
  330: regular(330, '滚石避火'),
  331: regular(331, '赤墙瞄准镜'),
  332: regular(332, '蒸汽开缺口'),
  333: regular(333, '扇滩守渡'),
  334: regular(334, '潮湿的旧窑'),
  335: regular(335, '鞍峰浪涌'),
  336: regular(336, '火柱间的视线'),
  337: regular(337, '环山运宝'),
  338: regular(338, '雾河奔流'),
  339: regular(339, '铁砧后伏击'),
  340: regular(340, '潮过断桥'),
  341: regular(341, '避潮地堡'),
  342: regular(342, '熔坑捡漏'),
  343: regular(343, '长堤破哨'),
  344: altar(344),

  // 第 173–183 天 · 夏至前的最后一潮
  345: regular(345, '碎坡晨雾'),
  346: regular(346, '潮声绕墙'),
  347: regular(347, '熔流十字线'),
  348: regular(348, '河口解围'),
  349: regular(349, '三窑不熄'),
  350: regular(350, '雾岭宝匣'),
  351: regular(351, '石林闯关'),
  352: regular(352, '外环潮汛'),
  353: regular(353, '逐浪寻箱'),
  354: regular(354, '锻台火雨'),
  355: regular(355, '断崖伏枪'),
  356: regular(356, '雾堡出击'),
  357: regular(357, '蒸汽围城'),
  358: regular(358, '长堤遗宝'),
  359: regular(359, '烟塔截流'),
  360: regular(360, '赤坡围猎'),
  361: regular(361, '墙后金光'),
  362: regular(362, '热雾赶路'),
  363: regular(363, '河滩最后一枪'),
  364: regular(364, '潮涌窑门'),
  365: regular(365, '鞍口长夜'),
  366: altar(366),
} satisfies ChapterPack<3>
