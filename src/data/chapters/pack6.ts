import {
  CHAPTERS,
  type Assist,
  type BossLevel,
  type BossNumber,
  type BossVariant,
  type ChapterPack,
  type Ecology,
  type LevelNumber,
  type Mutator,
  type Objective,
  type RegularLevel,
  type Routes,
  type StarChallenge,
  type WavePlan,
} from './types'

const chapter = CHAPTERS[6]
type RegularNumber = Exclude<LevelNumber<6>, BossNumber<6>>

function passage(laneWidthPx: number, obstacleBudget: number, landmarks: Routes[6]['landmarks']) {
  return { laneWidthPx, obstacleBudget, landmarks }
}

// 第 610 关承接第 305 天的第二槽。祭坛也占用一个路线位置，不能跳过底图。
const routes: readonly Routes[6][] = [
  { kind: 'laserGrid', variant: 'rows', ...passage(144, 9, ['A', 'B', 'C']) },
  { kind: 'arcGrid', variant: 'relays', ...passage(136, 10, ['A', 'C', 'B']) },
  { kind: 'conveyor', variant: 'return', ...passage(152, 8, ['B', 'A', 'C']) },
  { kind: 'pistonHall', variant: 'jaws', ...passage(160, 8, ['C', 'A', 'B']) },
  { kind: 'relayCircuit', variant: 'parallel', ...passage(132, 12, ['B', 'C', 'A']) },
  { kind: 'laserGrid', variant: 'checker', ...passage(128, 14, ['C', 'B', 'A']) },
  { kind: 'arcGrid', variant: 'coils', ...passage(148, 9, ['B', 'A', 'C']) },
  { kind: 'conveyor', variant: 'junction', ...passage(144, 11, ['C', 'A', 'B']) },
  { kind: 'pistonHall', variant: 'stairs', ...passage(136, 12, ['A', 'B', 'C']) },
  { kind: 'relayCircuit', variant: 'series', ...passage(140, 10, ['A', 'C', 'B']) },
  { kind: 'laserGrid', variant: 'shutters', ...passage(156, 9, ['B', 'C', 'A']) },
  { kind: 'arcGrid', variant: 'insulators', ...passage(132, 13, ['C', 'B', 'A']) },
  { kind: 'conveyor', variant: 'sorter', ...passage(140, 12, ['A', 'C', 'B']) },
  { kind: 'pistonHall', variant: 'crank', ...passage(152, 10, ['B', 'A', 'C']) },
  { kind: 'relayCircuit', variant: 'bridge', ...passage(144, 11, ['C', 'A', 'B']) },
]

const ecologies: readonly Ecology<6>[] = [
  { kind: 'discharge', periodSec: 18, warningSec: 3, activeSec: 4 },
  { kind: 'overdrive', periodSec: 23, warningSec: 3, activeSec: 5 },
  { kind: 'emp', periodSec: 19, warningSec: 3, activeSec: 2 },
]

function sequence(first: Objective, second: Objective): RegularLevel<6>['objectives'] {
  return [
    { mode: 'single', goals: [first] },
    { mode: 'single', goals: [second] },
  ]
}

const totems: RegularLevel<6>['objectives'] = [
  {
    mode: 'all',
    goals: [
      { goal: 'time', target: 210 },
      { goal: 'destroyTotems', target: 3 },
    ],
  },
]
const salvage = sequence({ goal: 'treasure', target: 8 }, { goal: 'time', target: 180 })
const pursuit = sequence({ goal: 'reachGates', target: 4 }, { goal: 'kill', enemy: 'elite', target: 8 })
const chain = sequence({ goal: 'eat', target: 96 }, { goal: 'combo', target: 32 })

function stars(seconds: number, a: StarChallenge, b: StarChallenge): RegularLevel<6>['stars'] {
  return { second: { kind: 'finishWithin', seconds }, third: [a, b] }
}

const noSprint = { kind: 'noSprint' } as const
const noHits = { kind: 'maxHits', target: 0 } as const
const combo = (target: number) => ({ kind: 'bestCombo', target }) as const
const treasure = (target: number) => ({ kind: 'treasure', target }) as const

