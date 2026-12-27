import type { Cue } from '../engine/core'
import type { Profile } from './SaveManager'
// Original plucked loops, scheduled against AudioContext time. No remote audio.
const patterns = {
  lobby: [
    72, 76, 79, 81, 0, 79, 76, 74, 69, 72, 76, 0, 74, 72, 0, 67, 65, 69, 72, 76, 77, 0, 76, 72, 71, 74,
    79, 83, 81, 79, 0, 74,
  ],
  play: [
    64, 67, 0, 72, 76, 0, 71, 67, 62, 65, 69, 72, 0, 69, 65, 0, 60, 64, 67, 0, 72, 76, 72, 67, 62, 67,
    71, 74, 79, 0, 74, 71,
  ],
}
const cues: Record<Cue, number[]> = {
  eat: [79, 86],
  coin: [88, 93],
  click: [72, 77],
  level: [72, 76, 79, 84],
  combo: [84, 88, 91],
  cast: [65, 72, 81],
  hit: [51, 44],
  boss: [43, 48, 42],
  win: [67, 72, 76, 79, 84, 88],
  lose: [67, 63, 58, 55],
}
export class AudioManager {
  private context?: AudioContext
  private music?: GainNode
  private effects?: GainNode
  private track: keyof typeof patterns = 'lobby'
  private index = 0
  private next = 0
  private running = false
  private lastCast = -1
  constructor(private settings: Profile['settings']) {}
  unlock() {
    if (!window.AudioContext) return
    if (!this.context) {
      const ctx = (this.context = new AudioContext())
      this.music = ctx.createGain()
      this.music.connect(ctx.destination)
      this.effects = ctx.createGain()
      this.effects.connect(ctx.destination)
      this.sync()
      window.setInterval(() => this.schedule(), 75)
    }
    if (!document.hidden && this.context.state === 'suspended')
      void this.context.resume().catch(() => {})
  }
  sync() {
    if (!this.context) return
    const s = this.settings,
      at = this.context.currentTime
    this.music!.gain.setTargetAtTime(this.running && !s.mute ? s.music : 0, at, 0.018)
    this.effects!.gain.setTargetAtTime(s.mute ? 0 : s.sfx, at, 0.012)
  }
  scene(track: keyof typeof patterns, active = true) {
    if (track !== this.track) {
      this.index = 0
      this.track = track
      this.next = 0
    }
    this.running = active
    this.sync()
  }
  visibility() {
    if (document.hidden) void this.context?.suspend()
    else if (this.context) this.unlock()
  }
  private note(
    bus: GainNode,
    key: number,
    start: number,
    duration: number,
    vol: number,
    wave: OscillatorType = 'sine',
  ) {
    const ctx = this.context!,
      o = ctx.createOscillator(),
      v = ctx.createGain()
    o.type = wave
    o.frequency.value = 440 * 2 ** ((key - 69) / 12)
    v.gain.setValueAtTime(0.0001, start)
    v.gain.exponentialRampToValueAtTime(vol, start + 0.009)
    v.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    o.connect(v)
    v.connect(bus)
    o.start(start)
    o.stop(start + duration + 0.02)
    o.onended = () => {
      o.disconnect()
      v.disconnect()
    }
  }
  cue = (cue: Cue) => {
    const t = this.context?.currentTime
    if (t === undefined || !this.effects || this.settings.mute || !this.settings.sfx) return
    if (cue === 'cast') {
      if (t - this.lastCast < 0.25) return
      this.lastCast = t
    }
    const fast = cue === 'eat' || cue === 'click' || cue === 'coin'
    cues[cue].forEach((n, i) =>
      this.note(
        this.effects!,
        n,
        t + i * (fast ? 0.045 : 0.105),
        fast ? 0.18 : 0.4,
        fast ? 0.13 : 0.18,
        cue === 'hit' ? 'triangle' : 'sine',
      ),
    )
  }
  private schedule() {
    const ctx = this.context
    if (!ctx || ctx.state !== 'running' || !this.running || this.settings.mute || !this.settings.music)
      return
    const lobby = this.track === 'lobby',
      step = lobby ? 0.28 : 0.215
    this.next = Math.max(this.next, ctx.currentTime + 0.01)
    while (this.next < ctx.currentTime + 0.16) {
      const n = patterns[this.track][this.index],
        bass = (lobby ? [48, 45, 41, 43] : [45, 41, 48, 43])[Math.floor(this.index / 8)]
      if (n) this.note(this.music!, n, this.next, 0.48, 0.14)
      if (this.index % 4 === 0) this.note(this.music!, bass, this.next, 0.84, 0.14, 'triangle')
      if (this.index % 4 === 2) this.note(this.music!, bass + 7, this.next, 0.3, 0.072)
      this.index = (this.index + 1) % 32
      this.next += step
    }
  }
}
