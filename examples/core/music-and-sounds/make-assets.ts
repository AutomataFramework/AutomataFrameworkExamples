// Makes this example's music, sounds and its one picture: plain tones and noise, and a star drawn by numbers, all worked
// out here, no outside recording or drawing, so there is no licence to carry and nothing to commit. The harness runs it
// before it checks or builds the example; run it yourself with `node make-assets.ts` before `vite`. It writes into
// `public/sounds/` and `public/pictures/`.
// 8-bit, mono, 8000 samples a second keeps every sound small: the longest, the Garden's 16 s tune, is 128,044 bytes.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'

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

/** A PNG file of `width` by `height` pixels, each four bytes: red, green, blue and how solid. */
function png(width: number, height: number, pixels: Buffer): Buffer {
  const chunk = (kind: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(kind), data])
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const check = Buffer.alloc(4)
    check.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, check])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 6, 0, 0, 0], 8)
  const rows = Array.from({ length: height }, (_, row) => [Buffer.from([0]), pixels.subarray(row * width * 4, (row + 1) * width * 4)]).flat()
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  return Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))])
}

/** A yellow five-pointed star, `side` pixels square, its edges smoothed by looking at 16 points in each pixel. */
function star(side: number): Buffer {
  const corners = Array.from({ length: 10 }, (_, index) => {
    const reach = (index % 2 === 0 ? 0.5 : 0.2) * side
    const angle = -Math.PI / 2 + (index * Math.PI) / 5
    return [side / 2 + reach * Math.cos(angle), side / 2 + 0.04 * side + reach * Math.sin(angle)] as const
  })
  /** Whether a point is inside the star: a line from it crosses the star's edge an odd number of times. */
  const inside = (x: number, y: number) =>
    corners.reduce((odd, [x1, y1], index) => {
      const [x2, y2] = corners[(index + 1) % corners.length] ?? corners[0] ?? [0, 0]
      return (y1 > y) !== (y2 > y) && x < x1 + ((y - y1) * (x2 - x1)) / (y2 - y1) ? !odd : odd
    }, false)
  const pixels = Buffer.alloc(side * side * 4)
  for (let y = 0; y < side; y += 1)
    for (let x = 0; x < side; x += 1) {
      let covered = 0
      for (let look = 0; look < 16; look += 1) if (inside(x + ((look % 4) + 0.5) / 4, y + (Math.floor(look / 4) + 0.5) / 4)) covered += 1
      pixels.set([255, 210, 63, Math.round((covered / 16) * 255)], (y * side + x) * 4)
    }
  return png(side, side, pixels)
}

const pictures = join(import.meta.dirname, 'public', 'pictures')
mkdirSync(pictures, { recursive: true })
writeFileSync(join(pictures, 'star.png'), star(24))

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