// 「终焉电弧天穹」逐关表的八组任务与 15 张底图错开，首领关把该行任务用作召唤前练习。
// 表中前两组的限时短于必需存活时间，保留原值供接入星级结算时核对。
const patterns = [
  { objectives: totems, rhythm: 'volley', stars: stars(180, treasure(6), noSprint) },
  { objectives: salvage, rhythm: 'escort', stars: stars(170, noHits, combo(30)) },
  {
    objectives: pursuit,
    rhythm: 'pincer',
    stars: stars(240, { kind: 'maxHits', target: 2 }, combo(14)),
  },
  {
    objectives: totems,
    rhythm: 'siege',
    stars: stars(230, { kind: 'maxHits', target: 1 }, treasure(3)),
  },
  { objectives: chain, rhythm: 'escort', stars: stars(220, noSprint, combo(18)) },
  { objectives: pursuit, rhythm: 'volley', stars: stars(210, noHits, treasure(4)) },
  { objectives: salvage, rhythm: 'siege', stars: stars(200, combo(22), noSprint) },
  { objectives: chain, rhythm: 'pincer', stars: stars(190, noHits, combo(26)) },
] as const

// 出场、半血、四分之一血各用一招。前一关单独预演首种召唤物及出场预警。
const bosses = {
  626: {
    id: 'arcArchon',
    name: '电弧执政官',
    arenaRule: 'rotate',
    summonKinds: ['sniper', 'shooter'],
    env: {
      bossFallback: 68,
      bossKills: 14,
      bossFood: 52,
      bossHp: 112,
      bossRadius: 40,
      bossSkillInterval: 6.6,
    },
    phases: [
      { move: 'blackout', warningSec: 2.7, recoverySec: 3.1 },
      { move: 'laserSweep', warningSec: 2.35, recoverySec: 2.75 },
      { move: 'droneRush', warningSec: 2.05, recoverySec: 2.45 },
    ],
  },
  646: {
    id: 'clockworkOracle',
    name: '黑曜时钟神',
    arenaRule: 'invert',
    summonKinds: ['splitter', 'warden'],
    env: {
      bossFallback: 74,
      bossKills: 16,
      bossFood: 56,
      bossHp: 118,
      bossRadius: 41,
      bossSkillInterval: 6.4,
    },
    phases: [
      { move: 'laserSweep', warningSec: 2.6, recoverySec: 3 },
      { move: 'blackout', warningSec: 2.25, recoverySec: 2.65 },
      { move: 'droneRush', warningSec: 1.95, recoverySec: 2.35 },
    ],
  },
  670: {
    id: 'meteorDragon',
    name: '陨星龙',
    arenaRule: 'collapse',
    summonKinds: ['charger', 'sniper'],
    env: {
      bossFallback: 72,
      bossKills: 15,
      bossFood: 60,
      bossHp: 124,
      bossRadius: 44,
      bossSkillInterval: 6.2,
    },
    phases: [
      { move: 'droneRush', warningSec: 2.5, recoverySec: 2.9 },
      { move: 'laserSweep', warningSec: 2.15, recoverySec: 2.55 },
      { move: 'blackout', warningSec: 1.85, recoverySec: 2.25 },
    ],
  },
  688: {
    id: 'cinderBehemoth',
    name: '过载审判机',
    arenaRule: 'overload',
    summonKinds: ['warden', 'charger'],
    env: {
      bossFallback: 76,
      bossKills: 17,
      bossFood: 58,
      bossHp: 128,
      bossRadius: 43,
      bossSkillInterval: 6,
    },
    phases: [
      { move: 'laserSweep', warningSec: 2.4, recoverySec: 2.8 },
      { move: 'droneRush', warningSec: 2, recoverySec: 2.4 },
      { move: 'blackout', warningSec: 1.7, recoverySec: 2.1 },
    ],
  },
  710: {
    id: 'mirrorHydra',
    name: '天穹双核',
    arenaRule: 'split',
    summonKinds: ['mimic', 'splitter'],
    env: {
      bossFallback: 70,
      bossKills: 16,
      bossFood: 54,
      bossHp: 132,
      bossRadius: 42,
      bossSkillInterval: 5.8,
    },
    phases: [
      { move: 'blackout', warningSec: 2.3, recoverySec: 2.7 },
      { move: 'droneRush', warningSec: 1.9, recoverySec: 2.3 },
      { move: 'laserSweep', warningSec: 1.6, recoverySec: 2 },
    ],
  },
  730: {
    id: 'gearTyrant',
    name: '年度终焉王',
    arenaRule: 'rotate',
    summonKinds: ['elite', 'sniper', 'warden'],
    env: {
      bossFallback: 75,
      bossKills: 18,
      bossFood: 62,
      bossHp: 144,
      bossRadius: 46,
      bossSkillInterval: 5.5,
    },
    phases: [
      { move: 'droneRush', warningSec: 2.2, recoverySec: 2.6 },
      { move: 'blackout', warningSec: 1.8, recoverySec: 2.2 },
      { move: 'laserSweep', warningSec: 1.5, recoverySec: 1.9 },
    ],
  },
} as const satisfies Record<BossNumber<6>, BossVariant<6>>

