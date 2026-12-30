import {
  CHAPTERS,
  type BossLevel,
  type BossNumber,
  type BossPhase,
  type ChapterPack,
  type Ecology,
  type EnemyWave,
  type LevelNumber,
  type RegularLevel,
  type Routes,
  type StarChallenge,
  type WavePlan,
} from './types'

// §4.5 的祭坛也占一个路线槽，下一关从对应的 floor 继续计数。
function passage(laneWidthPx: number, obstacleBudget: number, landmarks: Routes[5]['landmarks']) {
  return { laneWidthPx, obstacleBudget, landmarks }
}

const floors: readonly Routes[5][] = [
  { kind: 'sandChannels', variant: 'ford', ...passage(164, 5, ['A', 'B', 'C']) },
  { kind: 'oasisChain', variant: 'arc', ...passage(152, 6, ['B', 'C', 'A']) },
  { kind: 'spiralWell', variant: 'breach', ...passage(148, 7, ['C', 'A', 'B']) },
  { kind: 'ruins', variant: 'courts', ...passage(160, 8, ['A', 'C', 'B']) },
  { kind: 'duneLadder', variant: 'rungs', ...passage(156, 6, ['B', 'A', 'C']) },
  { kind: 'sandChannels', variant: 'meander', ...passage(144, 7, ['B', 'C', 'A']) },
  { kind: 'oasisChain', variant: 'triangle', ...passage(168, 6, ['C', 'B', 'A']) },
  { kind: 'spiralWell', variant: 'double', ...passage(152, 9, ['A', 'B', 'C']) },
  { kind: 'ruins', variant: 'arches', ...passage(136, 8, ['C', 'A', 'B']) },
  { kind: 'duneLadder', variant: 'ridge', ...passage(140, 7, ['A', 'C', 'B']) },
  { kind: 'sandChannels', variant: 'islets', ...passage(152, 8, ['C', 'B', 'A']) },
  { kind: 'oasisChain', variant: 'wells', ...passage(160, 7, ['A', 'C', 'B']) },
  { kind: 'spiralWell', variant: 'terrace', ...passage(156, 8, ['B', 'A', 'C']) },
  { kind: 'ruins', variant: 'vault', ...passage(144, 10, ['B', 'C', 'A']) },
  { kind: 'duneLadder', variant: 'ravine', ...passage(132, 8, ['C', 'A', 'B']) },
]

const shrink: Ecology<5> = { kind: 'shrink', periodSec: 24, warningSec: 3, activeSec: 8 }
const quicksand: Ecology<5> = { kind: 'quicksand', periodSec: 14, warningSec: 2, activeSec: 7 }
const oasis: Ecology<5> = { kind: 'oasis', periodSec: 19, warningSec: 2, activeSec: 6 }
const climates = [shrink, quicksand, quicksand, oasis, oasis, shrink]

// 《流沙遗城》逐关表的主词缀按日槽切换，辅助窗口每四关循环一次。
const caravan = { kind: 'caravan', stopSec: 8 } as const
const sandAnchor = { kind: 'sandAnchor', calmSec: 6 } as const
const supply = { kind: 'supply', everySec: 18 } as const
const reprieve = { kind: 'reprieve', quietSec: 4 } as const
const modifiers: readonly RegularLevel<5>['mutators'][] = [
  [caravan, reprieve],
  [sandAnchor, supply],
  [caravan, supply],
  [sandAnchor, reprieve],
]

// 表中箭头连接两个独立段，加号要求两个目标在同一段内完成。
const tasks = {
  cache: [
    { mode: 'single', goals: [{ goal: 'treasure', target: 6 }] },
    { mode: 'single', goals: [{ goal: 'visit', route: ['A', 'B'] }] },
  ],
  circuit: [
    {
      mode: 'all',
      goals: [
        { goal: 'visit', route: ['B', 'C', 'A'] },
        { goal: 'time', target: 175 },
      ],
    },
  ],
  defend: [
    {
      mode: 'all',
      goals: [
        { goal: 'combo', target: 28 },
        { goal: 'hold', anchor: 'C', seconds: 10 },
      ],
    },
  ],
  hunt: [
    {
      mode: 'all',
      goals: [
        { goal: 'kill', enemy: 'mimic', target: 8 },
        { goal: 'combo', target: 24 },
      ],
    },
  ],
} as const satisfies Record<string, RegularLevel<5>['objectives']>

const maxHits = (target: number) => ({ kind: 'maxHits', target }) as const
const bestCombo = (target: number) => ({ kind: 'bestCombo', target }) as const
const treasure = (target: number) => ({ kind: 'treasure', target }) as const
const noSprint = { kind: 'noSprint' } as const

function stars(seconds: number, ...third: [StarChallenge, StarChallenge]): RegularLevel<5>['stars'] {
  return { second: { kind: 'finishWithin', seconds }, third }
}

