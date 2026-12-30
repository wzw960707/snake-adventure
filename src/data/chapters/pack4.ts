import { worldEnvs } from '../worlds'
import {
  CHAPTERS,
  type Anchor,
  type BossAltar,
  type BossLevel,
  type BossNumber,
  type BossVariant,
  type ChapterPack,
  type Ecology,
  type EnemyWave,
  type LevelNumber,
  type ObjectivePhase,
  type RegularLevel,
  type Routes,
  type StarChallenge,
  type WavePlan,
} from './types'

const chapter = CHAPTERS[4]

function lane(laneWidthPx: number, obstacleBudget: number, ...landmarks: [Anchor, Anchor, Anchor]) {
  return { laneWidthPx, obstacleBudget, landmarks }
}

// 祭坛仍占用当前路线的槽位，下一关继续沿表前进。
const routes = [
  { kind: 'portalRooms', variant: 'mirror', ...lane(144, 3, 'A', 'B', 'C') },
  { kind: 'figureEight', variant: 'waist', ...lane(120, 3, 'A', 'C', 'B') },
  { kind: 'orbitalRings', variant: 'tangent', ...lane(132, 4, 'B', 'A', 'C') },
  { kind: 'starHub', variant: 'spokes', ...lane(124, 4, 'C', 'B', 'A') },
  { kind: 'cometFan', variant: 'tail', ...lane(136, 3, 'B', 'C', 'A') },
  { kind: 'portalRooms', variant: 'corners', ...lane(120, 4, 'C', 'A', 'B') },
  { kind: 'figureEight', variant: 'overpass', ...lane(128, 3, 'B', 'C', 'A') },
  { kind: 'orbitalRings', variant: 'eccentric', ...lane(120, 4, 'A', 'C', 'B') },
  { kind: 'starHub', variant: 'satellites', ...lane(140, 4, 'A', 'B', 'C') },
  { kind: 'cometFan', variant: 'wings', ...lane(124, 4, 'C', 'B', 'A') },
  { kind: 'portalRooms', variant: 'lobby', ...lane(152, 3, 'B', 'A', 'C') },
  { kind: 'figureEight', variant: 'lobes', ...lane(120, 4, 'C', 'A', 'B') },
  { kind: 'orbitalRings', variant: 'moons', ...lane(128, 3, 'C', 'B', 'A') },
  { kind: 'starHub', variant: 'binary', ...lane(120, 4, 'B', 'C', 'A') },
  { kind: 'cometFan', variant: 'shards', ...lane(120, 4, 'A', 'B', 'C') },
] satisfies Routes[4][]

const gravity = { kind: 'gravity', periodSec: 19, warningSec: 2, activeSec: 5 } as const
const wormhole = { kind: 'wormhole', periodSec: 22, warningSec: 3, activeSec: 10 } as const
const meteors = { kind: 'meteors', periodSec: 21, warningSec: 3, activeSec: 4 } as const
const skies = [gravity, wormhole, wormhole, meteors, meteors, gravity] satisfies Ecology<4>[]

// §4.4 的逐关表只列出这两种主词缀，辅助窗口与主词缀独立换相。
const slingshot = { kind: 'slingshot', speedFactor: 1.2 } as const
const returnGate = { kind: 'returnGate', cooldownSec: 3 } as const
const supply = { kind: 'supply', everySec: 18 } as const
const reprieve = { kind: 'reprieve', quietSec: 4 } as const
const mutators = [
  [slingshot, supply],
  [returnGate, reprieve],
  [slingshot, reprieve],
  [returnGate, supply],
] satisfies RegularLevel<4>['mutators'][]

