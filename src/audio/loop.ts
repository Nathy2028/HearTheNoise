/**
 * A tiny loop synthesised live with Web Audio: a filtered saw bass and a noise
 * hi-hat at 112 BPM. Nothing is downloaded. Volume is kept low on purpose.
 */
const BPM = 112
const STEP = 60 / BPM / 4 // 16th notes
const LOOKAHEAD = 0.12 // s scheduled ahead
const TICK = 25 // ms between scheduler runs
const VOLUME = 0.16

// MIDI notes per 16th step (null = rest). E minor-ish riff.
const BASS: (number | null)[] = [40, null, 40, null, null, 43, null, 40, null, 40, null, 45, null, 43, 38, null]

const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12)

export class SynthLoop {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noise: AudioBuffer | null = null
  private timer: number | undefined
  private nextTime = 0
  private step = 0
  analyser: AnalyserNode | null = null
  private bins: Uint8Array<ArrayBuffer> | null = null

  private ensure() {
    if (this.ctx) return this.ctx
    const ctx = new AudioContext()
    const master = ctx.createGain()
    master.gain.value = 0
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.78
    master.connect(analyser)
    analyser.connect(ctx.destination)

    // One second of white noise, reused for every hi-hat.
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    this.ctx = ctx
    this.master = master
    this.analyser = analyser
    this.noise = noise
    this.bins = new Uint8Array(analyser.frequencyBinCount)
    return ctx
  }

  async start() {
    const ctx = this.ensure()
    await ctx.resume()
    const g = this.master!.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setTargetAtTime(VOLUME, ctx.currentTime, 0.02) // fade in: no click
    this.nextTime = ctx.currentTime + 0.05
    this.step = 0
    window.clearInterval(this.timer)
    this.timer = window.setInterval(() => this.schedule(), TICK)
    this.schedule()
  }

  stop() {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    window.clearInterval(this.timer)
    this.master.gain.cancelScheduledValues(ctx.currentTime)
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.03) // fade out: no click
  }

  dispose() {
    this.stop()
    this.ctx?.close()
    this.ctx = null
  }

  /** Current spectrum, 0–255 per bin (null before the first play). */
  frequencies() {
    if (!this.analyser || !this.bins) return null
    this.analyser.getByteFrequencyData(this.bins)
    return this.bins
  }

  private schedule() {
    const ctx = this.ctx
    if (!ctx) return
    while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
      const note = BASS[this.step]
      if (note !== null) this.bass(mtof(note), this.nextTime)
      // 16th-note hats, accented on the off-beat 8ths.
      this.hat(this.nextTime, this.step % 4 === 2 ? 0.55 : this.step % 2 === 0 ? 0.3 : 0.14)
      this.nextTime += STEP
      this.step = (this.step + 1) % BASS.length
    }
  }

  private bass(freq: number, t: number) {
    const ctx = this.ctx!
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = freq
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.Q.value = 8
    // A brighter filter sweep gives the bass some upper harmonics (and the EQ some mids).
    filter.frequency.setValueAtTime(3200, t)
    filter.frequency.exponentialRampToValueAtTime(200, t + 0.2)
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0.0001, t)
    amp.gain.exponentialRampToValueAtTime(0.9, t + 0.006)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.26)
    osc.connect(filter).connect(amp).connect(this.master!)
    osc.start(t)
    osc.stop(t + 0.3)
  }

  private hat(t: number, level: number) {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 7000
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(level, t)
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
    src.connect(hp).connect(amp).connect(this.master!)
    src.start(t)
    src.stop(t + 0.06)
  }
}
