import {
  CHAPTERS,
  type Assist,
  type BossAltar,
  type BossLevel,
  type BossNumber,
  type BossPhase,
  type BossVariant,
  type ChapterPack,
  type Ecology,
  type EnemyKind,
  type EnemyWave,
  type LevelNumber,
  type RegularLevel,
  type Routes,
  type StarChallenge,
  type WavePlan,
} from './types'

type Stage = LevelNumber<1>
type Regular = RegularLevel<1>
type BossStage = BossNumber<1>

// §4.1《甜芽启航》按全局关号排表，首领祭坛也占一个路线位置。
const routes = [
  { kind: 'clearing', variant: 'fan', laneWidthPx: 128, obstacleBudget: 2 },
  { kind: 'cross', variant: 'elbow', laneWidthPx: 136, obstacleBudget: 3 },
  { kind: 'twinIslands', variant: 'bridge', laneWidthPx: 124, obstacleBudget: 4 },
  { kind: 'clover', variant: 'stem', laneWidthPx: 132, obstacleBudget: 4 },
  { kind: 'orchard', variant: 'alleys', laneWidthPx: 120, obstacleBudget: 6 },
  { kind: 'clearing', variant: 'crescent', laneWidthPx: 148, obstacleBudget: 3 },
  { kind: 'cross', variant: 'fork', laneWidthPx: 128, obstacleBudget: 4 },
  { kind: 'twinIslands', variant: 'ferry', laneWidthPx: 132, obstacleBudget: 5 },
  { kind: 'clover', variant: 'chain', laneWidthPx: 124, obstacleBudget: 5 },
  { kind: 'orchard', variant: 'diamond', laneWidthPx: 128, obstacleBudget: 6 },
  { kind: 'clearing', variant: 'banks', laneWidthPx: 144, obstacleBudget: 3 },
  { kind: 'cross', variant: 'bypass', laneWidthPx: 124, obstacleBudget: 5 },
  { kind: 'twinIslands', variant: 'reef', laneWidthPx: 120, obstacleBudget: 6 },
  { kind: 'clover', variant: 'petals', laneWidthPx: 136, obstacleBudget: 5 },
  { kind: 'orchard', variant: 'terraces', laneWidthPx: 116, obstacleBudget: 7 },
] as const

function floor(n: Stage, tier: number, wide: boolean): Routes[1] {
  const route = routes[(n - 1) % routes.length]
  return {
    ...route,
    landmarks: ['A', 'B', 'C'],
    laneWidthPx: wide ? 160 : route.laneWidthPx - 3 * tier,
    obstacleBudget: route.obstacleBudget + (wide ? 0 : tier),
  }
}

const nectarBelt: Ecology<1> = { kind: 'nectarBelt', periodSec: 18, warningSec: 2, activeSec: 6 }
const sugarRain: Ecology<1> = { kind: 'sugarRain', periodSec: 14, warningSec: 2, activeSec: 4 }
const bloom: Ecology<1> = { kind: 'bloom', periodSec: 21, warningSec: 3, activeSec: 7 }
const ecologies = [nectarBelt, sugarRain, sugarRain, bloom, bloom, nectarBelt]

function mutators(n: Stage): Regular['mutators'] {
  // 逐关表中奇数关过蜜门，偶数关循果迹。辅助窗口在每一天内切换，隔天换序。
  const assist: Assist = n % 4 < 2 ? { kind: 'reprieve', quietSec: 4 } : { kind: 'supply', everySec: 18 }
  return n % 2
    ? [{ kind: 'honeyGate', foodCost: 8 }, assist]
    : [{ kind: 'fruitTrail', spacingPx: 64 }, assist]
}

function stars(seconds: number, first: StarChallenge, second: StarChallenge): Regular['stars'] {
  return { second: { kind: 'finishWithin', seconds }, third: [first, second] }
}

const noSprint = { kind: 'noSprint' } as const
const maxHits = (target: number) => ({ kind: 'maxHits', target }) as const
const bestCombo = (target: number) => ({ kind: 'bestCombo', target }) as const
const treasure = (target: number) => ({ kind: 'treasure', target }) as const

