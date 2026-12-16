// The Change it live example (step 9): its level is a kind of its own, written down as a plain JSON Schema file, and
// every file its pane offers goes through the same door the pane uses (`replaceContent`, behind the shell's
// `changeContent`): the three ready-made levels are taken, the one with a mistake is named on line 7 in plain words and
// changes nothing. Spec: Framework `docs/superpowers/specs/2026-12-09-step-9-content-files-design.md`, criterion 16.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { type Context, content, createContext, loadGame, provide, replaceContent } from '@automataframework/core'
import { shellKinds } from '@automataframework/shell/kinds'
import { readyMade, withMistake } from '../../examples/core/change-it-live/files.ts'
import { lettersOf, missingLetters, wordsOf } from './letters.ts'

const example = join(import.meta.dirname, '..', '..', 'examples', 'core', 'change-it-live')
const text = (path: string): string => readFileSync(join(example, 'public', path), 'utf8')
type Level = { sky: string; square: { speed: number; size: number; colour: string }; stars: { count: number } }

/** The example's files loaded into a context of their own, as the shell loads them. */
async function loaded(): Promise<Context> {
  const own = createContext()
  const result = await loadGame(async (path) => text(path), own, { kinds: shellKinds })
  if (!result.ok) throw new Error(JSON.stringify(result.problems))
  return own
}
const levelIn = (own: Context): Level => provide(own, () => content<Level>('level'))

describe('the Change it live example', () => {
  test('its level kind is listed and lives in content/kinds/', () => {
    const manifest = JSON.parse(text('automata.json')) as { kinds: { kind: string; path: string }[] }
    expect(manifest.kinds).toEqual([{ kind: 'level', path: 'content/kinds/level.json' }])
  })

  test('the drop-down offers Calm night (the game own level), Busy day, Giant square and One with a mistake', () => {
    expect(readyMade.map((file) => [file.name, file.path])).toEqual([
      ['calmNight', 'content/level.json'],
      ['busyDay', 'ready-made/busy-day.json'],
      ['giantSquare', 'ready-made/giant-square.json'],
    ])
  })

  test('each ready-made level is taken as it is, through the same door as the pane', async () => {
    const own = await loaded()
    for (const file of readyMade) {
      const written = JSON.parse(text(file.path)) as Level
      expect(replaceContent('level', text(file.path), own)).toMatchObject({ ok: true })
      expect(levelIn(own)).toEqual(written)
    }
    expect(levelIn(own).stars.count).toBe(5) // Giant square, the last one taken
  })

  test('Busy day has nine stars and a faster square than Calm night', () => {
    const [calm, busy] = ['content/level.json', 'ready-made/busy-day.json'].map((path) => JSON.parse(text(path)) as Level)
    expect(busy?.stars.count).toBe(9)
    expect(busy?.square.speed).toBeGreaterThan(calm?.square.speed ?? Infinity)
  })

  test('"One with a mistake" is named on line 7 in plain words, and the game keeps the last good file', async () => {
    const own = await loaded()
    const before = levelIn(own)
    const broken = withMistake(text('content/level.json'))
    expect(broken.split('\n')[6]?.trim()).toBe('"speed": "fast",')
    const result = replaceContent('level', broken, own)
    if (result.ok) throw new Error('The file with "speed": "fast" was taken.')
    expect(result.problems).toEqual([
      expect.objectContaining({ line: 7, message: '"speed" should be a number, not "fast".', fix: 'Write it like 4, with no quotes.' }),
    ])
    expect(levelIn(own)).toEqual(before)
  })

  test('typing 9 for the speed is taken', async () => {
    const own = await loaded()
    const typed = text('content/level.json').replace('"speed": 4', '"speed": 9')
    expect(replaceContent('level', typed, own)).toMatchObject({ ok: true })
    expect(levelIn(own).square.speed).toBe(9)
  })

  test('it lists the six languages, each with the same words as English', () => {
    const manifest = JSON.parse(text('automata.json')) as { languages: string[] }
    expect(manifest.languages).toEqual(['en', 'es', 'pt', 'ja', 'zh', 'ko'])
    expect(readdirSync(join(example, 'messages')).toSorted()).toEqual(manifest.languages.map((code) => `${code}.json`).toSorted())
    const english = Object.keys(wordsOf(example, 'en')).toSorted()
    for (const code of manifest.languages) expect(Object.keys(wordsOf(example, code)).toSorted()).toEqual(english)
  })

  test.each(['ja', 'zh', 'ko'])("every letter of its %s words is in the shell's letters file for it", (language) => {
    expect(missingLetters(wordsOf(example, language), lettersOf(language))).toEqual([])
  })
})
