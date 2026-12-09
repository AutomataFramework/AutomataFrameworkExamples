// The Music and sounds example's sounds and its star picture are made by its own script (plain tones and noise, a star
// drawn by numbers, no outside recording), so none is committed and none carries a licence. Each sound the game lists
// must come out of the script as a real WAV file of the length the harness counts on, under 200,000 bytes (step 6 spec,
// criterion 23), and the star as a PNG.
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'bun:test'

const example = join(import.meta.dirname, '..', '..', 'examples', 'core', 'music-and-sounds')
type Manifest = { assets: { id: string; kind: string; path: string }[] }

test('the script makes every sound the game lists, each a WAV file under 200,000 bytes', () => {
  execFileSync('node', ['make-assets.ts'], { cwd: example })
  const { assets } = JSON.parse(readFileSync(join(example, 'public', 'automata.json'), 'utf8')) as Manifest
  const sounds = assets.filter((asset) => asset.kind === 'sound')
  expect(sounds.map((sound) => sound.id).toSorted()).toEqual(['birds', 'cave-music', 'chime', 'drips', 'garden-music'])
  for (const sound of sounds) {
    const file = join(example, 'public', sound.path)
    expect(statSync(file).size).toBeLessThan(200_000)
    expect(readFileSync(file).subarray(0, 4).toString()).toBe('RIFF')
  }
  const pictures = assets.filter((asset) => asset.kind === 'image')
  expect(pictures.map((picture) => picture.id)).toEqual(['star'])
  expect(readFileSync(join(example, 'public', 'pictures', 'star.png')).subarray(1, 4).toString()).toBe('PNG')
})

test('the two rooms play tracks of different lengths, 16 s and 12 s, which the harness tells apart', () => {
  execFileSync('node', ['make-assets.ts'], { cwd: example })
  const seconds = (name: string) => readFileSync(join(example, 'public', 'sounds', name)).readUInt32LE(40) / 8000
  expect(seconds('garden-music.wav')).toBe(16)
  expect(seconds('cave-music.wav')).toBe(12)
})