// 目标、波次、普通关星级共享 8 关周期。首领的星级单独指定。
const encounters = [
  { goal: 'combo', rhythm: 'pincer', stars: stars(230, maxHits(1), treasure(3)) },
  { goal: 'kill', rhythm: 'siege', stars: stars(220, noSprint, bestCombo(18)) },
  { goal: 'treasure', rhythm: 'volley', stars: stars(210, maxHits(0), treasure(4)) },
  { goal: 'hold', rhythm: 'pincer', stars: stars(200, bestCombo(22), noSprint) },
  { goal: 'kill', rhythm: 'ambush', stars: stars(190, maxHits(0), bestCombo(26)) },
  { goal: 'combo', rhythm: 'volley', stars: stars(180, treasure(6), noSprint) },
  { goal: 'hold', rhythm: 'siege', stars: stars(170, maxHits(0), bestCombo(30)) },
  { goal: 'treasure', rhythm: 'ambush', stars: stars(240, maxHits(2), bestCombo(14)) },
] as const
type Encounter = (typeof encounters)[number]

function objectives(goal: Encounter['goal'], tier: number): Regular['objectives'] {
  // 表中只有 combo 未标数量。每击败一位首领，下一段多要求 2 连击。
  switch (goal) {
    case 'combo':
      return [
        { mode: 'single', goals: [{ goal, target: 8 + 2 * tier }] },
        { mode: 'single', goals: [{ goal: 'treasure', target: 2 }] },
      ]
    case 'kill':
      return [
        {
          mode: 'all',
          goals: [
            { goal, enemy: 'charger', target: 12 },
            { goal: 'visit', route: ['A', 'C'] },
          ],
        },
      ]
    case 'treasure':
      return [
        {
          mode: 'all',
          goals: [
            { goal, target: 4 },
            { goal: 'kill', target: 15 },
          ],
        },
      ]
    case 'hold':
      return [
        {
          mode: 'all',
          goals: [
            { goal, anchor: 'B', seconds: 8 },
            { goal: 'kill', target: 10 },
          ],
        },
      ]
  }
}

type Move = BossPhase<1>['move']
function phase(move: Move, warningSec: number, recoverySec: number): BossPhase<1> {
  return { move, warningSec, recoverySec }
}

type BossDesign = Omit<BossVariant<1>, 'arenaRule'> & {
  refuge: BossAltar<1>['refuge']
  stars: Regular['stars']
}