type Pattern = (typeof patterns)[number]

const formations = {
  volley: {
    opening: ['shooter', 'shooter', 'shooter'],
    flank: 'sniper',
    surge: ['shooter', 'shooter', 'charger'],
  },
  escort: { opening: ['grazer', 'shooter'], flank: 'grazer', surge: ['grazer', 'warden', 'shooter'] },
  pincer: { opening: ['grazer', 'elite'], flank: 'charger', surge: ['elite', 'grazer', 'charger'] },
  siege: { opening: ['warden', 'elite'], flank: 'splitter', surge: ['warden', 'shooter', 'elite'] },
} as const

function tempo(level: LevelNumber<6>, preview: BossVariant<6> | undefined, respite: boolean) {
  if (respite) return { periodSec: 32, warningSec: 2.8, maxAlive: 5 }
  if (preview) return { periodSec: 28, warningSec: preview.phases[0].warningSec, maxAlive: 6 }
  if (level % 2 === 1) return { periodSec: 26, warningSec: 2.2, maxAlive: 8 }
  return { periodSec: 22, warningSec: 1.8, maxAlive: 10 }
}

function wavePlan(
  level: LevelNumber<6>,
  pattern: Pattern,
  preview: BossVariant<6> | undefined,
  respite: boolean,
): WavePlan {
  const { rhythm, objectives } = pattern
  const formation = formations[rhythm]
  const sides = ['north', 'east', 'south', 'west'] as const
  // 同一个任务再次出现时，把主攻入口顺时针挪一边。
  const cycle = Math.floor((level - chapter.levels[0]) / patterns.length)
  const front = (level + cycle) % sides.length
  const timing = tempo(level, preview, respite)
  // 齐射仍由三名射手开场。战后追击关把两名精英分开投放，减压时保留任务配额。
  const hunt = objectives.some((phase) =>
    phase.goals.some((g) => g.goal === 'kill' && g.enemy === 'elite'),
  )
  const flank = preview?.summonKinds[0] ?? (respite && hunt ? 'elite' : formation.flank)
  const surge = hunt ? (['elite', 'elite', 'shooter'] as const) : formation.surge
  return {
    rhythm,
    ...timing,
    waves: [
      { atSec: 4, entry: sides[front], enemies: formation.opening },
      {
        atSec: rhythm === 'pincer' ? 7 : 9,
        entry: sides[(front + 2) % 4],
        enemies: [flank],
      },
      {
        atSec: Math.round(timing.periodSec * 0.55),
        entry: sides[(front + 1) % 4],
        enemies: respite ? [surge[0]] : surge,
      },
      { atSec: timing.periodSec - 5, entry: 'far', enemies: ['grazer'] },
    ],
  }
}

