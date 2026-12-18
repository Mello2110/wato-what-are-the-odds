import type { IdleEra } from './idleEngine'

export interface SoundSettings {
  bgmEnabled: boolean
  sfxEnabled: boolean
  bgmVolume: number // 0..1
  sfxVolume: number // 0..1
}

const SOUND_SETTINGS_KEY = 'wato_sound_settings_v1'

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  bgmEnabled: true,
  sfxEnabled: true,
  bgmVolume: 0.35, // Subtle & cozy by default
  sfxVolume: 0.6,
}

export function loadSoundSettings(): SoundSettings {
  try {
    const raw = localStorage.getItem(SOUND_SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SOUND_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<SoundSettings>
    return {
      bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : true,
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
      bgmVolume:
        typeof parsed.bgmVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.bgmVolume))
          : DEFAULT_SOUND_SETTINGS.bgmVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.sfxVolume))
          : DEFAULT_SOUND_SETTINGS.sfxVolume,
    }
  } catch {
    return { ...DEFAULT_SOUND_SETTINGS }
  }
}

export function saveSoundSettings(settings: SoundSettings): void {
  try {
    localStorage.setItem(SOUND_SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // ignore storage errors
  }
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

interface EraMusicProfile {
  bpm: number
  filterHz: number
  /** Pentatonic / modal scale in MIDI notes (used by both BGM and in-key SFX!) */
  scale: number[]
  /** 16-step bass pattern (MIDI note or 0 for rest) */
  bass: number[]
  /** 16-step gentle melody / arp pattern (MIDI note or 0 for rest) */
  melody: number[]
  /** 16-step subtle shimmer/pad chord root (MIDI note or 0) */
  pad: number[]
  /** Echo wet gain for spatial cohesion (higher in cosmic) */
  echoMix: number
}

const ERA_PROFILES: Record<IdleEra, EraMusicProfile> = {
  // Era 1 · Kitchen Table: Warm C Major pentatonic, cozy tea-time lilt (~92 BPM)
  kitchen: {
    bpm: 92,
    filterHz: 2100,
    scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84],
    bass: [48, 0, 0, 0, 55, 0, 0, 0, 53, 0, 0, 0, 55, 0, 52, 0],
    melody: [64, 0, 67, 0, 72, 0, 69, 0, 67, 0, 64, 0, 62, 0, 0, 0],
    pad: [60, 0, 0, 0, 0, 0, 0, 0, 65, 0, 0, 0, 67, 0, 0, 0],
    echoMix: 0.14,
  },
  // Era 2 · Velvet Salon: Smooth D Dorian jazz lounge (~102 BPM)
  velvet: {
    bpm: 102,
    filterHz: 2350,
    scale: [62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86],
    bass: [50, 0, 0, 53, 0, 0, 57, 0, 55, 0, 0, 52, 0, 0, 57, 0],
    melody: [69, 0, 72, 0, 74, 0, 0, 72, 69, 0, 65, 0, 67, 0, 69, 0],
    pad: [62, 0, 0, 0, 65, 0, 0, 0, 67, 0, 0, 0, 69, 0, 0, 0],
    echoMix: 0.2,
  },
  // Era 3 · Gold Vault: Confident F Lydian classy heist groove (~112 BPM)
  gold: {
    bpm: 112,
    filterHz: 2700,
    scale: [65, 67, 69, 71, 72, 74, 77, 79, 81, 84, 86],
    bass: [53, 0, 53, 0, 60, 0, 57, 0, 55, 0, 55, 0, 60, 0, 58, 0],
    melody: [72, 0, 74, 77, 0, 74, 72, 0, 69, 0, 72, 0, 79, 0, 77, 0],
    pad: [65, 0, 0, 0, 69, 0, 0, 0, 67, 0, 0, 0, 72, 0, 0, 0],
    echoMix: 0.22,
  },
  // Era 4 · Cosmic Lab: Airy A Minor / Lydian starry synth (~116 BPM)
  cosmic: {
    bpm: 116,
    filterHz: 3200,
    scale: [69, 71, 72, 76, 79, 81, 83, 84, 88, 91, 93],
    bass: [45, 0, 0, 52, 0, 0, 48, 0, 50, 0, 0, 55, 0, 0, 52, 0],
    melody: [76, 0, 81, 0, 83, 0, 79, 0, 76, 0, 72, 0, 79, 0, 81, 0],
    pad: [69, 0, 0, 0, 72, 0, 0, 0, 76, 0, 0, 0, 79, 0, 0, 0],
    echoMix: 0.34,
  },
}

/**
 * Unified Cozy Pixel Audio Engine
 * All BGM and SFX share the exact same warm low-passed timbre bus,
 * soft stereo-like echo send, and scale-locked harmonics per Era.
 */
class PixelSoundEngine {
  private ctx: AudioContext | null = null
  private bgmBus: GainNode | null = null
  private bgmFilter: BiquadFilterNode | null = null
  private sfxBus: GainNode | null = null
  private echoSend: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null

  private settings: SoundSettings = loadSoundSettings()
  private era: IdleEra = 'kitchen'
  private surgeActive = false
  private stepIndex = 0
  private loopTimer: number | null = null
  private unlocked = false

  // Anti-spam cooldown timestamps (ms)
  private lastBotPingAt = 0
  private lastManualSfxAt = 0

  public getSettings(): SoundSettings {
    return { ...this.settings }
  }

  public updateSettings(partial: Partial<SoundSettings>): SoundSettings {
    this.settings = { ...this.settings, ...partial }
    saveSoundSettings(this.settings)
    this.applyVolumes()
    if (this.settings.bgmEnabled && this.unlocked) {
      this.startLoopIfNeeded()
    } else if (!this.settings.bgmEnabled) {
      this.stopLoop()
    }
    return this.getSettings()
  }

  public setEra(nextEra: IdleEra): void {
    if (this.era === nextEra) return
    const hadUnlocked = this.unlocked
    this.era = nextEra
    if (!this.ctx || !this.bgmFilter || !this.echoSend || !this.bgmBus) return

    const now = this.ctx.currentTime
    const profile = ERA_PROFILES[nextEra]

    // Smoothly transition filter warmth & echo to match the new Era theme
    this.bgmFilter.frequency.cancelScheduledValues(now)
    this.bgmFilter.frequency.setValueAtTime(this.bgmFilter.frequency.value, now)
    this.bgmFilter.frequency.exponentialRampToValueAtTime(profile.filterHz, now + 0.75)

    this.echoSend.gain.cancelScheduledValues(now)
    this.echoSend.gain.setValueAtTime(this.echoSend.gain.value, now)
    this.echoSend.gain.linearRampToValueAtTime(profile.echoMix, now + 0.75)

    // Brief gentle dip & rise on BGM bus so tempo/harmony shift feels seamless
    if (this.settings.bgmEnabled && hadUnlocked) {
      const targetGain = this.settings.bgmVolume * 0.24
      this.bgmBus.gain.cancelScheduledValues(now)
      this.bgmBus.gain.setValueAtTime(this.bgmBus.gain.value, now)
      this.bgmBus.gain.linearRampToValueAtTime(targetGain * 0.35, now + 0.25)
      this.bgmBus.gain.linearRampToValueAtTime(targetGain, now + 0.8)
      this.restartLoopTiming()
    }
  }

  public setSurgeActive(active: boolean): void {
    if (this.surgeActive === active) return
    this.surgeActive = active
    if (this.unlocked && this.settings.bgmEnabled) {
      this.restartLoopTiming()
    }
  }

  /** Call on first user gesture to unlock Web Audio cleanly without browser errors. */
  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      this.ctx = ctx

      const master = ctx.createGain()
      master.gain.value = 0.9
      master.connect(ctx.destination)

      // Shared warm echo feedback loop (cohesive room feel for all pixel tones)
      const delay = ctx.createDelay(0.6)
      delay.delayTime.value = 0.24
      const echoFb = ctx.createGain()
      echoFb.gain.value = 0.28
      const echoLp = ctx.createBiquadFilter()
      echoLp.type = 'lowpass'
      echoLp.frequency.value = 1800
      const echoSend = ctx.createGain()
      echoSend.gain.value = ERA_PROFILES[this.era].echoMix

      echoSend.connect(delay)
      delay.connect(echoLp)
      echoLp.connect(echoFb)
      echoFb.connect(delay)
      echoLp.connect(master)
      this.echoSend = echoSend

      // BGM Bus (warm low-pass so background music stays soft & cozy)
      const bgmFilter = ctx.createBiquadFilter()
      bgmFilter.type = 'lowpass'
      bgmFilter.frequency.value = ERA_PROFILES[this.era].filterHz
      bgmFilter.Q.value = 0.7
      const bgmBus = ctx.createGain()
      bgmBus.gain.value = 0.0001
      bgmBus.connect(bgmFilter)
      bgmFilter.connect(master)
      bgmFilter.connect(echoSend)
      this.bgmBus = bgmBus
      this.bgmFilter = bgmFilter

      // SFX Bus (slightly brighter than BGM, same warm pixel character)
      const sfxFilter = ctx.createBiquadFilter()
      sfxFilter.type = 'lowpass'
      sfxFilter.frequency.value = 3600
      sfxFilter.Q.value = 0.6
      const sfxBus = ctx.createGain()
      sfxBus.gain.value = 0.0001
      sfxBus.connect(sfxFilter)
      sfxFilter.connect(master)
      sfxFilter.connect(echoSend)
      this.sfxBus = sfxBus

      // Pre-generate soft noise buffer for woody dice & paper card clicks
      const len = Math.floor(ctx.sampleRate * 0.2)
      const buf = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.04))
      }
      this.noiseBuffer = buf
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    this.unlocked = true
    this.applyVolumes()
    if (this.settings.bgmEnabled) {
      this.startLoopIfNeeded()
    }
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.bgmBus || !this.sfxBus) return
    const now = this.ctx.currentTime
    // BGM is intentionally subtle (max ~0.24 internal gain) so it never dominates
    const bgmTarget = this.settings.bgmEnabled ? Math.max(0.0001, this.settings.bgmVolume * 0.24) : 0.0001
    const sfxTarget = this.settings.sfxEnabled ? Math.max(0.0001, this.settings.sfxVolume * 0.55) : 0.0001
    this.bgmBus.gain.cancelScheduledValues(now)
    this.bgmBus.gain.setTargetAtTime(bgmTarget, now, 0.08)
    this.sfxBus.gain.cancelScheduledValues(now)
    this.sfxBus.gain.setTargetAtTime(sfxTarget, now, 0.03)
  }

  private startLoopIfNeeded(): void {
    if (this.loopTimer !== null || !this.settings.bgmEnabled || !this.ctx) return
    const profile = ERA_PROFILES[this.era]
    const bpm = this.surgeActive ? profile.bpm * 1.1 : profile.bpm
    const stepMs = Math.round((60 / bpm / 2) * 1000) // Eighth-note pulse
    this.loopTimer = window.setInterval(() => this.playBgmStep(), stepMs)
  }

  private restartLoopTiming(): void {
    this.stopLoop()
    this.startLoopIfNeeded()
  }

  private stopLoop(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer)
      this.loopTimer = null
    }
  }

  /** Core warm pixel voice shared by BOTH BGM and SFX for unified timbre */
  private playTone(opts: {
    bus: 'bgm' | 'sfx'
    freq: number
    wave: OscillatorType
    duration: number
    gain: number
    delaySec?: number
    attackSec?: number
    slideToFreq?: number
  }): void {
    if (!this.ctx || !this.bgmBus || !this.sfxBus) return
    const now = this.ctx.currentTime + (opts.delaySec ?? 0)
    const osc = this.ctx.createOscillator()
    const env = this.ctx.createGain()

    osc.type = opts.wave
    osc.frequency.setValueAtTime(opts.freq, now)
    if (opts.slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.slideToFreq), now + opts.duration)
    }

    const attack = opts.attackSec ?? 0.008
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(opts.gain, now + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration)

    osc.connect(env)
    env.connect(opts.bus === 'bgm' ? this.bgmBus : this.sfxBus)

    osc.start(now)
    osc.stop(now + opts.duration + 0.02)
  }

  private playFilteredClick(freq: number, duration: number, gain: number, delaySec = 0): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return
    const now = this.ctx.currentTime + delaySec
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer

    const bp = this.ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(freq, now)
    bp.Q.value = 1.8

    const env = this.ctx.createGain()
    env.gain.setValueAtTime(gain, now)
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    src.connect(bp)
    bp.connect(env)
    env.connect(this.sfxBus)
    src.start(now)
    src.stop(now + duration + 0.02)
  }

  private playBgmStep(): void {
    if (!this.ctx || !this.settings.bgmEnabled || document.hidden) return
    const profile = ERA_PROFILES[this.era]
    const i = this.stepIndex % 16
    this.stepIndex = (this.stepIndex + 1) % 16

    const bassMidi = profile.bass[i]
    if (bassMidi > 0) {
      this.playTone({
        bus: 'bgm',
        freq: midiToFreq(bassMidi),
        wave: 'triangle',
        duration: 0.34,
        gain: 0.42,
        attackSec: 0.015,
      })
    }

    const melMidi = profile.melody[i]
    if (melMidi > 0) {
      this.playTone({
        bus: 'bgm',
        freq: midiToFreq(melMidi),
        wave: 'square',
        duration: 0.22,
        gain: 0.14,
        attackSec: 0.012,
      })
    }

    const padMidi = profile.pad[i]
    if (padMidi > 0) {
      // Soft harmonic fifth shimmer
      this.playTone({
        bus: 'bgm',
        freq: midiToFreq(padMidi),
        wave: 'triangle',
        duration: 0.65,
        gain: 0.15,
        attackSec: 0.04,
      })
      if (this.surgeActive) {
        this.playTone({
          bus: 'bgm',
          freq: midiToFreq(padMidi + 12),
          wave: 'sine',
          duration: 0.18,
          gain: 0.12,
          delaySec: 0.08,
        })
      }
    }
  }

  private canPlaySfx(): boolean {
    if (!this.settings.sfxEnabled) return false
    if (!this.unlocked) this.unlock()
    return Boolean(this.ctx && this.sfxBus)
  }

  // =========================================================
  // LAYER 1: Manual Table Feedback (Scale-Locked to Current Era!)
  // =========================================================

  public playTableAction(game: 'coin' | 'dice' | 'card'): void {
    if (!this.canPlaySfx()) return
    const nowMs = Date.now()
    if (nowMs - this.lastManualSfxAt < 45) return
    this.lastManualSfxAt = nowMs

    const scale = ERA_PROFILES[this.era].scale
    if (game === 'coin') {
      // Crisp warm metallic coin flick
      this.playTone({
        bus: 'sfx',
        freq: midiToFreq(scale[5]),
        slideToFreq: midiToFreq(scale[7]),
        wave: 'triangle',
        duration: 0.09,
        gain: 0.22,
      })
    } else if (game === 'dice') {
      // Two tiny woody pixel taps
      this.playFilteredClick(950, 0.045, 0.28, 0)
      this.playFilteredClick(1250, 0.045, 0.22, 0.055)
    } else {
      // Soft card draw swish
      this.playFilteredClick(2200, 0.065, 0.2, 0)
    }
  }

  public playManualHit(streakHits: number, isCrit: boolean): void {
    if (!this.canPlaySfx()) return
    const scale = ERA_PROFILES[this.era].scale
    // Climbing pitch with streak (Balatro / Mario coin feel — always in key!)
    const idx = Math.min(scale.length - 2, Math.max(0, streakHits - 1))
    const baseFreq = midiToFreq(scale[idx])
    const topFreq = midiToFreq(scale[Math.min(scale.length - 1, idx + 2)])

    this.playTone({
      bus: 'sfx',
      freq: baseFreq,
      wave: 'triangle',
      duration: 0.14,
      gain: 0.34,
    })
    this.playTone({
      bus: 'sfx',
      freq: topFreq,
      wave: 'square',
      duration: 0.18,
      gain: 0.15,
      delaySec: 0.045,
    })

    if (isCrit) {
      this.playTone({
        bus: 'sfx',
        freq: topFreq * 1.5,
        wave: 'triangle',
        duration: 0.24,
        gain: 0.26,
        delaySec: 0.09,
      })
    }
  }

  public playManualMiss(): void {
    if (!this.canPlaySfx()) return
    const scale = ERA_PROFILES[this.era].scale
    // Soft, gentle downward wood-thump (never harsh or frustrating)
    this.playTone({
      bus: 'sfx',
      freq: midiToFreq(scale[2] - 12),
      slideToFreq: midiToFreq(scale[0] - 14),
      wave: 'triangle',
      duration: 0.14,
      gain: 0.24,
    })
  }

  public playShieldBlock(): void {
    if (!this.canPlaySfx()) return
    const scale = ERA_PROFILES[this.era].scale
    this.playTone({
      bus: 'sfx',
      freq: midiToFreq(scale[3]),
      wave: 'square',
      duration: 0.11,
      gain: 0.18,
    })
    this.playTone({
      bus: 'sfx',
      freq: midiToFreq(scale[6]),
      wave: 'triangle',
      duration: 0.2,
      gain: 0.28,
      delaySec: 0.05,
    })
  }

  // =========================================================
  // LAYER 2: Background Machines (Strictly Throttled & Subtle!)
  // =========================================================

  /** Subtle warm coin-ping for special background events (CRIT or 3+ bot streak). Hard-throttled. */
  public playBackgroundCoinPing(isBig = false): void {
    if (!this.canPlaySfx() || document.hidden) return
    const nowMs = Date.now()
    if (nowMs - this.lastBotPingAt < 3200) return // Max once every 3.2 seconds!
    this.lastBotPingAt = nowMs

    const scale = ERA_PROFILES[this.era].scale
    const note = isBig ? scale[7] : scale[5]
    this.playTone({
      bus: 'sfx',
      freq: midiToFreq(note),
      wave: 'triangle',
      duration: 0.11,
      gain: 0.13, // Intentionally quieter than manual table
    })
    if (isBig) {
      this.playTone({
        bus: 'sfx',
        freq: midiToFreq(scale[9]),
        wave: 'sine',
        duration: 0.14,
        gain: 0.11,
        delaySec: 0.055,
      })
    }
  }

  // =========================================================
  // LAYER 3: Milestones, Shop & Events (Cohesive Pixel Fanfares)
  // =========================================================

  public playBuyUpgrade(): void {
    if (!this.canPlaySfx()) return
    const scale = ERA_PROFILES[this.era].scale
    this.playTone({ bus: 'sfx', freq: midiToFreq(scale[2]), wave: 'triangle', duration: 0.09, gain: 0.28 })
    this.playTone({ bus: 'sfx', freq: midiToFreq(scale[5]), wave: 'square', duration: 0.14, gain: 0.14, delaySec: 0.05 })
  }

  public playSurgeStart(): void {
    if (!this.canPlaySfx()) return
    const scale = ERA_PROFILES[this.era].scale
    ;[0, 2, 4, 7].forEach((step, idx) => {
      this.playTone({
        bus: 'sfx',
        freq: midiToFreq(scale[step]),
        wave: 'triangle',
        duration: 0.16,
        gain: 0.22,
        delaySec: idx * 0.045,
      })
    })
  }

  public playMilestoneFanfare(): void {
    if (!this.canPlaySfx()) return
    const scale = ERA_PROFILES[this.era].scale
    ;[0, 2, 4, 5].forEach((step, idx) => {
      const last = idx === 3
      this.playTone({
        bus: 'sfx',
        freq: midiToFreq(scale[step]),
        wave: last ? 'square' : 'triangle',
        duration: last ? 0.34 : 0.13,
        gain: last ? 0.18 : 0.26,
        delaySec: idx * 0.075,
      })
    })
  }

  public playCrisisAlert(): void {
    if (!this.canPlaySfx()) return
    const scale = ERA_PROFILES[this.era].scale
    this.playTone({ bus: 'sfx', freq: midiToFreq(scale[3] - 12), wave: 'square', duration: 0.16, gain: 0.16 })
    this.playTone({ bus: 'sfx', freq: midiToFreq(scale[0] - 12), wave: 'square', duration: 0.24, gain: 0.18, delaySec: 0.14 })
  }

  public playAscentChord(): void {
    if (!this.canPlaySfx()) return
    const scale = ERA_PROFILES[this.era].scale
    ;[0, 2, 4, 5, 7, 9].forEach((step, idx) => {
      this.playTone({
        bus: 'sfx',
        freq: midiToFreq(scale[step]),
        wave: idx % 2 === 0 ? 'triangle' : 'sine',
        duration: 0.45,
        gain: 0.22,
        delaySec: idx * 0.065,
      })
    })
  }
}

export const soundEngine = new PixelSoundEngine()