const encounters = [
  { task: 'cache', rhythm: 'rush', stars: stars(190, maxHits(0), bestCombo(26)) },
  { task: 'circuit', rhythm: 'volley', stars: stars(180, treasure(6), noSprint) },
  { task: 'defend', rhythm: 'siege', stars: stars(170, maxHits(0), bestCombo(30)) },
  { task: 'hunt', rhythm: 'rush', stars: stars(240, maxHits(2), bestCombo(14)) },
  { task: 'circuit', rhythm: 'pincer', stars: stars(230, maxHits(1), treasure(3)) },
  { task: 'cache', rhythm: 'siege', stars: stars(220, noSprint, bestCombo(18)) },
  { task: 'hunt', rhythm: 'volley', stars: stars(210, maxHits(0), treasure(4)) },
  { task: 'defend', rhythm: 'pincer', stars: stars(200, bestCombo(22), noSprint) },
] as const

function phase(move: BossPhase<5>['move'], warningSec: number, recoverySec: number): BossPhase<5> {
  return { move, warningSec, recoverySec }
}

// 六座祭坛轮换避难区，分别在出场、半血、四分之一血量时切换技能。
const guardians = {
  508: {
    name: '沙丘法老',
    refuge: 'outerRing',
    env: {
      bossFallback: 60,
      bossKills: 8,
      bossFood: 44,
      bossHp: 96,
      bossRadius: 39,
      bossSkillInterval: 6.4,
    },
    phases: [phase('vortex', 2.4, 3.2), phase('scarabs', 2.1, 2.9), phase('sandVeil', 1.8, 2.6)],
    summonKinds: ['mimic', 'grazer'],
    stars: stars(170, maxHits(0), bestCombo(29)),
  },
  530: {
    name: '风蚀巨蝎',
    refuge: 'sideBays',
    env: {
      bossFallback: 55,
      bossKills: 10,
      bossFood: 46,
      bossHp: 104,
      bossRadius: 40,
      bossSkillInterval: 6,
    },
    phases: [phase('sandVeil', 2.2, 3), phase('vortex', 1.9, 2.7), phase('scarabs', 1.6, 2.4)],
    summonKinds: ['charger', 'shooter'],
    stars: stars(160, maxHits(0), bestCombo(30)),
  },
  546: {
    name: '绿洲幻王',
    refuge: 'center',
    env: {
      bossFallback: 65,
      bossKills: 12,
      bossFood: 48,
      bossHp: 108,
      bossRadius: 38,
      bossSkillInterval: 6.2,
    },
    phases: [phase('scarabs', 2.3, 3.1), phase('sandVeil', 2, 2.8), phase('vortex', 1.7, 2.5)],
    summonKinds: ['splitter', 'mimic'],
    stars: stars(180, maxHits(0), bestCombo(25)),
  },
  570: {
    name: '沉井守墓者',
    refuge: 'diagonal',
    env: {
      bossFallback: 62,
      bossKills: 14,
      bossFood: 50,
      bossHp: 118,
      bossRadius: 43,
      bossSkillInterval: 5.9,
    },
    phases: [phase('scarabs', 2.05, 2.95), phase('vortex', 1.75, 2.65), phase('sandVeil', 1.45, 2.35)],
    summonKinds: ['warden', 'grazer'],
    stars: stars(180, maxHits(0), bestCombo(28)),
  },
  590: {
    name: '黄金蜃龙',
    refuge: 'outerRing',
    env: {
      bossFallback: 52,
      bossKills: 12,
      bossFood: 48,
      bossHp: 120,
      bossRadius: 41,
      bossSkillInterval: 5.6,
    },
    phases: [phase('sandVeil', 1.95, 2.85), phase('scarabs', 1.65, 2.55), phase('vortex', 1.35, 2.25)],
    summonKinds: ['sniper', 'mimic', 'charger'],
    stars: stars(160, maxHits(0), bestCombo(27)),
  },
  609: {
    name: '秋分流沙神',
    refuge: 'sideBays',
    env: {
      bossFallback: 58,
      bossKills: 15,
      bossFood: 54,
      bossHp: 132,
      bossRadius: 44,
      bossSkillInterval: 5.4,
    },
    phases: [phase('vortex', 1.85, 2.75), phase('sandVeil', 1.55, 2.45), phase('scarabs', 1.25, 2.15)],
    summonKinds: ['elite', 'warden', 'splitter'],
    stars: stars(180, maxHits(0), bestCombo(25)),
  },
} as const

const chapter = CHAPTERS[5]
const entrances = ['north', 'east', 'south', 'west'] as const
type Encounter = (typeof encounters)[number]

function wave(atSec: number, entry: EnemyWave['entry'], ...enemies: EnemyWave['enemies']): EnemyWave {
  return { atSec, entry, enemies }
}

