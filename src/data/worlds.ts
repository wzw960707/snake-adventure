export const worlds = [
  ['糖果森林', '布丁大王', '糖果雨更频繁', '#98da5a'],
  ['冰雪王国', '冰晶雪怪', '冰晶地带暂时减速', '#78c9ef'],
  ['熔岩火山', '熔岩巨兽', '留意地面喷发预警', '#ff8f51'],
  ['星空宇宙', '星环水母', '流星雨与失重加速交替', '#9c7bec'],
  ['魔法沙漠', '沙丘法老', '流沙使安全边界缓慢收缩', '#eeb75f'],
  ['机械都市', '齿轮暴君', '齿轮区周期放电，更多冲锋怪', '#60c7c7'],
] as const

export interface WorldEnv {
  bossFallback: number
  bossKills: number
  bossFood: number
  bossHp: number
  bossRadius: number
  bossSkillInterval: number
}

export const worldEnvs: readonly WorldEnv[] = [
  { bossFallback: 55, bossKills: 6, bossFood: 28, bossHp: 56, bossRadius: 36, bossSkillInterval: 7.5 },
  { bossFallback: 60, bossKills: 8, bossFood: 34, bossHp: 66, bossRadius: 37, bossSkillInterval: 7.0 },
  { bossFallback: 65, bossKills: 10, bossFood: 40, bossHp: 76, bossRadius: 38, bossSkillInterval: 6.5 },
  { bossFallback: 70, bossKills: 12, bossFood: 46, bossHp: 86, bossRadius: 37, bossSkillInterval: 6.2 },
  { bossFallback: 75, bossKills: 14, bossFood: 52, bossHp: 96, bossRadius: 39, bossSkillInterval: 6.0 },
  { bossFallback: 80, bossKills: 16, bossFood: 58, bossHp: 108, bossRadius: 40, bossSkillInterval: 5.5 },
] as const

export interface WorldRule {
  specialInterval: number
  bonusFoodType: number
  bonusFoodCount: number
  speedMod: number
  icePatchSlow: number
  gravityPeriod: number
  gravityWindow: number
  gravityBoost: number
  borderShrink: number
  maxBorder: number
  sandOuterSlow: number
  dangerZones: boolean
  zoneInterval: number
  zoneRadius: number
  extraChargerCap: number
  rockDelta: number
  bossChargeTarget: number
  bossMaxWait: number
}

export const worldRules: readonly WorldRule[] = [
  // 0: 糖果森林 — 高频糖果雨与轻快节奏
  {
    specialInterval: 9,
    bonusFoodType: 5,
    bonusFoodCount: 2,
    speedMod: 1,
    icePatchSlow: 1,
    gravityPeriod: 0,
    gravityWindow: 0,
    gravityBoost: 1,
    borderShrink: 0,
    maxBorder: 0,
    sandOuterSlow: 1,
    dangerZones: false,
    zoneInterval: 0,
    zoneRadius: 0,
    extraChargerCap: 0,
    rockDelta: 0,
    bossChargeTarget: 28,
    bossMaxWait: 55,
  },
  // 1: 冰雪王国 — 冰晶减速与冰面寒流、香蕉加速补给
  {
    specialInterval: 11,
    bonusFoodType: 2,
    bonusFoodCount: 1,
    speedMod: 1,
    icePatchSlow: 0.72,
    gravityPeriod: 0,
    gravityWindow: 0,
    gravityBoost: 1,
    borderShrink: 0,
    maxBorder: 0,
    sandOuterSlow: 1,
    dangerZones: false,
    zoneInterval: 0,
    zoneRadius: 0,
    extraChargerCap: 0,
    rockDelta: 1,
    bossChargeTarget: 36,
    bossMaxWait: 60,
  },
  // 2: 熔岩火山 — 地面熔岩喷发预警 + 高能果实高风险高回报
  {
    specialInterval: 10,
    bonusFoodType: 7,
    bonusFoodCount: 1,
    speedMod: 1.03,
    icePatchSlow: 1,
    gravityPeriod: 0,
    gravityWindow: 0,
    gravityBoost: 1,
    borderShrink: 0,
    maxBorder: 0,
    sandOuterSlow: 1,
    dangerZones: true,
    zoneInterval: 9.5,
    zoneRadius: 96,
    extraChargerCap: 0,
    rockDelta: 1,
    bossChargeTarget: 44,
    bossMaxWait: 65,
  },
  // 3: 星空宇宙 — 失重加速波与流星雨交替，场地更开阔
  {
    specialInterval: 10,
    bonusFoodType: 3,
    bonusFoodCount: 2,
    speedMod: 1,
    icePatchSlow: 1,
    gravityPeriod: 20,
    gravityWindow: 6,
    gravityBoost: 1.22,
    borderShrink: 0,
    maxBorder: 0,
    sandOuterSlow: 1,
    dangerZones: true,
    zoneInterval: 10.5,
    zoneRadius: 88,
    extraChargerCap: 0,
    rockDelta: -1,
    bossChargeTarget: 52,
    bossMaxWait: 70,
  },
  // 4: 魔法沙漠 — 流沙缩圈 + 外缘减速 + 绿洲金币补给
  {
    specialInterval: 10,
    bonusFoodType: 8,
    bonusFoodCount: 2,
    speedMod: 1,
    icePatchSlow: 1,
    gravityPeriod: 0,
    gravityWindow: 0,
    gravityBoost: 1,
    borderShrink: 0.72,
    maxBorder: 132,
    sandOuterSlow: 0.86,
    dangerZones: false,
    zoneInterval: 0,
    zoneRadius: 0,
    extraChargerCap: 0,
    rockDelta: 0,
    bossChargeTarget: 60,
    bossMaxWait: 75,
  },
  // 5: 机械都市 — 齿轮区周期放电 + 高密度冲锋怪 + 快节奏传送带移速
  {
    specialInterval: 9,
    bonusFoodType: 7,
    bonusFoodCount: 1,
    speedMod: 1.05,
    icePatchSlow: 1,
    gravityPeriod: 0,
    gravityWindow: 0,
    gravityBoost: 1,
    borderShrink: 0,
    maxBorder: 0,
    sandOuterSlow: 1,
    dangerZones: true,
    zoneInterval: 8.5,
    zoneRadius: 104,
    extraChargerCap: 5,
    rockDelta: 2,
    bossChargeTarget: 68,
    bossMaxWait: 80,
  },
] as const