const bosses = {
  16: {
    name: '布丁芽后',
    id: 'groveMatriarch',
    refuge: 'outerRing',
    env: {
      bossFallback: 55,
      bossKills: 6,
      bossFood: 28,
      bossHp: 56,
      bossRadius: 36,
      bossSkillInterval: 7.5,
    },
    phases: [
      phase('jellyRing', 2.5, 3.6),
      phase('crumbGuard', 1.9, 2.9),
      phase('sprinkleFan', 1.3, 2.2),
    ],
    summonKinds: ['grazer'],
    stars: stars(180, maxHits(0), bestCombo(25)),
  },
  36: {
    name: '糖霜藤母',
    id: 'rootQueen',
    refuge: 'sideBays',
    env: {
      bossFallback: 52,
      bossKills: 7,
      bossFood: 30,
      bossHp: 62,
      bossRadius: 37,
      bossSkillInterval: 7.2,
    },
    phases: [
      phase('sprinkleFan', 2.4, 3.5),
      phase('jellyRing', 1.8, 2.8),
      phase('crumbGuard', 1.2, 2.1),
    ],
    summonKinds: ['shooter', 'grazer'],
    stars: stars(160, maxHits(0), bestCombo(24)),
  },
  54: {
    name: '蜂蜜守望者',
    id: 'groveMatriarch',
    refuge: 'center',
    env: {
      bossFallback: 50,
      bossKills: 8,
      bossFood: 32,
      bossHp: 68,
      bossRadius: 38,
      bossSkillInterval: 6.9,
    },
    phases: [phase('crumbGuard', 2.3, 3.4), phase('sprinkleFan', 1.7, 2.7), phase('jellyRing', 1.1, 2)],
    summonKinds: ['warden', 'grazer'],
    stars: stars(160, maxHits(0), bestCombo(28)),
  },
  78: {
    name: '果园巨鹿',
    id: 'groveMatriarch',
    refuge: 'diagonal',
    env: {
      bossFallback: 48,
      bossKills: 9,
      bossFood: 34,
      bossHp: 74,
      bossRadius: 39,
      bossSkillInterval: 6.6,
    },
    phases: [phase('sprinkleFan', 2.2, 3.3), phase('crumbGuard', 1.6, 2.6), phase('jellyRing', 1, 1.9)],
    summonKinds: ['charger', 'shooter'],
    stars: stars(160, maxHits(0), bestCombo(24)),
  },
  100: {
    name: '糖心女王',
    id: 'rootQueen',
    refuge: 'outerRing',
    env: {
      bossFallback: 46,
      bossKills: 10,
      bossFood: 36,
      bossHp: 80,
      bossRadius: 38,
      bossSkillInterval: 6.3,
    },
    phases: [
      phase('jellyRing', 2.1, 3.2),
      phase('sprinkleFan', 1.5, 2.5),
      phase('crumbGuard', 0.9, 1.8),
    ],
    summonKinds: ['splitter', 'warden'],
    stars: stars(180, maxHits(0), bestCombo(25)),
  },
  122: {
    name: '春芽年兽',
    id: 'groveMatriarch',
    refuge: 'sideBays',
    env: {
      bossFallback: 44,
      bossKills: 12,
      bossFood: 40,
      bossHp: 88,
      bossRadius: 40,
      bossSkillInterval: 6,
    },
    phases: [phase('crumbGuard', 2, 3.1), phase('jellyRing', 1.4, 2.4), phase('sprinkleFan', 0.8, 1.7)],
    summonKinds: ['elite', 'charger', 'splitter'],
    stars: stars(170, maxHits(0), bestCombo(26)),
  },
} satisfies Record<BossStage, BossDesign>

const entries = ['north', 'east', 'south', 'west'] as const

function wavePlan(
  n: Stage,
  rhythm: Encounter['rhythm'],
  tier: number,
  buffer: boolean,
  preview?: EnemyKind,
): WavePlan {
  // 每轮换一条进攻轴。识图关少一名跟随者，首领前后额外延长预警和周期间隔。
  const side = Math.floor((n - 1) / encounters.length) + n - 1
  const entry = (offset: number) => entries[(side + offset) % entries.length]
  const pressure = n % 2 === 0
  const lead = preview ?? (tier >= 4 ? 'warden' : tier >= 2 ? 'shooter' : 'grazer')
  const group: EnemyWave['enemies'] = pressure ? [lead, 'grazer'] : [lead]
  const timing = {
    rhythm,
    periodSec: (buffer ? 27 : pressure ? 20 : 24) - tier,
    warningSec: buffer ? 2.5 : pressure ? 1.5 : 2,
    maxAlive: (buffer ? 3 : pressure ? 6 : 4) + tier,
  }
  switch (rhythm) {
    case 'pincer':
      return {
        ...timing,
        waves: [
          { atSec: 3, entry: entry(0), enemies: group },
          { atSec: 4, entry: entry(2), enemies: ['grazer'] },
          { atSec: 12, entry: entry(1), enemies: pressure ? ['shooter', 'grazer'] : ['shooter'] },
        ],
      }
    case 'siege':
      return {
        ...timing,
        waves: [
          { atSec: 3, entry: 'far', enemies: group },
          { atSec: 7, entry: entry(3), enemies: pressure ? ['charger', 'grazer'] : ['charger'] },
          { atSec: 13, entry: entry(1), enemies: pressure ? ['charger', 'charger'] : ['shooter'] },
        ],
      }
    case 'volley':
      return {
        ...timing,
        waves: [
          { atSec: 3, entry: entry(0), enemies: ['shooter'] },
          { atSec: 6, entry: entry(1), enemies: group },
          { atSec: 10, entry: entry(2), enemies: pressure ? ['shooter', 'charger'] : ['shooter'] },
        ],
      }
    case 'ambush':
      return {
        ...timing,
        waves: [
          { atSec: 3, entry: 'far', enemies: group },
          { atSec: 10, entry: entry(1), enemies: ['charger'] },
          { atSec: 11, entry: entry(2), enemies: pressure ? ['charger', 'shooter'] : ['charger'] },
        ],
      }
  }
}