// 表中「+」的两项目标在同一段累计。
const trace: ObjectivePhase = {
  mode: 'all',
  goals: [
    { goal: 'combo', target: 26 },
    { goal: 'visit', route: ['A', 'C'] },
  ],
}
const intercept: ObjectivePhase = {
  mode: 'all',
  goals: [
    { goal: 'kill', enemy: 'charger', target: 22 },
    { goal: 'combo', target: 20 },
  ],
}
const salvage: ObjectivePhase = {
  mode: 'all',
  goals: [
    { goal: 'treasure', target: 7 },
    { goal: 'kill', target: 24 },
  ],
}
const defend: ObjectivePhase = {
  mode: 'all',
  goals: [
    { goal: 'hold', anchor: 'B', seconds: 12 },
    { goal: 'kill', enemy: 'shooter', target: 16 },
  ],
}

const noSprint = { kind: 'noSprint' } as const
const maxHits = (target: number) => ({ kind: 'maxHits', target }) as const
const bestCombo = (target: number) => ({ kind: 'bestCombo', target }) as const
const treasure = (target: number) => ({ kind: 'treasure', target }) as const

function stars(seconds: number, a: StarChallenge, b: StarChallenge): RegularLevel<4>['stars'] {
  return { second: { kind: 'finishWithin', seconds }, third: [a, b] }
}

function wave(atSec: number, entry: EnemyWave['entry'], ...enemies: EnemyWave['enemies']): EnemyWave {
  return { atSec, entry, enemies }
}

// 同一目标有两种不同的来敌方式。指定击杀的敌人每轮都出现，留出漏杀余量。
const missions = [
  {
    objective: trace,
    stars: stars(200, bestCombo(22), noSprint),
    rhythm: 'ambush',
    periodSec: 18,
    waves: [wave(3, 'far', 'grazer'), wave(9, 'west', 'mimic', 'charger'), wave(11, 'east', 'grazer')],
  },
  {
    objective: intercept,
    stars: stars(190, maxHits(0), bestCombo(26)),
    rhythm: 'drip',
    periodSec: 16,
    waves: [wave(3, 'north', 'charger'), wave(8, 'east', 'charger'), wave(13, 'south', 'charger')],
  },
  {
    objective: salvage,
    stars: stars(180, treasure(6), noSprint),
    rhythm: 'escort',
    periodSec: 17,
    waves: [wave(3, 'west', 'warden', 'grazer'), wave(6, 'west', 'shooter'), wave(12, 'far', 'mimic')],
  },
  {
    objective: defend,
    stars: stars(170, maxHits(0), bestCombo(30)),
    rhythm: 'ambush',
    periodSec: 16,
    waves: [
      wave(3, 'far', 'shooter'),
      wave(9, 'north', 'shooter', 'grazer'),
      wave(11, 'south', 'shooter'),
    ],
  },
  {
    objective: intercept,
    stars: stars(240, maxHits(2), bestCombo(14)),
    rhythm: 'rush',
    periodSec: 15,
    waves: [wave(3, 'east', 'charger', 'charger'), wave(6, 'west', 'charger'), wave(9, 'far', 'grazer')],
  },
  {
    objective: trace,
    stars: stars(230, maxHits(1), treasure(3)),
    rhythm: 'escort',
    periodSec: 19,
    waves: [
      wave(3, 'south', 'grazer', 'warden'),
      wave(7, 'south', 'splitter'),
      wave(14, 'far', 'shooter'),
    ],
  },
  {
    objective: defend,
    stars: stars(220, noSprint, bestCombo(18)),
    rhythm: 'drip',
    periodSec: 17,
    waves: [wave(3, 'west', 'shooter'), wave(8, 'far', 'grazer'), wave(13, 'east', 'shooter')],
  },
  {
    objective: salvage,
    stars: stars(210, maxHits(0), treasure(4)),
    rhythm: 'rush',
    periodSec: 14,
    waves: [
      wave(3, 'north', 'charger', 'grazer'),
      wave(5, 'east', 'splitter'),
      wave(8, 'south', 'grazer'),
    ],
  },
] as const