function formation(rhythm: Encounter['rhythm'], offset: number): WavePlan['waves'] {
  // 每八关转一个进攻方向。识图槽分批进场，施压槽缩短两翼间隔。
  const direction = (offset + Math.floor(offset / encounters.length)) % entrances.length
  const front = entrances[direction]
  const side = entrances[(direction + 1) % entrances.length]
  const back = entrances[(direction + 2) % entrances.length]
  const pressure = offset % 2 === 1
  switch (rhythm) {
    case 'rush':
      return pressure
        ? [wave(3, front, 'charger', 'charger'), wave(5, back, 'charger')]
        : [wave(3, front, 'charger'), wave(5, front, 'charger'), wave(7, 'far', 'charger')]
    case 'volley':
      return pressure
        ? [wave(3, front, 'shooter'), wave(4.5, side, 'shooter', 'shooter')]
        : [wave(3, front, 'shooter'), wave(5, side, 'shooter'), wave(7, back, 'shooter')]
    case 'siege':
      return [wave(3, front, 'warden'), wave(pressure ? 5 : 7, side, 'splitter')]
    case 'pincer':
      return [wave(3, front, 'grazer'), wave(pressure ? 4 : 5, back, 'charger')]
  }
}

function waveTiming(level: LevelNumber<5>) {
  const tier = chapter.bosses.findIndex((n) => n >= level)
  const nextBoss = chapter.bosses[tier]
  // 祭坛前先练习首招的预警窗口，战后放慢一关，留足重新识图的时间。
  if (level === nextBoss - 1) {
    return { periodSec: 18, warningSec: guardians[nextBoss].phases[0].warningSec, maxAlive: 5 }
  }
  if (tier > 0 && level === chapter.bosses[tier - 1] + 1) {
    return { periodSec: 26, warningSec: 2.5, maxAlive: 5 }
  }
  const pressure = level % 2 === 0 || level === nextBoss
  return {
    periodSec: (pressure ? 11 : 14) - tier * 0.5,
    warningSec: pressure ? 1.5 : 2,
    maxAlive: (pressure ? 7 : 6) + tier,
  }
}

function layout(level: LevelNumber<5>) {
  const offset = level - chapter.levels[0]
  const floor = floors[offset % floors.length]
  const { task, rhythm, stars } = encounters[offset % encounters.length]
  const waves = formation(rhythm, offset)
  const plan: WavePlan = {
    rhythm,
    ...waveTiming(level),
    // 定向狩猎在主阵容之后补一对拟态宝箱，保留原有三只冲锋怪或射手。
    waves: task === 'hunt' ? [...waves, wave(8, 'far', 'mimic', 'mimic')] : waves,
  }
  const wide = task === 'defend' || chapter.bosses.some((n) => n === level)
  return {
    seed: 8001 + (level - 1) * 1637,
    terrain: wide ? { ...floor, laneWidthPx: Math.max(160, floor.laneWidthPx) } : floor,
    ecology: climates[offset % climates.length],
    mutators: modifiers[offset % modifiers.length],
    objectives: tasks[task],
    waves: plan,
    stars,
  }
}

function regular(level: Exclude<LevelNumber<5>, BossNumber<5>>, name: string): RegularLevel<5> {
  return { kind: 'regular', name, ...layout(level) }
}

type DesertAltar = BossLevel<5> & { readonly leadInObjectives: RegularLevel<5>['objectives'] }

function altar(level: BossNumber<5>): DesertAltar {
  const { refuge, stars, ...guardian } = guardians[level]
  const base = layout(level)
  return {
    ...base,
    kind: 'boss',
    name: guardian.name,
    terrain: { kind: 'bossAltar', floor: base.terrain, refuge },
    // 召唤时结束练习，不把计时或寻宝变成击败首领的前置条件。
    leadInObjectives: base.objectives,
    objectives: [{ goal: 'boss', target: 1 }],
    boss: { id: 'dunePharaoh', arenaRule: 'rotate', ...guardian },
    stars,
  }
}