function mutators(level: LevelNumber<6>): readonly [Mutator<6>, Assist] {
  const offset = level - chapter.levels[0]
  const assist: Assist =
    offset % 4 < 2 ? { kind: 'reprieve', quietSec: 4 } : { kind: 'supply', everySec: 18 }
  // 表格只轮换熔断与电池。两次断电前分别教学接地和换极，补齐 §4.6 的四种主词缀。
  if (level === 625) return [{ kind: 'grounding', safeSec: 5 }, assist]
  if (level === 709) return [{ kind: 'polarity', flipSec: 12 }, assist]
  return [offset % 2 === 0 ? { kind: 'fuse', kills: 3 } : { kind: 'battery', charge: 0.4 }, assist]
}

function setup(level: LevelNumber<6>) {
  const offset = level - chapter.levels[0]
  const route = routes[offset % routes.length]
  const pattern = patterns[offset % patterns.length]
  const nextBoss = chapter.bosses.find((n) => n === level + 1)
  // 第 609 关也是首领关，首个放电教程同样留出恢复空间。
  const respite = level === chapter.levels[0] || chapter.bosses.some((n) => n === level - 1)
  const floor =
    nextBoss || respite
      ? { ...route, laneWidthPx: route.laneWidthPx + 16, obstacleBudget: route.obstacleBudget - 2 }
      : route
  const base = {
    seed: 8001 + (level - 1) * 1637,
    ecology: ecologies[Math.floor(offset / 2) % ecologies.length],
    mutators: mutators(level),
    waves: wavePlan(level, pattern, nextBoss && bosses[nextBoss], respite),
  }
  return { floor, pattern, base }
}

function regular(level: RegularNumber, name: string): RegularLevel<6> {
  const { floor, pattern, base } = setup(level)
  return {
    ...base,
    name,
    kind: 'regular',
    terrain: floor,
    objectives: pattern.objectives,
    stars: pattern.stars,
  }
}

function altar(
  level: BossNumber<6>,
  refuge: BossLevel<6>['terrain']['refuge'],
  seconds: number,
  bestCombo: number,
): BossLevel<6> & { readonly leadInObjectives: RegularLevel<6>['objectives'] } {
  const { floor, pattern, base } = setup(level)
  const boss = bosses[level]
  return {
    ...base,
    name: boss.name,
    kind: 'boss',
    terrain: { kind: 'bossAltar', floor, refuge },
    leadInObjectives: pattern.objectives,
    objectives: [{ goal: 'boss', target: 1 }],
    boss,
    stars: stars(seconds, noHits, combo(bestCombo)),
  }
}