export type Goal = 'eat' | 'kill' | 'time' | 'combo' | 'treasure' | 'boss'
export const stageNames = [
  '苹果草地',
  '莓果溪谷',
  '糖心宝窟',
  '布丁王座',
  '初雪小径',
  '极光冰川',
  '霜冻峡谷',
  '冰晶高塔',
  '炭火小道',
  '红岩地窟',
  '蒸汽湖畔',
  '烈焰之心',
  '银河列车',
  '许愿星海',
  '行星乐园',
  '群星之巅',
  '风沙绿洲',
  '沙丘遗迹',
  '黄金之路',
  '太阳神殿',
  '铜芯车站',
  '工厂迷宫',
  '电力核心',
  '终极引擎',
]
const targets: [Goal, number][] = [
  ['eat', 38],
  ['kill', 7],
  ['treasure', 3],
  ['boss', 1],
  ['combo', 14],
  ['time', 165],
  ['kill', 16],
  ['boss', 1],
  ['eat', 68],
  ['kill', 19],
  ['time', 175],
  ['boss', 1],
  ['combo', 18],
  ['treasure', 6],
  ['eat', 84],
  ['boss', 1],
  ['time', 190],
  ['treasure', 7],
  ['combo', 22],
  ['boss', 1],
  ['kill', 26],
  ['eat', 105],
  ['time', 205],
  ['boss', 1],
]
export function objective(goal: Goal, target: number, world: number) {
  return {
    goal,
    target,
    description: {
      eat: '收集 ' + target + ' 个食物',
      kill: '击败 ' + target + ' 只怪物',
      time: '存活 ' + target + ' 秒',
      combo: '达成 ' + target + ' 连击',
      treasure: '寻找 ' + target + ' 个宝箱',
      boss: '击败' + worlds[world][1],
    }[goal],
  }
}
function objectives(goal: Goal, target: number, id: number) {
  const world = Math.floor(id / 4),
    main = objective(goal, target, world)
  if (goal === 'time' || goal === 'boss') return [main]
  // 新手世界 (1-1 ~ 1-3) 压缩三段式目标数量，控制 1-1 在 60~100 秒内完成
  if (id === 0) return [main, objective('kill', 7, world), objective('treasure', 2, world)]
  if (id === 1) return [main, objective('treasure', 2, world), objective('eat', 30, world)]
  if (id === 2) return [main, objective('kill', 8, world), objective('eat', 36, world)]
  const hunt = objective('kill', 13 + world * 2, world)
  const picnic = objective('eat', 56 + world * 7, world)
  const loot = objective('treasure', 4 + world, world)
  switch (goal) {
    case 'eat':
      return [main, hunt, loot]
    case 'kill':
      return [main, loot, picnic]
    case 'combo':
      return [main, picnic, hunt]
    case 'treasure':
      return [main, hunt, picnic]
  }
}
export const levels = targets.map(([goal, target], id) => {
  const world = Math.floor(id / 4)
  const rule = worldRules[world]
  return {
    id,
    goal,
    target,
    world,
    rule,
    name: stageNames[id],
    code: world + 1 + '-' + ((id % 4) + 1),
    rocks: Math.max(1, 2 + Math.floor(id / 2) + (id % 4) + rule.rockDelta),
    seed: 8001 + id * 1637,
    description: objective(goal, target, world).description,
    objectives: objectives(goal, target, id),
  }
})
export const dailyRules = [
  ['甜蜜风暴', '糖果增多 · 出门自带贪吃领域'],
  ['环形试炼', '边界收缩 · 无生存系技能'],
  ['变速之旅', '速度呈波浪变化 · 初始护盾'],
  ['幻影对决', '分身开局 · 禁用攻击系技能'],
  ['寻宝高手', '宝箱雨 · 无成长系技能'],
  ['烈焰考验', '危险区频发 · 初始火焰冲击'],
] as const
export const utcDay = (date = Date.now()) => Math.floor(date / 86400000)
export const utcWeek = (day: number) => Math.floor((day + 3) / 7)
export const utcMonth = (day: number) => new Date(day * 86400000).toISOString().slice(0, 7)
export function dayRule(day: number) {
  return (day * 5 + 3) >>> 0
}
export const ruleFor = (day: number) => dayRule(day) % dailyRules.length