export const pack5 = {
  489: regular(489, '鎏金沙渡'),
  490: regular(490, '月牙泉畔'),
  491: regular(491, '守望井口'),
  492: regular(492, '石庭伪匣'),
  493: regular(493, '驼铃古道'),
  494: regular(494, '曲流拾遗'),
  495: regular(495, '三泉疑影'),
  496: regular(496, '双井合围'),
  497: regular(497, '残拱藏金'),
  498: regular(498, '迎风长脊'),
  499: regular(499, '沙洲孤哨'),
  500: regular(500, '枯井宝怪'),
  501: regular(501, '环阶巡路'),
  502: regular(502, '尘封秘库'),
  503: regular(503, '峡底伏匣'),
  504: regular(504, '渡口截击'),
  505: regular(505, '弯月遗珠'),
  506: regular(506, '绕井归途'),
  507: regular(507, '王庭石印'),
  508: altar(508),

  509: regular(509, '九曲归帆'),
  510: regular(510, '三角绿洲'),
  511: regular(511, '井底双影'),
  512: regular(512, '拱门对峙'),
  513: regular(513, '风脊遗珍'),
  514: regular(514, '碎洲连渡'),
  515: regular(515, '泉眼据点'),
  516: regular(516, '旋阶陷阱'),
  517: regular(517, '地宫巡灯'),
  518: regular(518, '裂谷商货'),
  519: regular(519, '浅滩诱饵'),
  520: regular(520, '青弧守线'),
  521: regular(521, '破井遗宝'),
  522: regular(522, '晒盐庭院'),
  523: regular(523, '沙梯烽火'),
  524: regular(524, '河湾假货'),
  525: regular(525, '三岔水路'),
  526: regular(526, '双螺宝窟'),
  527: regular(527, '断桥匣怪'),
  528: regular(528, '蝎尾山梁'),
  529: regular(529, '蝎岸拾金'),
  530: altar(530),

  531: regular(531, '螺台余风'),
  532: regular(532, '空库惊魂'),
  533: regular(533, '风蚀深沟'),
  534: regular(534, '琥珀渡头'),
  535: regular(535, '湖畔怪箱'),
  536: regular(536, '井沿守夜'),
  537: regular(537, '回廊旧币'),
  538: regular(538, '逐日长阶'),
  539: regular(539, '曲岸营地'),
  540: regular(540, '映泉假面'),
  541: regular(541, '双井探幽'),
  542: regular(542, '石拱商栈'),
  543: regular(543, '沙梁伏击'),
  544: regular(544, '迷津孤屿'),
  545: regular(545, '蜃光泉眼'),
  546: altar(546),

  547: regular(547, '封库余响'),
  548: regular(548, '绝谷魅匣'),
  549: regular(549, '白沙引渡'),
  550: regular(550, '棕影弯湖'),
  551: regular(551, '井隙窥伺'),
  552: regular(552, '风灯小院'),
  553: regular(553, '天梯拾贝'),
  554: regular(554, '蛇曲暗河'),
  555: regular(555, '三泉围城'),
  556: regular(556, '镜井迷箱'),
  557: regular(557, '黄昏拱廊'),
  558: regular(558, '山脊驼队'),
  559: regular(559, '浮洲诡影'),
  560: regular(560, '七井关隘'),
  561: regular(561, '祭阶残玉'),
  562: regular(562, '古墓回廊'),
  563: regular(563, '狭谷背水'),
  564: regular(564, '冥河诡渡'),
  565: regular(565, '绿湾夜巡'),
  566: regular(566, '井壁金箔'),
  567: regular(567, '陪葬石匣'),
  568: regular(568, '陵前石梯'),
  569: regular(569, '沉沙葬河'),
  570: altar(570),

  571: regular(571, '双井回声'),
  572: regular(572, '石拱藏牙'),
  573: regular(573, '西风巡脊'),
  574: regular(574, '金沙列岛'),
  575: regular(575, '井栏诱箱'),
  576: regular(576, '登高拒敌'),
  577: regular(577, '琉璃密库'),
  578: regular(578, '霞谷驿路'),
  579: regular(579, '旧渡孤旗'),
  580: regular(580, '月湾幻匣'),
  581: regular(581, '井口巡星'),
  582: regular(582, '露庭碎金'),
  583: regular(583, '阶前伏兵'),
  584: regular(584, '守住河曲'),
  585: regular(585, '三泉藏玺'),
  586: regular(586, '双环寻路'),
  587: regular(587, '古拱要塞'),
  588: regular(588, '鸣沙箱阵'),
  589: regular(589, '蜃海群洲'),
  590: altar(590),

  591: regular(591, '龙鳞伪匣'),
  592: regular(592, '金库余震'),
  593: regular(593, '逐光深涧'),
  594: regular(594, '秋水浅渡'),
  595: regular(595, '蓄水弯堤'),
  596: regular(596, '井底怪响'),
  597: regular(597, '日晷庭院'),
  598: regular(598, '流金天梯'),
  599: regular(599, '暗湾猎影'),
  600: regular(600, '三泉会战'),
  601: regular(601, '日月双井'),
  602: regular(602, '城门巡礼'),
  603: regular(603, '天际沙梁'),
  604: regular(604, '孤洲诱宝'),
  605: regular(605, '末泉归路'),
  606: regular(606, '登坛献玉'),
  607: regular(607, '王库辨伪'),
  608: regular(608, '暮色峡关'),
  609: altar(609),
} satisfies ChapterPack<5>
