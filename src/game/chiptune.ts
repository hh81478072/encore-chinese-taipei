import {
  BGM_BASS_DATA,
  BGM_BPM,
  BGM_LEAD_DATA,
  BGM_TICKS_PER_BEAT,
  BGM_TOTAL_TICKS,
} from './bgmScore'

interface CompiledNote {
  durTicks: number
  freq: number
  primary: boolean
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

function buildTickBuckets(flatData: readonly number[], totalTicks: number): CompiledNote[][] {
  const buckets: CompiledNote[][] = Array.from({ length: totalTicks }, () => [])
  for (let i = 0; i + 3 < flatData.length; i += 4) {
    const tick = flatData[i]
    const durTicks = flatData[i + 1]
    const midi = flatData[i + 2]
    const primary = flatData[i + 3] === 1
    if (tick >= 0 && tick < totalTicks) {
      buckets[tick].push({
        durTicks,
        freq: midiToFreq(midi),
        primary,
      })
    }
  }
  return buckets
}

const LEAD_BUCKETS = buildTickBuckets(BGM_LEAD_DATA, BGM_TOTAL_TICKS)
const BASS_BUCKETS = buildTickBuckets(BGM_BASS_DATA, BGM_TOTAL_TICKS)
const TICK_SEC = 60 / (BGM_BPM * BGM_TICKS_PER_BEAT)

/**
 * Pure Web Audio API 8-bit chiptune synthesizer for CH 2028 Super Wan-an 1-1.
 * Plays the polyphonic MusicXML BGM (square lead + triangle bass) with
 * lookahead scheduling and crisp NES-style sound effects.
 */
class ChiptuneEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private bgmGain: GainNode | null = null
  private activeBgmOscs = new Set<OscillatorNode>()
  private bgmTimer: number | null = null
  private bgmTick = 0
  private nextTickTime = 0
  private volume = 0.65
  private muted = false
  private bgmPlaying = false
  private starMode = false
  private starStep = 0

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.muted ? 0 : this.volume
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  public unlock(): void {
    this.ensureContext()
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v))
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02)
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02)
    }
  }

  public isMuted(): boolean {
    return this.muted
  }

  public setStarMode(active: boolean): void {
    if (this.starMode === active) return
    this.starMode = active
    this.starStep = 0
    if (this.bgmPlaying) {
      this.stopBgm()
      this.startBgm()
    }
  }

  private scheduleBgmNote(
    ctx: AudioContext,
    bus: GainNode,
    startTime: number,
    duration: number,
    freq: number,
    type: OscillatorType,
    gainLevel: number,
  ): void {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, startTime)

    const attackEnd = startTime + 0.008
    const sustainEnd = Math.max(attackEnd + 0.01, startTime + duration - 0.024)
    const stopTime = startTime + duration

    env.gain.setValueAtTime(0.0001, startTime)
    env.gain.linearRampToValueAtTime(gainLevel, attackEnd)
    env.gain.linearRampToValueAtTime(gainLevel * 0.78, sustainEnd)
    env.gain.exponentialRampToValueAtTime(0.0001, stopTime)

    osc.connect(env)
    env.connect(bus)

    this.activeBgmOscs.add(osc)
    osc.onended = () => {
      this.activeBgmOscs.delete(osc)
    }

    osc.start(startTime)
    osc.stop(stopTime + 0.01)
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainLevel = 0.12,
    delay = 0,
    endFreq?: number,
  ): void {
    if (this.muted || this.volume <= 0.001) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration)
    }

    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(env)
    env.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + duration + 0.015)
  }

  private playNoise(duration: number, gainLevel = 0.14, delay = 0): void {
    if (this.muted || this.volume <= 0.001) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime + delay
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration))
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(900, now)

    const env = ctx.createGain()
    env.gain.setValueAtTime(gainLevel, now)
    env.gain.exponentialRampToValueAtTime(0.001, now + duration)

    noise.connect(filter)
    filter.connect(env)
    env.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + duration)
  }

  public startBgm(): void {
    if (this.bgmPlaying) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    this.bgmPlaying = true
    this.bgmTick = 0
    this.starStep = 0
    this.nextTickTime = ctx.currentTime + 0.04

    const bus = ctx.createGain()
    bus.gain.value = 1
    bus.connect(this.masterGain)
    this.bgmGain = bus

    // Hyper-energetic 16-step invincibility riff (C-major / B-step ostinato!)
    const starLeadMidi = [72, 72, 72, 62, 72, 0, 72, 62, 71, 71, 71, 60, 71, 0, 71, 60]
    const starBassMidi = [48, 0, 55, 0, 60, 0, 55, 0, 47, 0, 53, 0, 59, 0, 53, 0]
    const starStepSec = 0.105

    const lookaheadSec = 0.15
    const schedule = () => {
      if (!this.bgmPlaying || !this.ctx || !this.bgmGain) return
      const now = this.ctx.currentTime
      // Prevent runaway catch-up if tab was backgrounded
      if (this.nextTickTime < now - 0.3) {
        this.nextTickTime = now + 0.02
      }

      if (this.starMode) {
        while (this.nextTickTime < now + lookaheadSec) {
          const step = this.starStep % starLeadMidi.length
          if (!this.muted) {
            const lead = starLeadMidi[step]
            if (lead > 0) {
              this.scheduleBgmNote(
                this.ctx,
                this.bgmGain,
                this.nextTickTime,
                starStepSec * 0.85,
                midiToFreq(lead),
                'square',
                0.055,
              )
            }
            const bass = starBassMidi[step]
            if (bass > 0) {
              this.scheduleBgmNote(
                this.ctx,
                this.bgmGain,
                this.nextTickTime,
                starStepSec * 1.4,
                midiToFreq(bass),
                'triangle',
                0.085,
              )
            }
          }
          this.starStep = (this.starStep + 1) % starLeadMidi.length
          this.nextTickTime += starStepSec
        }
        return
      }

      while (this.nextTickTime < now + lookaheadSec) {
        const tick = this.bgmTick % BGM_TOTAL_TICKS
        if (!this.muted) {
          const leadNotes = LEAD_BUCKETS[tick]
          for (const n of leadNotes) {
            const dur = Math.max(0.06, n.durTicks * TICK_SEC * 0.92)
            this.scheduleBgmNote(
              this.ctx,
              this.bgmGain,
              this.nextTickTime,
              dur,
              n.freq,
              'square',
              n.primary ? 0.042 : 0.02,
            )
          }

          const bassNotes = BASS_BUCKETS[tick]
          for (const n of bassNotes) {
            const dur = Math.max(0.07, n.durTicks * TICK_SEC * 0.94)
            this.scheduleBgmNote(
              this.ctx,
              this.bgmGain,
              this.nextTickTime,
              dur,
              n.freq,
              'triangle',
              n.primary ? 0.072 : 0.036,
            )
          }
        }
        this.bgmTick = (this.bgmTick + 1) % BGM_TOTAL_TICKS
        this.nextTickTime += TICK_SEC
      }
    }

    schedule()
    this.bgmTimer = window.setInterval(schedule, 35)
  }

  public stopBgm(): void {
    this.bgmPlaying = false
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer)
      this.bgmTimer = null
    }

    for (const osc of this.activeBgmOscs) {
      try {
        osc.stop()
      } catch {
        // Ignore already-stopped oscillators
      }
    }
    this.activeBgmOscs.clear()

    if (this.bgmGain) {
      try {
        this.bgmGain.disconnect()
      } catch {
        // Ignore disconnect errors
      }
      this.bgmGain = null
    }
  }

  public playJump(isSuper: boolean): void {
    const start = isSuper ? 220 : 280
    const end = isSuper ? 560 : 680
    this.playTone(start, 0.16, 'square', 0.11, 0, end)
  }

  public playCoin(): void {
    this.playTone(987.77, 0.075, 'square', 0.11, 0)
    this.playTone(1318.51, 0.24, 'square', 0.11, 0.07)
  }

  public playBump(): void {
    this.playTone(145, 0.085, 'triangle', 0.16, 0, 75)
  }

  public playBrickBreak(): void {
    this.playNoise(0.14, 0.16, 0)
    this.playTone(210, 0.11, 'square', 0.09, 0, 80)
  }

  public playStomp(): void {
    this.playTone(340, 0.09, 'square', 0.12, 0, 120)
    this.playTone(520, 0.07, 'square', 0.09, 0.05, 680)
  }

  public playShellKick(): void {
    this.playTone(180, 0.09, 'square', 0.13, 0, 480)
  }

  public playPowerUpAppear(): void {
    const notes = [330, 392, 494, 587, 659, 784]
    notes.forEach((n, idx) => {
      this.playTone(n, 0.06, 'square', 0.09, idx * 0.045)
    })
  }

  public playPowerUpCollect(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51]
    notes.forEach((n, idx) => {
      this.playTone(n, 0.075, 'square', 0.11, idx * 0.055)
    })
  }

  public playShrink(): void {
    const notes = [520, 420, 340, 260, 190]
    notes.forEach((n, idx) => {
      this.playTone(n, 0.065, 'sawtooth', 0.09, idx * 0.05)
    })
  }

  public playDie(): void {
    this.stopBgm()
    this.playTone(493.88, 0.09, 'square', 0.12, 0.02)
    this.playTone(698.46, 0.1, 'square', 0.12, 0.12)
    this.playTone(698.46, 0.09, 'square', 0.12, 0.24)
    this.playTone(659.25, 0.11, 'square', 0.12, 0.35)
    this.playTone(587.33, 0.11, 'square', 0.12, 0.47)
    this.playTone(523.25, 0.24, 'square', 0.12, 0.59, 260)
  }

  public playFlagpole(): void {
    this.stopBgm()
    this.playTone(880, 0.55, 'square', 0.1, 0, 220)
  }

  public playVictoryFanfare(): void {
    this.stopBgm()
    const melody: Array<[number, number, number]> = [
      [392.0, 0.1, 0.0],
      [523.25, 0.1, 0.11],
      [659.25, 0.1, 0.22],
      [783.99, 0.1, 0.33],
      [1046.5, 0.14, 0.44],
      [783.99, 0.12, 0.6],
      [1046.5, 0.45, 0.74],
    ]
    for (const [freq, dur, delay] of melody) {
      this.playTone(freq, dur, 'square', 0.12, delay)
      this.playTone(freq * 0.5, dur, 'triangle', 0.09, delay)
    }
  }

  public playTalkBlip(isJensen: boolean): void {
    const base = isJensen ? 310 : 420
    const jitter = (Math.random() - 0.5) * 40
    this.playTone(base + jitter, 0.032, 'square', 0.055)
  }

  public playRibbonCut(): void {
    // Crisp scissor snip + celebratory 4-note major ribbon-cutting chime!
    this.playNoise(0.055, 0.14, 0)
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((n, idx) => {
      this.playTone(n, 0.11, 'square', 0.11, 0.04 + idx * 0.065)
      this.playTone(n * 0.5, 0.11, 'triangle', 0.07, 0.04 + idx * 0.065)
    })
  }

  public playFireball(): void {
    // Snappy classic NES fireball/blueberry shoot chirp
    this.playTone(680, 0.075, 'square', 0.09, 0, 240)
    this.playTone(960, 0.045, 'triangle', 0.07, 0.015, 420)
  }

  public playBlueberryPop(): void {
    this.playTone(220, 0.06, 'triangle', 0.1, 0, 110)
  }
}

export const chiptune = new ChiptuneEngine()