const env = worldEnvs[chapter.world]
const encounters = {
  382: {
    refuge: 'outerRing',
    stars: stars(180, maxHits(0), bestCombo(25)),
    id: 'portalJellyfish',
    name: '虫洞水母',
    env: { ...env },
    phases: [
      { move: 'starfall', warningSec: 2.6, recoverySec: 2.8 },
      { move: 'blink', warningSec: 2.2, recoverySec: 2.4 },
      { move: 'satellite', warningSec: 1.8, recoverySec: 2.1 },
    ],
    summonKinds: ['grazer'],
    arenaRule: 'rotate',
  },
  406: {
    refuge: 'sideBays',
    stars: stars(180, maxHits(0), bestCombo(28)),
    id: 'mirrorHydra',
    name: '镜像双生体',
    env: { ...env, bossHp: 90, bossRadius: 36, bossSkillInterval: 6 },
    phases: [
      { move: 'starfall', warningSec: 2.5, recoverySec: 2.7 },
      { move: 'satellite', warningSec: 2.1, recoverySec: 2.3 },
      { move: 'blink', warningSec: 1.7, recoverySec: 2 },
    ],
    summonKinds: ['mimic', 'splitter'],
    arenaRule: 'split',
  },
  428: {
    refuge: 'center',
    stars: stars(170, maxHits(0), bestCombo(29)),
    id: 'tideSerpent',
    name: '轨道吞星者',
    env: { ...env, bossHp: 94, bossRadius: 39, bossSkillInterval: 5.9 },
    phases: [
      { move: 'blink', warningSec: 2.4, recoverySec: 2.6 },
      { move: 'satellite', warningSec: 2, recoverySec: 2.2 },
      { move: 'starfall', warningSec: 1.6, recoverySec: 1.9 },
    ],
    summonKinds: ['warden'],
    arenaRule: 'collapse',
  },
  446: {
    refuge: 'diagonal',
    stars: stars(170, maxHits(0), bestCombo(26)),
    id: 'arcArchon',
    name: '星门引航者',
    env: { ...env, bossHp: 96, bossRadius: 37, bossSkillInterval: 5.8 },
    phases: [
      { move: 'blink', warningSec: 2.3, recoverySec: 2.5 },
      { move: 'starfall', warningSec: 1.9, recoverySec: 2.1 },
      { move: 'satellite', warningSec: 1.5, recoverySec: 1.8 },
    ],
    summonKinds: ['shooter', 'grazer'],
    arenaRule: 'invert',
  },
  466: {
    refuge: 'outerRing',
    stars: stars(180, maxHits(0), bestCombo(25)),
    id: 'meteorDragon',
    name: '彗尾猎王',
    env: { ...env, bossHp: 100, bossRadius: 38, bossSkillInterval: 5.6 },
    phases: [
      { move: 'starfall', warningSec: 2.2, recoverySec: 2.4 },
      { move: 'blink', warningSec: 1.8, recoverySec: 2 },
      { move: 'satellite', warningSec: 1.4, recoverySec: 1.7 },
    ],
    summonKinds: ['charger', 'sniper'],
    arenaRule: 'split',
  },
  488: {
    refuge: 'sideBays',
    stars: stars(170, maxHits(0), bestCombo(26)),
    id: 'clockworkOracle',
    name: '群星终局体',
    env: { ...env, bossHp: 106, bossRadius: 40, bossSkillInterval: 5.5 },
    phases: [
      { move: 'blink', warningSec: 2.1, recoverySec: 2.3 },
      { move: 'satellite', warningSec: 1.7, recoverySec: 1.9 },
      { move: 'starfall', warningSec: 1.3, recoverySec: 1.6 },
    ],
    summonKinds: ['elite', 'warden'],
    arenaRule: 'overload',
  },
} satisfies Record<
  BossNumber<4>,
  BossVariant<4> & {
    refuge: BossAltar<4>['refuge']
    stars: BossLevel<4>['stars']
  }
>

const compass = ['north', 'east', 'south', 'west'] as const