function stage(n: Stage) {
  const { goal, rhythm, stars } = encounters[(n - 1) % encounters.length]
  const milestones = CHAPTERS[1].bosses
  const tier = milestones.findIndex((end) => n <= end)
  const end = milestones[tier]
  const preview = n === end - 1 ? bosses[end].summonKinds[0] : undefined
  const buffer = preview !== undefined || milestones[tier - 1] === n - 1
  return {
    seed: 8001 + (n - 1) * 1637,
    terrain: floor(n, tier, buffer || n === end || goal === 'hold'),
    ecology: ecologies[(n - 1) % ecologies.length],
    mutators: mutators(n),
    objectives: objectives(goal, tier),
    waves: wavePlan(n, rhythm, tier, buffer, preview),
    stars,
  }
}

function regular(n: Exclude<Stage, BossStage>, name: string): Regular {
  return { kind: 'regular', name, ...stage(n) }
}

// 表中祭坛行仍有路线目标。单独保留这组战前练习，BossLevel 的结算只检查击败首领。
function boss(n: BossStage): BossLevel<1> & { readonly leadInObjectives: Regular['objectives'] } {
  const { refuge, stars, ...variant } = bosses[n]
  const { terrain, objectives, ...common } = stage(n)
  return {
    ...common,
    kind: 'boss',
    name: variant.name,
    terrain: { kind: 'bossAltar', floor: terrain, refuge },
    leadInObjectives: objectives,
    objectives: [{ goal: 'boss', target: 1 }],
    boss: { ...variant, arenaRule: 'rotate' },
    stars,
  }
}