export const pack6 = {
  // 电弧升空
  610: regular(610, '光栅残碑'),
  611: regular(611, '雷鸣接驳站'),
  612: regular(612, '逆带追兵'),
  613: regular(613, '铁颚下的祭柱'),
  614: regular(614, '双线果串'),
  615: regular(615, '棋盘伏击'),
  616: regular(616, '线圈藏匣'),
  617: regular(617, '三岔补给线'),
  618: regular(618, '震阶拆塔'),
  619: regular(619, '串联金库'),
  620: regular(620, '百叶门卫'),
  621: regular(621, '绝缘孤碑'),
  622: regular(622, '分拣台盛宴'),
  623: regular(623, '曲柄追猎'),
  624: regular(624, '飞桥取宝'),
  625: regular(625, '光束下的地线'),
  626: altar(626, 'outerRing', 170, 26),

  // 黑曜钟楼
  627: regular(627, '回程行李舱'),
  628: regular(628, '钢齿截击'),
  629: regular(629, '双轨钟塔'),
  630: regular(630, '黑白连珠'),
  631: regular(631, '环门快攻'),
  632: regular(632, '岔道失物所'),
  633: regular(633, '拾级摘星'),
  634: regular(634, '三塔断路'),
  635: regular(635, '光窗密室'),
  636: regular(636, '瓷桥哨卡'),
  637: regular(637, '废塔回收场'),
  638: regular(638, '摆臂果园'),
  639: regular(639, '斜桥围猎'),
  640: regular(640, '刻线藏宝阁'),
  641: regular(641, '电火接力'),
  642: regular(642, '逆行拆钟队'),
  643: regular(643, '咬合保险箱'),
  644: regular(644, '双路巡卫'),
  645: regular(645, '午夜棋阵'),
  646: altar(646, 'sideBays', 180, 25),

  // 陨星航道
  647: regular(647, '换轨追踪'),
  648: regular(648, '登天货梯'),
  649: regular(649, '星链加速'),
  650: regular(650, '暗窗三塔'),
  651: regular(651, '浮岛遗箱'),
  652: regular(652, '分流追缉'),
  653: regular(653, '雷锤破柱'),
  654: regular(654, '长桥流星宴'),
  655: regular(655, '光轨逐影'),
  656: regular(656, '静默中继舱'),
  657: regular(657, '折返拾星'),
  658: regular(658, '裂颚石阵'),
  659: regular(659, '双舷宝库'),
  660: regular(660, '星棋猎场'),
  661: regular(661, '绕塔飞旋'),
  662: regular(662, '星港交汇处'),
  663: regular(663, '阶前暗哨'),
  664: regular(664, '闪电货列'),
  665: regular(665, '窗间星雨'),
  666: regular(666, '隔雷塔群'),
  667: regular(667, '陨石分拣仓'),
  668: regular(668, '摇臂关隘'),
  669: regular(669, '断桥龙碑'),
  670: altar(670, 'center', 180, 28),

  // 过载熔炉
  671: regular(671, '引雷前哨'),
  672: regular(672, '逆流矿箱'),
  673: regular(673, '齿间快餐'),
  674: regular(674, '双炉断火'),
  675: regular(675, '暗格金匣'),
  676: regular(676, '电环围歼'),
  677: regular(677, '三岔熔断塔'),
  678: regular(678, '攀阶连收'),
  679: regular(679, '四闸追兵'),
  680: regular(680, '暗窗取货'),
  681: regular(681, '瓷岛补给湾'),
  682: regular(682, '废碑传送线'),
  683: regular(683, '弯臂藏宝湾'),
  684: regular(684, '飞越闸桥'),
  685: regular(685, '灼光石柱'),
  686: regular(686, '电容接力赛'),
  687: regular(687, '回送线守卫'),
  688: altar(688, 'diagonal', 180, 25),

  // 天穹双极
  689: regular(689, '并轨采光'),
  690: regular(690, '棋角裂塔'),
  691: regular(691, '旋环宝匣'),
  692: regular(692, '岔口缉影'),
  693: regular(693, '落闸石阶'),
  694: regular(694, '串接雷珠'),
  695: regular(695, '光帘狙击手'),
  696: regular(696, '干桥拾遗'),
  697: regular(697, '满载分流线'),
  698: regular(698, '摆锤下的石碑'),
  699: regular(699, '静桥密藏'),
  700: regular(700, '百道光门'),
  701: regular(701, '引弧塔阵'),
  702: regular(702, '回环加餐'),
  703: regular(703, '合钳围堵'),
  704: regular(704, '并行暗库'),
  705: regular(705, '棋盘连星'),
  706: regular(706, '环心断电'),
  707: regular(707, '岔站雷匣'),
  708: regular(708, '天梯追击'),
  709: regular(709, '换极开关'),
  710: altar(710, 'outerRing', 170, 26),

  // 终焉天穹
  711: regular(711, '孤岛缉敌'),
  712: regular(712, '雷雨货场'),
  713: regular(713, '曲轴飞珠'),
  714: regular(714, '跨桥拆塔'),
  715: regular(715, '流光宝廊'),
  716: regular(716, '接点追兵'),
  717: regular(717, '回程镇塔'),
  718: regular(718, '铁颚衔珠'),
  719: regular(719, '双线合围'),
  720: regular(720, '光格秘藏'),
  721: regular(721, '飞旋果链'),
  722: regular(722, '岔路封印'),
  723: regular(723, '寂静阶梯'),
  724: regular(724, '连闸强袭'),
  725: regular(725, '百叶残塔'),
  726: regular(726, '绝缘岛接力'),
  727: regular(727, '终站清剿'),
  728: regular(728, '曲柄深藏'),
  729: regular(729, '天桥最后一餐'),
  730: altar(730, 'sideBays', 180, 25),
} satisfies ChapterPack<6>
