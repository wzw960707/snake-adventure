import { characters, pets } from '../data/characters'
import { plain } from '../art/mascot'
import type { Mode } from '../engine/core'
export const SAVE_KEY = 'sprout.adventure'
export const EXPORT_FORMAT = 'sprout.adventure.export'
export const EXPORT_SCHEMA_VERSION = 1
export type Metrics = Record<string, number>
export interface RecordEntry {
  score: number
  date: number
  mode: Mode
  length: number
  time: number
}
export interface ExportEnvelope {
  format: typeof EXPORT_FORMAT
  schemaVersion: number
  profileVersion: number
  exportedAt: number
  profile: Profile
}
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem'> &
  Partial<Pick<Storage, 'removeItem'>>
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
    stars: Array<number>(730).fill(0),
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
export function exportSave(p: Profile): string {
  const clean = migrate(JSON.stringify(p))
  const envelope: ExportEnvelope = {
    format: EXPORT_FORMAT,
    schemaVersion: EXPORT_SCHEMA_VERSION,
    profileVersion: clean.version,
    exportedAt: Date.now(),
    profile: clean,
  }
  return JSON.stringify(envelope)
}
export function importSave(raw: string): Profile {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw Error('存档 JSON 解析失败')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('存档格式错误')
  const data = parsed as Record<string, unknown>
  if ('format' in data) {
    if (data.format !== EXPORT_FORMAT) throw Error('不支持的存档导出格式')
    if (typeof data.schemaVersion !== 'number' || !Number.isInteger(data.schemaVersion) || data.schemaVersion < 1)
      throw Error('导出存档版本无效')
    if (data.schemaVersion > EXPORT_SCHEMA_VERSION) throw Error('导出格式版本过新，请更新游戏')
    const currentVersion = fresh().version
    if (typeof data.profileVersion !== 'number' || !Number.isInteger(data.profileVersion))
      throw Error('存档版本号缺失')
    if (data.profileVersion > currentVersion) throw Error('需要更新版本')
    if (!data.profile || typeof data.profile !== 'object' || Array.isArray(data.profile))
      throw Error('存档内容缺失')
    const inner = data.profile as Record<string, unknown>
    if (typeof inner.version === 'number' && inner.version !== data.profileVersion)
      throw Error('存档版本号不一致')
    return migrate(JSON.stringify({ ...inner, version: data.profileVersion }))
  }
  return migrate(raw)
}
function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { name?: unknown; code?: unknown }
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  )
}
function trimForQuota(p: Profile, maxRecords: number): Profile {
  const records =
    maxRecords > 0
      ? [...p.records].sort((a, b) => b.score - a.score || b.date - a.date).slice(0, maxRecords)
      : []
  return { ...p, records }
}
export class SaveManager {
  warning = ''
  private readOnly = false
  private snapshot?: string | null
  private pendingRaw?: string
  constructor(private storage?: SaveStorage) {
    if (!storage)
      try {
        this.storage = window.localStorage
      } catch {
        this.warning = '本地存储不可用，进度仅在本页保留'
      }
  }
  get hasPending() {
    return this.pendingRaw !== undefined
  }
  getPendingSnapshot(): Profile | undefined {
    if (!this.pendingRaw) return undefined
    try {
      return migrate(this.pendingRaw)
    } catch {
      return undefined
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
        if ((this.storage.getItem(SAVE_KEY) ?? null) !== this.snapshot) {
          this.pendingRaw = undefined
          return this.load()
        }
      } catch {
        // save() will report the failure without overwriting unseen data.
      }
    }
  }
  private tryQuotaFallback(p: Profile, full: string): { written: string; warning: string } | undefined {
    if (!this.storage) return undefined
    try {
      this.storage.removeItem?.(SAVE_KEY + '.bak')
    } catch {
      // Continue with trimmed payload attempts even if backup removal fails.
    }
    const candidates: Array<{ payload: string; warning: string }> = [
      { payload: full, warning: '存储空间紧张，已清理备份并保存进度' },
      {
        payload: JSON.stringify(trimForQuota(p, 20)),
        warning: '存储空间不足，已裁剪历史记录并保存核心进度',
      },
      {
        payload: JSON.stringify(trimForQuota(p, 0)),
        warning: '存储空间不足，已清空历史记录并保存核心进度',
      },
    ]
    for (const candidate of candidates) {
      try {
        this.storage.setItem(SAVE_KEY, candidate.payload)
        return { written: candidate.payload, warning: candidate.warning }
      } catch (err) {
        if (!isQuotaError(err)) return undefined
      }
    }
    return undefined
  }
  save(p: Profile) {
    if (this.readOnly || !this.storage) return false
    const next = JSON.stringify(p)
    try {
      const old = this.storage.getItem(SAVE_KEY) ?? null
      if (old !== (this.snapshot ?? null)) {
        this.warning = '其他页面刚更新了存档，本次更改未保存'
        return false
      }
      try {
        this.storage.setItem(SAVE_KEY, next)
        this.snapshot = next
        this.pendingRaw = undefined
        this.warning = ''
        // A full backup slot must not prevent a smaller primary update.
        try {
          if (old) migrate(old)
          this.storage.setItem(SAVE_KEY + '.bak', old || next)
        } catch {
          // Preserve the last usable backup if the previous primary was corrupt.
        }
        return true
      } catch (err) {
        if (isQuotaError(err)) {
          const fallback = this.tryQuotaFallback(p, next)
          if (fallback) {
            this.snapshot = fallback.written
            this.pendingRaw = undefined
            this.warning = fallback.warning
            return true
          }
        }
        this.pendingRaw = next
        this.warning = '保存失败，进度仅在本页保留，请检查存储空间'
        return false
      }
    } catch {
      this.pendingRaw = next
      this.warning = '保存失败，进度仅在本页保留，请检查存储空间'
      return false
    }
  }
  saveWithRetry(p: Profile, attempts = 3): boolean {
    const tries = Math.max(1, attempts)
    for (let i = 0; i < tries; i++) {
      if (this.save(p)) return true
      if (this.readOnly || !this.storage) break
      if (this.warning === '其他页面刚更新了存档，本次更改未保存') break
    }
    if (!this.readOnly && this.storage) this.pendingRaw = JSON.stringify(p)
    return false
  }
  retryPending(): boolean {
    if (!this.pendingRaw) return true
    if (this.readOnly || !this.storage) return false
    const snap = this.getPendingSnapshot()
    if (!snap) {
      this.pendingRaw = undefined
      return false
    }
    return this.save(snap)
  }
  exportProfile(p: Profile): string {
    return exportSave(p)
  }
  importProfile(raw: string): { ok: boolean; profile?: Profile; error?: string } {
    let profile: Profile
    try {
      profile = importSave(raw)
    } catch (err) {
      return { ok: false, error: (err as Error).message || '存档导入失败' }
    }
    if (this.readOnly || !this.storage) {
      return { ok: false, profile, error: this.warning || '当前存储为只读状态，无法写入存档' }
    }
    try {
      this.snapshot = this.storage.getItem(SAVE_KEY) ?? null
    } catch {
      return { ok: false, profile, error: '存档读取失败，无法导入' }
    }
    if (!this.saveWithRetry(profile, 2)) {
      return { ok: false, profile, error: this.warning || '导入保存失败' }
    }
    return { ok: true, profile }
  }
}
