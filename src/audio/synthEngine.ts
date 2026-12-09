/**
 * Lightweight Web Audio synthesizer for:
 * 1) TV Lounge SFX: CRT power-on chime, channel switch static burst, tactile remote click
 * 2) 3D Stage Beat Engine: upbeat 124 BPM stadium anthem synth & percussion loop
 */

class SynthEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private beatTimer: number | null = null
  private stepIndex = 0
  private volume = 0.65
  private muted = false
  private isPlayingBeat = false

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

  public setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value))
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03)
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03)
    }
  }

  public playClick(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(760, now)
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.035)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.045)
  }

  public playTvPowerOn(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    // Warm broadcast power-on triad (C5 - E5 - G5)
    const freqs = [523.25, 659.25, 783.99]
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      const start = now + idx * 0.06
      osc.frequency.setValueAtTime(freq, start)
      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.14, start + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42)
      osc.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(start)
      osc.stop(start + 0.45)
    })
  }

  public playCrtSnap(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    // Crisp high-voltage CRT tube relay pop + brief high-pitched whine
    const pop = ctx.createOscillator()
    const popGain = ctx.createGain()
    pop.type = 'square'
    pop.frequency.setValueAtTime(140, now)
    pop.frequency.exponentialRampToValueAtTime(48, now + 0.05)
    popGain.gain.setValueAtTime(0.24, now)
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
    pop.connect(popGain)
    popGain.connect(this.masterGain)
    pop.start(now)
    pop.stop(now + 0.07)

    const whine = ctx.createOscillator()
    const whineGain = ctx.createGain()
    whine.type = 'sine'
    whine.frequency.setValueAtTime(3400, now + 0.02)
    whine.frequency.exponentialRampToValueAtTime(5200, now + 0.28)
    whineGain.gain.setValueAtTime(0.001, now + 0.02)
    whineGain.gain.linearRampToValueAtTime(0.045, now + 0.08)
    whineGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34)
    whine.connect(whineGain)
    whineGain.connect(this.masterGain)
    whine.start(now + 0.02)
    whine.stop(now + 0.36)
  }

  public playBroadcastPip(stepIndex: number): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    // Rising retro news-broadcast chime tones across the eras
    const notes = [440, 523.25, 659.25, 880]
    const freq = notes[stepIndex % notes.length]
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, now)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.14, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.35)
  }

  public playChannelStatic(durationSec = 0.44): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const bufferSize = Math.floor(ctx.sampleRate * durationSec)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const channelData = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      // Slightly gritty analog white noise with occasional impulse crackle
      const crackle = Math.random() > 0.992 ? 1.8 : 1
      channelData[i] = Math.max(-1, Math.min(1, (Math.random() * 2 - 1) * 0.42 * crackle))
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    const bandpass = ctx.createBiquadFilter()
    bandpass.type = 'bandpass'
    bandpass.frequency.value = 2100
    bandpass.Q.value = 0.55

    const now = ctx.currentTime
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.3, now)
    gain.gain.setValueAtTime(0.28, now + durationSec * 0.58)
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec)

    noise.connect(bandpass)
    bandpass.connect(gain)
    gain.connect(this.masterGain)
    noise.start(now)
    noise.stop(now + durationSec)

    // Subtle 60Hz analog TV mains hum underneath the snow
    const hum = ctx.createOscillator()
    const humGain = ctx.createGain()
    hum.type = 'sawtooth'
    hum.frequency.value = 60
    humGain.gain.setValueAtTime(0.035, now)
    humGain.gain.exponentialRampToValueAtTime(0.001, now + durationSec * 0.9)
    hum.connect(humGain)
    humGain.connect(this.masterGain)
    hum.start(now)
    hum.stop(now + durationSec)
  }

  public playConfettiPop(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(190, now)
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.08)
    gain.gain.setValueAtTime(0.28, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.17)
    this.playChannelStatic(0.11)
  }

  public playBallPop(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(340, now)
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.09)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.12)
  }

  public playSpinTick(intensity = 0.5): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    const baseFreq = 260 + intensity * 460 + Math.random() * 140
    osc.frequency.setValueAtTime(baseFreq, now)
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.04)
    gain.gain.setValueAtTime(0.1, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.05)
  }

  public playJackpotFanfare(): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.muted) return
    const now = ctx.currentTime
    // Celebratory C-major arpeggio + shimmering high triad
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51]
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = idx >= 3 ? 'triangle' : 'sawtooth'
      const start = now + idx * 0.075
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 2600

      osc.frequency.setValueAtTime(freq, start)
      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.16, start + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65)
      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(start)
      osc.stop(start + 0.68)
    })
  }

  public startStageBeat(bpm = 124, onBeat?: (step: number) => void): void {
    if (this.isPlayingBeat) return
    const ctx = this.ensureContext()
    if (!ctx) return
    this.isPlayingBeat = true
    const eighthMs = (60 / bpm / 2) * 1000
    // Upbeat stadium pentatonic bassline (C major / A minor festive progression)
    const bassNotes = [130.81, 130.81, 164.81, 196.0, 174.61, 174.61, 196.0, 220.0]
    const chordLead = [523.25, 0, 659.25, 587.33, 523.25, 0, 783.99, 659.25]

    const tick = () => {
      if (!this.isPlayingBeat || !this.ctx || !this.masterGain) return
      const now = this.ctx.currentTime
      const step = this.stepIndex % 8

      if (!this.muted) {
        // Kick on even beats
        if (step % 2 === 0) {
          const kick = this.ctx.createOscillator()
          const kickGain = this.ctx.createGain()
          kick.type = 'sine'
          kick.frequency.setValueAtTime(135, now)
          kick.frequency.exponentialRampToValueAtTime(42, now + 0.12)
          kickGain.gain.setValueAtTime(0.32, now)
          kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
          kick.connect(kickGain)
          kickGain.connect(this.masterGain)
          kick.start(now)
          kick.stop(now + 0.17)
        }

        // Clap / Hi-hat on off-beats
        if (step % 2 === 1) {
          const hatBuf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.04), this.ctx.sampleRate)
          const data = hatBuf.getChannelData(0)
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
          const hat = this.ctx.createBufferSource()
          hat.buffer = hatBuf
          const hp = this.ctx.createBiquadFilter()
          hp.type = 'highpass'
          hp.frequency.value = 6000
          const hatGain = this.ctx.createGain()
          hatGain.gain.setValueAtTime(0.09, now)
          hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04)
          hat.connect(hp)
          hp.connect(hatGain)
          hatGain.connect(this.masterGain)
          hat.start(now)
          hat.stop(now + 0.045)
        }

        // Warm synth bass pulse
        const bassFreq = bassNotes[step]
        const bass = this.ctx.createOscillator()
        const bassFilter = this.ctx.createBiquadFilter()
        const bassGain = this.ctx.createGain()
        bass.type = 'sawtooth'
        bass.frequency.setValueAtTime(bassFreq, now)
        bassFilter.type = 'lowpass'
        bassFilter.frequency.value = 460
        bassGain.gain.setValueAtTime(0.11, now)
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
        bass.connect(bassFilter)
        bassFilter.connect(bassGain)
        bassGain.connect(this.masterGain)
        bass.start(now)
        bass.stop(now + 0.19)

        // Festive brassy stab lead
        const leadFreq = chordLead[step]
        if (leadFreq > 0) {
          const lead = this.ctx.createOscillator()
          const leadGain = this.ctx.createGain()
          lead.type = 'triangle'
          lead.frequency.setValueAtTime(leadFreq, now)
          leadGain.gain.setValueAtTime(0.065, now)
          leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
          lead.connect(leadGain)
          leadGain.connect(this.masterGain)
          lead.start(now)
          lead.stop(now + 0.21)
        }
      }

      onBeat?.(step)
      this.stepIndex += 1
    }

    tick()
    this.beatTimer = window.setInterval(tick, eighthMs)
  }

  public stopStageBeat(): void {
    this.isPlayingBeat = false
    if (this.beatTimer !== null) {
      window.clearInterval(this.beatTimer)
      this.beatTimer = null
    }
  }
}

export const synthEngine = new SynthEngine()
