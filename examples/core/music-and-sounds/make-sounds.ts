// Makes this example's music and sounds: plain tones and noise worked out here, no outside recording, so there is no
// licence to carry and nothing to commit. The harness runs it before it checks or builds the example; run it yourself
// with `node make-sounds.ts` before `vite`. It writes into `public/sounds/`.
// 8-bit, mono, 8000 samples a second keeps every file small: the longest, the Garden's 16 s tune, is 128,044 bytes.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const rate = 8000

/** A WAV file of `samples`, each from -1 to 1. */
function wav(samples: number[]): Buffer {
  const bytes = Buffer.alloc(44 + samples.length)
  bytes.write('RIFF', 0)
  bytes.writeUInt32LE(36 + samples.length, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16)
  bytes.writeUInt16LE(1, 20)
  bytes.writeUInt16LE(1, 22)
  bytes.writeUInt32LE(rate, 24)
  bytes.writeUInt32LE(rate, 28)
  bytes.writeUInt16LE(1, 32)
  bytes.writeUInt16LE(8, 34)
  bytes.write('data', 36)
  bytes.writeUInt32LE(samples.length, 40)
  for (const [index, sample] of samples.entries())
    bytes.writeUInt8(Math.round(128 + 100 * Math.max(-1, Math.min(1, sample))), 44 + index)
  return bytes
}

/** `seconds` of silence, to lay sounds on. */
const silence = (seconds: number): number[] => Array.from({ length: Math.round(rate * seconds) }, () => 0)

/**
 * Adds one note at `start` seconds: a tone of `pitch` hertz (sliding to `slideTo` when given) that rises quickly and
 * dies away over `length` seconds, so notes join without clicks.
 */
function note(into: number[], start: number, length: number, pitch: number, loudness: number, slideTo = pitch): void {
  let phase = 0
  const count = Math.round(rate * length)
  for (let index = 0; index < count; index += 1) {
    const at = Math.round(rate * start) + index
    if (at >= into.length) return
    const share = index / count
    phase += (2 * Math.PI * (pitch + (slideTo - pitch) * share)) / rate
    const rise = Math.min(1, index / (rate * 0.02))
    into[at] = (into[at] ?? 0) + loudness * rise * (1 - share) ** 2 * Math.sin(phase)
  }
}

/** A tune from a list of pitches, one every `step` seconds, played over `seconds`, with a quieter note under each. */
function tune(seconds: number, step: number, pitches: number[], under: number): number[] {
  const samples = silence(seconds)
  for (let beat = 0; beat * step < seconds; beat += 1) {
    const pitch = pitches[beat % pitches.length] ?? 0
    note(samples, beat * step, step * 1.6, pitch, 0.35)
    note(samples, beat * step, step * 1.6, pitch * under, 0.15)
  }
  return samples
}

/** Soft noise from a fixed seed, so the file is the same every time it is made. */
function hush(seconds: number, loudness: number): number[] {
  let seed = 0x5eed
  let smooth = 0
  return silence(seconds).map(() => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
    smooth += ((seed / 2_147_483_648) * 2 - 1 - smooth) * 0.05
    return loudness * smooth
  })
}

/** The Garden's birds: a breeze, with short rising chirps at fixed times. */
function birds(): number[] {
  const samples = hush(6, 0.15)
  for (const [start, pitch] of [[0.4, 2200], [0.55, 2400], [1.9, 2600], [3.1, 2100], [3.25, 2300], [4.6, 2500]] as const)
    note(samples, start, 0.12, pitch, 0.3, pitch * 1.3)
  return samples
}

/** The Cave's drips: a low hum, with falling drops at fixed times. */
function drips(): number[] {
  const samples = hush(5, 0.1)
  for (const [start, pitch] of [[0.3, 1400], [1.7, 1200], [2.4, 1500], [3.9, 1300]] as const)
    note(samples, start, 0.18, pitch, 0.45, pitch * 0.6)
  return samples
}

/** A star's chime: two bright notes together, dying away. */
function chime(): number[] {
  const samples = silence(0.5)
  note(samples, 0, 0.5, 1320, 0.45)
  note(samples, 0, 0.5, 1980, 0.25)
  return samples
}

const folder = join(import.meta.dirname, 'public', 'sounds')
mkdirSync(folder, { recursive: true })
const sounds: Record<string, number[]> = {
  // A bright tune in a major key, two notes a second, over 16 s.
  'garden-music': tune(16, 0.5, [523, 659, 784, 659, 587, 698, 880, 784], 0.5),
  // A slow, low tune in a minor key, one note a second, over 12 s: a different length, so the two are told apart.
  'cave-music': tune(12, 1, [220, 196, 175, 165], 1.5),
  birds: birds(),
  drips: drips(),
  chime: chime(),
}
for (const [name, samples] of Object.entries(sounds)) writeFileSync(join(folder, `${name}.wav`), wav(samples))
