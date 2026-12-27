import { characters, pets } from '../data/characters'
import { plain } from '../art/mascot'
import type { Mode } from '../engine/core'
export const SAVE_KEY = 'sprout.adventure'
export type Metrics = Record<string, number>
export interface RecordEntry {
  score: number
  date: number
  mode: Mode
  length: number
  time: number
}
export const modes = {
  adventure: '冒险模式',
  endless: '无尽模式',
  survival: '生存挑战',
  arena: '竞技模式',
  daily: '每日挑战',
}
export function fresh() {
  return {
    version: 2,
    name: '小小冒险家',
    xp: 0,
    coins: 1280,
    gems: 50,
    mode: 'adventure' as Mode,
    stage: 0,
    outfit: { ...plain },
    pet: 0,
    owned: [0],
    petLevels: pets.map<number>((_, i) => (i ? 0 : 1)),
    decor: ['color0', 'hat0', 'tail0', 'trail0', 'face0'],
    stars: Array<number>(24).fill(0),
    talents: Array<number>(30).fill(0),
    stats: {} as Metrics,
    claimed: [] as string[],
    records: [] as RecordEntry[],
    settings: { music: 0.32, sfx: 0.6, mute: false, low: false, guide: true },
    day: 0,
    week: 0,
    season: 0,
    daily: {} as Metrics,
    weekly: {} as Metrics,
    seasonXp: 0,
    premium: false,
    activity: {} as Metrics,
    boosts: 0,
  }
}
export type Profile = ReturnType<typeof fresh>
const num = (n: unknown, base = 0, limit = 1e9) =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= limit ? Math.floor(n) : base
function dict(data: unknown) {
  const result: Metrics = {}
  if (data && typeof data === 'object')
    for (const [k, v] of Object.entries(data))
      if (/^[\w.-]{1,80}$/.test(k) && !Object.hasOwn(Object.prototype, k)) result[k] = num(v)
  return result
}
export function migrate(raw: string): Profile {
  const p = fresh(),
    v = JSON.parse(raw)
  if (!v || typeof v !== 'object' || Array.isArray(v) || typeof v.version !== 'number')
    throw Error('存档格式错误')
  if (v.version > p.version) throw Error('需要更新版本')
  if (v.version === 1) {
    v.coins = v.coins ?? v.gold
    v.xp = v.xp ?? v.exp
    v.version = 2
  }
  if (v.version !== p.version || typeof v.coins !== 'number') throw Error('存档不完整')
  for (const k of ['xp', 'coins', 'gems', 'day', 'week', 'season', 'seasonXp', 'boosts'] as const)
    p[k] = num(v[k], p[k])
  for (const k of ['stats', 'daily', 'weekly', 'activity'] as const) p[k] = dict(v[k])
  p.premium = v.premium === true
  if (typeof v.name === 'string' && /^[\p{L}\d_ ]{1,10}$/u.test(v.name)) p.name = v.name
  // Month and pass-expiry rendering require a valid date through the next season.
  if (p.day > 100_000_000 - 30) p.day = 0
  if (typeof v.mode === 'string' && Object.hasOwn(modes, v.mode)) p.mode = v.mode
  if (Array.isArray(v.owned))
    p.owned = [
      ...new Set<number>([
        0,
        ...v.owned.filter(
          (i: unknown) => Number.isInteger(i) && num(i, -1, characters.length - 1) !== -1,
        ),
      ]),
    ]
  for (const k of ['claimed', 'decor'] as const)
    if (Array.isArray(v[k]))
      p[k] = [
        ...new Set<string>([
          ...p[k],
          ...v[k].filter((s: unknown) => typeof s === 'string' && /^[\w.-]{1,60}$/.test(s)),
        ]),
      ]
  for (const k of ['stars', 'talents', 'petLevels'] as const)
    p[k] = p[k].map((n, i) => num(v[k]?.[i], n, k === 'petLevels' ? 5 : k === 'stars' ? 3 : 1))
  p.stage = num(v.stage, 0, p.stars.length - 1)
  if (p.stage && !p.stars[p.stage - 1]) p.stage = 0
  p.petLevels[0] ||= 1
  if (p.petLevels[num(v.pet)]) p.pet = num(v.pet)
  if (p.owned.includes(v.outfit?.skin)) p.outfit.skin = v.outfit.skin
  for (const k of ['color', 'hat', 'tail', 'trail', 'face'] as const) {
    const i = num(v.outfit?.[k], 0, { color: 4, hat: 3, tail: 2, trail: 3, face: 1 }[k])
    if (p.decor.includes(k + i)) p.outfit[k] = i
  }
  for (const k of ['music', 'sfx'] as const)
    if (typeof v.settings?.[k] === 'number' && v.settings[k] >= 0 && v.settings[k] <= 1)
      p.settings[k] = v.settings[k]
  for (const k of ['mute', 'low', 'guide'] as const)
    if (typeof v.settings?.[k] === 'boolean') p.settings[k] = v.settings[k]
  if (Array.isArray(v.records))
    p.records = v.records
      .filter(
        (rec: RecordEntry) =>
          rec &&
          typeof rec.mode === 'string' &&
          Object.hasOwn(modes, rec.mode) &&
          ['score', 'length', 'time', 'date'].every(
            (k) => num(rec[k as keyof RecordEntry], -1, 1e14) >= 0,
          ),
      )
      .slice(0, 100)
  return p
}
export class SaveManager {
  warning = ''
  private readOnly = false
  private snapshot?: string | null
  constructor(private storage?: Pick<Storage, 'getItem' | 'setItem'>) {
    if (!storage)
      try {
        this.storage = window.localStorage
      } catch {
        this.warning = '本地存储不可用，进度仅在本页保留'
      }
  }
  load(): Profile {
    if (!this.storage) return fresh()
    this.warning = ''
    this.readOnly = false
    for (const key of [SAVE_KEY, SAVE_KEY + '.bak']) {
      let raw
      try {
        raw = this.storage.getItem(key) ?? null
      } catch {
        // A read failure is not an empty slot. Never replace unseen progress.
        this.readOnly = true
        this.warning = '存档读取失败，进度仅在本页保留'
        return fresh()
      }
      if (key === SAVE_KEY) this.snapshot = raw
      if (!raw) continue
      try {
        const p = migrate(raw)
        if (key !== SAVE_KEY) this.warning = '已从备份恢复进度'
        return p
      } catch (e) {
        if ((e as Error).message === '需要更新版本') {
          this.readOnly = true
          this.warning = '发现较新版本的存档，本次不会覆盖'
          return fresh()
        }
        this.warning = '存档损坏，未找到可用备份'
      }
    }
    return fresh()
  }
  // Pull before applying each action, including settlement of an in-flight game.
  refresh() {
    if (this.storage && !this.readOnly) {
      try {
        if ((this.storage.getItem(SAVE_KEY) ?? null) !== this.snapshot) return this.load()
      } catch {
        // save() will report the failure without overwriting unseen data.
      }
    }
  }
  save(p: Profile) {
    if (this.readOnly || !this.storage) return false
    try {
      const old = this.storage.getItem(SAVE_KEY) ?? null
      if (old !== (this.snapshot ?? null)) {
        this.warning = '其他页面刚更新了存档，本次更改未保存'
        return false
      }
      const next = JSON.stringify(p)
      this.storage.setItem(SAVE_KEY, next)
      this.snapshot = next
      this.warning = ''
      // A full backup slot must not prevent a smaller primary update.
      try {
        if (old) migrate(old)
        this.storage.setItem(SAVE_KEY + '.bak', old || next)
      } catch {
        // Preserve the last usable backup if the previous primary was corrupt.
      }
      return true
    } catch {
      this.warning = '保存失败，进度仅在本页保留，请检查存储空间'
      return false
    }
  }
}