function prepare(level: LevelNumber<4>) {
  const index = level - chapter.levels[0]
  const route = routes[index % routes.length]
  const mission = missions[index % missions.length]
  const next = chapter.bosses.find((boss) => level === boss - 1)
  const preview = next === undefined ? undefined : encounters[next]
  const afterBoss = index === 0 || chapter.bosses.some((boss) => level === boss + 1)
  const buffer = preview !== undefined || afterBoss
  const turn = Math.floor(index / missions.length) % compass.length
  function rotate(wave: EnemyWave): EnemyWave {
    if (wave.entry === 'far') return wave
    return { ...wave, entry: compass[(compass.indexOf(wave.entry) + turn) % compass.length] }
  }

  // 祭坛前先练习首招的预警节拍和一种召唤物，战后再降低出场密度。
  const [first, ...rest] = mission.waves
  const opening = rotate(first)
  const waves: WavePlan = {
    rhythm: mission.rhythm,
    periodSec: mission.periodSec + (afterBoss ? 4 : preview ? 2 : 0),
    warningSec: preview?.phases[0].warningSec ?? (afterBoss ? 2.5 : 2),
    maxAlive: buffer ? 5 : level % 2 ? 7 : 9,
    waves: [
      preview ? wave(opening.atSec, opening.entry, preview.summonKinds[0], ...opening.enemies) : opening,
      ...rest.map(rotate),
    ],
  }
  return {
    floor: buffer
      ? { ...route, laneWidthPx: route.laneWidthPx + 16, obstacleBudget: route.obstacleBudget - 2 }
      : route,
    mission,
    seed: 8001 + (level - 1) * 1637,
    ecology: skies[index % skies.length],
    mutators: mutators[index % mutators.length],
    waves,
  }
}

function regular(level: Exclude<LevelNumber<4>, BossNumber<4>>, name: string): RegularLevel<4> {
  const { floor, mission, ...data } = prepare(level)
  return {
    ...data,
    name,
    kind: 'regular',
    terrain: floor,
    objectives: [mission.objective],
    stars: mission.stars,
  }
}

// 祭坛行的目标组合供登场前练习，通关条件始终是击败首领。
function altar(
  level: BossNumber<4>,
): BossLevel<4> & { readonly leadInObjectives: RegularLevel<4>['objectives'] } {
  const { refuge, stars, ...boss } = encounters[level]
  const { floor, mission, ...data } = prepare(level)
  return {
    ...data,
    kind: 'boss',
    name: boss.name,
    terrain: { kind: 'bossAltar', floor: { ...floor, laneWidthPx: 160 }, refuge },
    leadInObjectives: [mission.objective],
    objectives: [{ goal: 'boss', target: 1 }],
    stars,
    boss,
  }
}

