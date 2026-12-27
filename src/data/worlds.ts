export const worlds = [
  ['糖果森林', '布丁大王', '糖果雨更频繁', '#98da5a'],
  ['冰雪王国', '冰晶雪怪', '冰晶地带暂时减速', '#78c9ef'],
  ['熔岩火山', '熔岩巨兽', '留意地面喷发预警', '#ff8f51'],
  ['星空宇宙', '星环水母', '流星雨与失重加速交替', '#9c7bec'],
  ['魔法沙漠', '沙丘法老', '流沙使安全边界缓慢收缩', '#eeb75f'],
  ['机械都市', '齿轮暴君', '齿轮区周期放电，更多冲锋怪', '#60c7c7'],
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
  ['eat', 75],
  ['kill', 14],
  ['treasure', 5],
  ['boss', 1],
  ['combo', 14],
  ['time', 180],
  ['kill', 18],
  ['boss', 1],
  ['eat', 86],
  ['kill', 21],
  ['time', 185],
  ['boss', 1],
  ['combo', 19],
  ['treasure', 7],
  ['eat', 99],
  ['boss', 1],
  ['time', 205],
  ['treasure', 8],
  ['combo', 24],
  ['boss', 1],
  ['kill', 28],
  ['eat', 120],
  ['time', 220],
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
  const hunt = objective('kill', 16 + world, world)
  const picnic = objective('eat', 76 + world * 5, world)
  const loot = objective('treasure', 5 + world, world)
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
export const levels = targets.map(([goal, target], id) => ({
  id,
  goal,
  target,
  world: Math.floor(id / 4),
  name: stageNames[id],
  code: Math.floor(id / 4) + 1 + '-' + ((id % 4) + 1),
  rocks: 2 + Math.floor(id / 2) + (id % 4),
  seed: 8001 + id * 1637,
  description: objective(goal, target, Math.floor(id / 4)).description,
  objectives: objectives(goal, target, id),
}))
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