export const pack1 = {
  // 第 1–8 天
  1: regular(1, '苹果草地'),
  2: regular(2, '莓角追兵'),
  3: regular(3, '饼桥藏金'),
  4: regular(4, '守住嫩茎'),
  5: regular(5, '苹果巷追逐'),
  6: regular(6, '月牙糖串'),
  7: regular(7, '三岔野餐地'),
  8: regular(8, '果冻渡船'),
  9: regular(9, '缀蜜花环'),
  10: regular(10, '菱园追风'),
  11: regular(11, '奶溪漂箱'),
  12: regular(12, '林间哨口'),
  13: regular(13, '软糖暗礁'),
  14: regular(14, '四瓣连珠'),
  15: regular(15, '布丁台阶'),
  16: boss(16),

  // 第 9–18 天
  17: regular(17, '霜糖拐角'),
  18: regular(18, '薄荷桥追击'),
  19: regular(19, '藤下宝窖'),
  20: regular(20, '梨巷守夜'),
  21: regular(21, '弯月蹄声'),
  22: regular(22, '双枝串果'),
  23: regular(23, '霜露渡口'),
  24: regular(24, '葡萄藤锁'),
  25: regular(25, '冰糖方阵'),
  26: regular(26, '夹岸疾行'),
  27: regular(27, '绕林觅宝'),
  28: regular(28, '礁上灯台'),
  29: regular(29, '逐影花间'),
  30: regular(30, '满阶白霜'),
  31: regular(31, '风口护苗'),
  32: regular(32, '曲径寻糖'),
  33: regular(33, '藤桥连露'),
  34: regular(34, '追上新梢'),
  35: regular(35, '糖霜箭巷'),
  36: boss(36),

  // 第 19–27 天
  37: regular(37, '分岔蜂路'),
  38: regular(38, '蜜橘小舟'),
  39: regular(39, '守望花链'),
  40: regular(40, '蜂房秘匣'),
  41: regular(41, '两岸流蜜'),
  42: regular(42, '蜂道截击'),
  43: regular(43, '琥珀礁藏'),
  44: regular(44, '花心据点'),
  45: regular(45, '逐层追猎'),
  46: regular(46, '扇面滴金'),
  47: regular(47, '蜂蜡弯哨'),
  48: regular(48, '桥下蜜罐'),
  49: regular(49, '花茎采露'),
  50: regular(50, '果巷突围'),
  51: regular(51, '月湾遗赠'),
  52: regular(52, '蜂群岔哨'),
  53: regular(53, '蜜盾封渡'),
  54: boss(54),

  // 第 28–39 天
  55: regular(55, '鹿园门岗'),
  56: regular(56, '溪畔拾铃'),
  57: regular(57, '绕枝摘梨'),
  58: regular(58, '鹿影穿礁'),
  59: regular(59, '铃兰花匣'),
  60: regular(60, '梯田守望'),
  61: regular(61, '草场竞逐'),
  62: regular(62, '弯道连樱'),
  63: regular(63, '木桥关隘'),
  64: regular(64, '芽尖遗铃'),
  65: regular(65, '林檎成串'),
  66: regular(66, '月下追蹄'),
  67: regular(67, '岔路藏宝'),
  68: regular(68, '守候鹿舟'),
  69: regular(69, '花链合围'),
  70: regular(70, '方园采星'),
  71: regular(71, '双岸岗亭'),
  72: regular(72, '林外捷径'),
  73: regular(73, '岛礁串珠'),
  74: regular(74, '踏花逐鹿'),
  75: regular(75, '果阶深窖'),
  76: regular(76, '守住风场'),
  77: regular(77, '鹿角急弯'),
  78: boss(78),

  // 第 40–50 天
  79: regular(79, '蔷薇茎哨'),
  80: regular(80, '糖芯深巷'),
  81: regular(81, '弯月采糖'),
  82: regular(82, '王庭岔猎'),
  83: regular(83, '花船密函'),
  84: regular(84, '蔷薇锁阵'),
  85: regular(85, '菱庭追兵'),
  86: regular(86, '甜泉两岸'),
  87: regular(87, '侧门守卫'),
  88: regular(88, '珊瑚糖匣'),
  89: regular(89, '花瓣连舞'),
  90: regular(90, '王阶突袭'),
  91: regular(91, '扇下王冠'),
  92: regular(92, '宫墙转角'),
  93: regular(93, '双岛追缉'),
  94: regular(94, '玫瑰糖串'),
  95: regular(95, '御园门廊'),
  96: regular(96, '月池秘钥'),
  97: regular(97, '双枝结晶'),
  98: regular(98, '追渡王舟'),
  99: regular(99, '裂心花环'),
  100: boss(100),

  // 第 51–61 天
  101: regular(101, '报春溪猎'),
  102: regular(102, '绕林串灯'),
  103: regular(103, '岁寒礁哨'),
  104: regular(104, '迎春花匣'),
  105: regular(105, '橘阶满灯'),
  106: regular(106, '逐兽春原'),
  107: regular(107, '曲巷福袋'),
  108: regular(108, '守岁长桥'),
  109: regular(109, '循茎追影'),
  110: regular(110, '果巷糖灯'),
  111: regular(111, '月牙守岁'),
  112: regular(112, '岔口年礼'),
  113: regular(113, '花渡连灯'),
  114: regular(114, '双环猎迹'),
  115: regular(115, '菱园春藏'),
  116: regular(116, '河岸年关'),
  117: regular(117, '归林截兽'),
  118: regular(118, '礁间灯串'),
  119: regular(119, '护岁花心'),
  120: regular(120, '新春满仓'),
  121: regular(121, '春雷初响'),
  122: boss(122),
} satisfies ChapterPack<1>
