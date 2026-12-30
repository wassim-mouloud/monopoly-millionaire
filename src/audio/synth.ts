import type { Cue } from './cues.ts'

/*
 * Every sound is synthesized. Each recipe schedules its notes on the given
 * context from `at` seconds, so it works live or in an OfflineAudioContext.
 */
type Recipe = (ctx: BaseAudioContext, out: AudioNode, at: number) => void

/** An envelope that jumps to `peak`, then fades to silence. */
function envelope(ctx: BaseAudioContext, out: AudioNode, at: number, peak: number, attack: number, decay: number) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  gain.connect(out)
  return gain
}

function tone(
  ctx: BaseAudioContext,
  out: AudioNode,
  at: number,
  { type = 'sine', frequency, peak, attack = 0.004, decay }: {
    type?: OscillatorType
    frequency: number
    peak: number
    attack?: number
    decay: number
  },
) {
  const oscillator = ctx.createOscillator()
  oscillator.type = type
  oscillator.frequency.value = frequency
  oscillator.connect(envelope(ctx, out, at, peak, attack, decay))
  oscillator.start(at)
  oscillator.stop(at + attack + decay + 0.02)
}

/** Filtered noise: a knock when short, a swish when it sweeps. */
function noise(
  ctx: BaseAudioContext,
  out: AudioNode,
  at: number,
  { from, to = from, q, peak, attack = 0.002, decay }: {
    from: number
    to?: number
    q: number
    peak: number
    attack?: number
    decay: number
  },
) {
  const length = attack + decay + 0.02
  const buffer = ctx.createBuffer(1, Math.ceil(length * ctx.sampleRate), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + attack + decay)
  source.connect(filter).connect(envelope(ctx, out, at, peak, attack, decay))
  source.start(at)
}

const RECIPES: Record<Cue, Recipe> = {
  // Knocks that slow down like a tumbling die, then two thuds as they settle.
  DICE: (ctx, out, at) => {
    let time = 0
    for (let gap = 0.045; time < 0.62; gap *= 1.16) {
      const pitch = 1_700 + Math.random() * 1_500
      noise(ctx, out, at + time, { from: pitch, q: 5, peak: 0.55 + Math.random() * 0.35, decay: 0.035 })
      time += gap
    }
    for (const thud of [0.74, 0.86]) {
      noise(ctx, out, at + thud, { from: 900, q: 3, peak: 0.9, decay: 0.07 })
      tone(ctx, out, at + thud, { frequency: 190, peak: 0.3, decay: 0.08 })
    }
  },

  // A drawer clack, then a two-strike bell.
  CASH: (ctx, out, at) => {
    noise(ctx, out, at, { from: 2_400, q: 1.5, peak: 0.35, decay: 0.03 })
    for (const [delay, base] of [[0.05, 1_568], [0.14, 2_093]] as const) {
      tone(ctx, out, at + delay, { frequency: base, peak: 0.28, decay: 0.55 })
      tone(ctx, out, at + delay, { frequency: base * 2.01, peak: 0.12, decay: 0.32 })
      tone(ctx, out, at + delay, { frequency: base * 3.02, peak: 0.05, decay: 0.18 })
    }
  },

  // Air past the card, then a snap on the table.
  FLIP: (ctx, out, at) => {
    noise(ctx, out, at, { from: 700, to: 3_800, q: 0.9, peak: 0.8, attack: 0.09, decay: 0.1 })
    noise(ctx, out, at + 0.24, { from: 2_600, q: 2, peak: 1, decay: 0.035 })
  },

  // Three pickup notes and a held major chord.
  FANFARE: (ctx, out, at) => {
    const brass = ctx.createBiquadFilter()
    brass.type = 'lowpass'
    brass.frequency.value = 2_600
    brass.connect(out)
    const note = (delay: number, frequency: number, decay: number, peak: number) => {
      tone(ctx, brass, at + delay, { type: 'sawtooth', frequency, peak, attack: 0.025, decay })
      tone(ctx, brass, at + delay, { type: 'triangle', frequency: frequency * 1.004, peak, attack: 0.025, decay })
    }
    note(0, 392, 0.22, 0.2)
    note(0.16, 392, 0.22, 0.2)
    note(0.32, 523.25, 0.3, 0.22)
    for (const frequency of [523.25, 659.25, 783.99, 1_046.5]) note(0.56, frequency, 1.7, 0.14)
    for (let n = 0; n < 6; n++) {
      tone(ctx, out, at + 0.7 + n * 0.11, { frequency: 2_093 * 2 ** (n / 6), peak: 0.05, decay: 0.4 })
    }
  },

  // A muted horn losing heart: a few falling notes, the last one sagging.
  FLOP: (ctx, out, at) => {
    const mute = ctx.createBiquadFilter()
    mute.type = 'lowpass'
    mute.frequency.value = 1_100
    mute.connect(out)
    for (const [delay, from, to, decay] of [[0, 294, 285, 0.3], [0.34, 262, 252, 0.3], [0.68, 220, 146, 1]] as const) {
      const horn = ctx.createOscillator()
      horn.type = 'sawtooth'
      horn.frequency.setValueAtTime(from, at + delay)
      horn.frequency.exponentialRampToValueAtTime(to, at + delay + decay)
      horn.connect(envelope(ctx, mute, at + delay, 0.4, 0.03, decay))
      horn.start(at + delay)
      horn.stop(at + delay + decay + 0.06)
    }
  },
}

/** Kept low: these sit under the game rather than on top of it. */
const VOLUME = 0.3

export function schedule(ctx: BaseAudioContext, cue: Cue, at: number): void {
  const master = ctx.createGain()
  master.gain.value = VOLUME
  master.connect(ctx.destination)
  RECIPES[cue](ctx, master, at)
}

let live: AudioContext | null = null

/** Browsers only allow audio after a click, so the context waits for the first sound. */
export function play(cue: Cue): void {
  if (typeof AudioContext === 'undefined') return
  live ??= new AudioContext()
  if (live.state === 'suspended') void live.resume()
  schedule(live, cue, live.currentTime + 0.01)
}
