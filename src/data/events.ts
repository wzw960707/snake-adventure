export type Reward = {
  kind: 'coins' | 'gems' | 'pet' | 'skin' | 'color' | 'hat' | 'tail' | 'trail' | 'face'
  amount: number
}
export interface EventConfig {
  name: string
  months: number[]
  metric: string
  label: string
  target: number
  reward: Reward
}
export const events: EventConfig[] = [
  {
    name: '新春寻宝会',
    months: [1, 2, 3],
    metric: 'food',
    label: '收集食物',
    target: 220,
    reward: { kind: 'pet', amount: 11 },
  },
  {
    name: '花园大作战',
    months: [4, 5],
    metric: 'kills',
    label: '击败怪物',
    target: 60,
    reward: { kind: 'pet', amount: 6 },
  },
  {
    name: '夏日海岛节',
    months: [6, 7, 8],
    metric: 'links',
    label: '激活羁绊',
    target: 4,
    reward: { kind: 'skin', amount: 15 },
  },
  {
    name: '南瓜糖果节',
    months: [9, 10],
    metric: 'picks',
    label: '学习技能',
    target: 36,
    reward: { kind: 'pet', amount: 10 },
  },
  {
    name: '雪地嘉年华',
    months: [11, 12],
    metric: 'adventureWins',
    label: '通过冒险关卡',
    target: 3,
    reward: { kind: 'skin', amount: 19 },
  },
]
export interface WelcomeReward {
  day: number
  title: string
  reward: Reward
}
export const welcomeRewards: readonly WelcomeReward[] = [
  { day: 1, title: '启程补给', reward: { kind: 'coins', amount: 150 } },
  { day: 2, title: '闪耀钻礼', reward: { kind: 'gems', amount: 10 } },
  { day: 3, title: '萌宠相伴', reward: { kind: 'pet', amount: 1 } },
  { day: 4, title: '成长基金', reward: { kind: 'coins', amount: 300 } },
  { day: 5, title: '星光头饰', reward: { kind: 'hat', amount: 3 } },
  { day: 6, title: '冒险礼钻', reward: { kind: 'gems', amount: 20 } },
  { day: 7, title: '终极大礼', reward: { kind: 'skin', amount: 7 } },
]
export const free: Reward[] = Array.from({ length: 15 }, (_, i) => {
  if (i === 4) return { kind: 'face', amount: 1 }
  if (i === 9) return { kind: 'pet', amount: 12 }
  if (i === 14) return { kind: 'skin', amount: 20 }
  return i % 3 === 2 ? { kind: 'gems', amount: 10 } : { kind: 'coins', amount: 130 + i * 10 }
})
export const premium: Reward[] = Array.from({ length: 15 }, (_, i) =>
  i === 2
    ? { kind: 'trail', amount: 3 }
    : i % 3 === 1
      ? { kind: 'gems', amount: 8 }
      : { kind: 'coins', amount: 240 + i * 10 },
)