export const pack4 = {
  // 第 184–191 天
  367: regular(367, '镜门初航'),
  368: regular(368, '狭腰截击'),
  369: regular(369, '切点拾遗'),
  370: regular(370, '星芒哨站'),
  371: regular(371, '追逐彗尾'),
  372: regular(372, '转角星链'),
  373: regular(373, '天桥守望'),
  374: regular(374, '偏心宝库'),
  375: regular(375, '卫星接力'),
  376: regular(376, '双翼突围'),
  377: regular(377, '失物大厅'),
  378: regular(378, '双瓣防线'),
  379: regular(379, '小月追兵'),
  380: regular(380, '双星引力弓'),
  381: regular(381, '碎星灯塔'),
  382: altar(382),

  // 第 192–203 天
  383: regular(383, '交叉星迹'),
  384: regular(384, '切线奔袭'),
  385: regular(385, '星轮货舱'),
  386: regular(386, '长尾信标'),
  387: regular(387, '四角伏兵'),
  388: regular(388, '飞桥连珠'),
  389: regular(389, '远星哨卡'),
  390: regular(390, '卫星打捞队'),
  391: regular(391, '掠翼流光'),
  392: regular(392, '前厅遭遇战'),
  393: regular(393, '双湾沉船'),
  394: regular(394, '环月守军'),
  395: regular(395, '双子夹击'),
  396: regular(396, '星屑引路'),
  397: regular(397, '镜中堡垒'),
  398: regular(398, '腰带藏宝图'),
  399: regular(399, '擦肩的星轨'),
  400: regular(400, '辐条追猎'),
  401: regular(401, '尾焰余金'),
  402: regular(402, '角门哨兵'),
  403: regular(403, '高架迎击'),
  404: regular(404, '近星弧线'),
  405: regular(405, '伴星观测台'),
  406: altar(406),

  // 第 204–214 天
  407: regular(407, '穿堂星光'),
  408: regular(408, '双环围猎'),
  409: regular(409, '月背密藏'),
  410: regular(410, '双星交界'),
  411: regular(411, '碎片突击队'),
  412: regular(412, '倒影接龙'),
  413: regular(413, '咽喉据点'),
  414: regular(414, '两环之间'),
  415: regular(415, '点亮星芒'),
  416: regular(416, '彗尾逆行'),
  417: regular(417, '拐角暗箱'),
  418: regular(418, '守住桥头'),
  419: regular(419, '偏轨冲锋'),
  420: regular(420, '绕星采光'),
  421: regular(421, '侧翼屏障'),
  422: regular(422, '中庭寻宝'),
  423: regular(423, '双瓣花环'),
  424: regular(424, '月影猎场'),
  425: regular(425, '双子遗珍'),
  426: regular(426, '碎星前哨'),
  427: regular(427, '镜门拦截网'),
  428: altar(428),

  // 第 215–223 天
  429: regular(429, '相切驿站'),
  430: regular(430, '星轮秘匣'),
  431: regular(431, '尾迹串珠'),
  432: regular(432, '折角反击'),
  433: regular(433, '星桥货运线'),
  434: regular(434, '远日守卫'),
  435: regular(435, '卫星追缉令'),
  436: regular(436, '展翼飞渡'),
  437: regular(437, '门厅驻防'),
  438: regular(438, '双湾金砂'),
  439: regular(439, '串起群月'),
  440: regular(440, '双核交锋'),
  441: regular(441, '陨石行囊'),
  442: regular(442, '镜面关隘'),
  443: regular(443, '隘口追敌'),
  444: regular(444, '借道外环'),
  445: regular(445, '领航灯阵'),
  446: altar(446),

  // 第 224–233 天
  447: regular(447, '四角归航'),
  448: regular(448, '桥面追风'),
  449: regular(449, '离心宝船'),
  450: regular(450, '伴星掩护'),
  451: regular(451, '彗翼迎敌'),
  452: regular(452, '长廊星串'),
  453: regular(453, '两岸烽火'),
  454: regular(454, '卫月宝盒'),
  455: regular(455, '双星连线'),
  456: regular(456, '碎石带奇袭'),
  457: regular(457, '倒映的宝箱'),
  458: regular(458, '交汇哨所'),
  459: regular(459, '切点守猎'),
  460: regular(460, '穿梭星轴'),
  461: regular(461, '彗尾中继站'),
  462: regular(462, '折角金库'),
  463: regular(463, '桥上流萤'),
  464: regular(464, '远轨奔雷'),
  465: regular(465, '猎王的藏品'),
  466: altar(466),

  // 第 234–244 天
  467: regular(467, '大厅清道夫'),
  468: regular(468, '环湾接力'),
  469: regular(469, '月港警戒'),
  470: regular(470, '双核货仓'),
  471: regular(471, '星屑织带'),
  472: regular(472, '镜后追兵'),
  473: regular(473, '交汇处的礼物'),
  474: regular(474, '双环瞭望台'),
  475: regular(475, '星芒飞骑'),
  476: regular(476, '沿尾焰返航'),
  477: regular(477, '转角屏障'),
  478: regular(478, '天桥寻珍'),
  479: regular(479, '偏心回旋'),
  480: regular(480, '卫星突袭'),
  481: regular(481, '翼下星砂'),
  482: regular(482, '前厅最后一哨'),
  483: regular(483, '双湾冲阵'),
  484: regular(484, '绕月长链'),
  485: regular(485, '双星镇守者'),
  486: regular(486, '碎星宝藏'),
  487: regular(487, '镜门回望'),
  488: altar(488),
} satisfies ChapterPack<4>
