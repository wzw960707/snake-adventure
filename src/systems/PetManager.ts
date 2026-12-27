import type { Profile } from './SaveManager'
export const talents = [
  ['锐牙', '种子伤害 +3%'],
  ['远瞄', '射程 +8'],
  ['疾射', '攻击间隔 -3%'],
  ['重击', '暴击率 +3%'],
  ['追猎', '精英伤害 +5%'],
  ['炎心', '火环伤害 +5%'],
  ['毒刺', '毒雾伤害 +5%'],
  ['霜华', '冰冻延长 0.2 秒'],
  ['风轮', '飞刃增伤 +5%'],
  ['决心', '残血种子增伤 +6%'],
  ['坚韧', '受击保护 +0.2 秒'],
  ['灵巧', '体型半径 -0.3'],
  ['轻盈', '闪避率 +2%'],
  ['回气', '冲刺恢复 +6%'],
  ['警觉', '敌弹速度 -3%'],
  ['缓行', '怪物速度 -2%'],
  ['铁壁', '护盾冷却 -2 秒'],
  ['生机', '恢复间隔 -2 秒'],
  ['余晖', '复活保护 +1 秒'],
  ['坚定', '每局首次碰撞额外保护 1 秒'],
  ['学徒', '经验 +3%'],
  ['理财', '金币 +3%'],
  ['幸运', '稀有权重 +5%'],
  ['嗅觉', '吸收范围 +3'],
  ['节奏', '连击窗口 +0.2 秒'],
  ['寻金', '宝箱金币 +2'],
  ['灵感', '每次击败额外 1 经验'],
  ['冲浪', '香蕉加速 +0.5 秒'],
  ['蓄能', '能量果实强化 +0.5 秒'],
  ['回响', '每 20 个食物额外长一节'],
] as const
export class PetManager {
  timer = 0
  constructor(private profile?: Profile) {}
  bonus = (index: number) => (this.profile?.pet === index ? (this.profile.petLevels[index] + 3) / 4 : 0)
  talent = (index: number) => this.profile?.talents[index] || 0
  get power() {
    return 1 + this.bonus(4) * 0.05 + this.talent(0) * 0.03
  }
  get xp() {
    return 1 + this.bonus(0) * 0.05 + this.talent(20) * 0.03
  }
  get coins() {
    return 1 + this.bonus(1) * 0.05 + this.talent(21) * 0.03
  }
  shield(dt: number) {
    const b = this.bonus(2) || this.bonus(12)
    if (!b || (this.timer -= dt) > 0) return false
    this.timer = 120 - 22 * b
    return true
  }
}
