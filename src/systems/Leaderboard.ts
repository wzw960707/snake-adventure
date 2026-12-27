import type { Profile, RecordEntry } from './SaveManager'
import type { Mode } from '../engine/core'
import { utcDay } from '../data/worlds'
export interface Leaderboard {
  top(mode: Mode, limit?: number): RecordEntry[]
  submit(entry: RecordEntry): boolean
}
export class LocalLeaderboard implements Leaderboard {
  constructor(private p: Profile) {}
  top(mode: Mode, limit = 20) {
    return this.p.records
      .filter((e) => e.mode === mode && (mode !== 'daily' || utcDay(e.date) === utcDay()))
      .sort((a, b) => b.score - a.score || b.length - a.length)
      .slice(0, limit)
  }
  submit(entry: RecordEntry) {
    if (entry.mode === 'daily' && utcDay(entry.date) !== utcDay()) return false
    this.p.records = this.p.records.filter((e) => e.mode !== 'daily' || utcDay(e.date) === utcDay())
    this.p.records.push(entry)
    const sorted = this.top(entry.mode, 21)
    if (sorted.length > 20) this.p.records.splice(this.p.records.indexOf(sorted.at(-1)!), 1)
    return sorted[0] === entry
  }
}
