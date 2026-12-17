// A bell's two fading tones, as a mono 8-bit WAV. The harness makes this before checking or building.
import { mkdirSync, writeFileSync } from 'node:fs'

const rate = 16000
const sound = Buffer.alloc(44 + rate)
sound.write('RIFF', 0)
sound.writeUInt32LE(sound.length - 8, 4)
sound.write('WAVEfmt ', 8)
sound.writeUInt32LE(16, 16)
sound.writeUInt16LE(1, 20)
sound.writeUInt16LE(1, 22)
sound.writeUInt32LE(rate, 24)
sound.writeUInt32LE(rate, 28)
sound.writeUInt16LE(1, 32)
sound.writeUInt16LE(8, 34)
sound.write('data', 36)
sound.writeUInt32LE(rate, 40)
for (let sample = 0; sample < rate; sample++) {
  const time = sample / rate
  const tone = (pitch: number) => Math.sin(2 * Math.PI * pitch * time)
  sound[44 + sample] = 128 + (72 * tone(880) + 32 * tone(1320)) * Math.min(1, time * 100) * (1 - time) ** 3
}
mkdirSync('public/sounds', { recursive: true })
writeFileSync('public/sounds/chime.wav', sound)
