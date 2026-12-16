// The One more episode example (step 10): three episodes and two editions in one content file, a level file for each
// episode, and the page's own keeping of the visitor's edition and of a break asked for. Spec: Framework
// `docs/superpowers/specs/2026-12-16-step-10-episodes-and-editions-design.md`, criterion 9.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { type Episodes, createContext, editionOf, isOpen, loadGame, nextAfter } from '@automataframework/core'
import { shellKinds } from '@automataframework/shell/kinds'
import { askToBreak, breakIfAsked, editionKept, keepEdition, newestSlot } from '../../examples/core/one-more-episode/visitor.ts'
import { lettersOf, missingLetters, wordsOf } from './letters.ts'

const example = join(import.meta.dirname, '..', '..', 'examples', 'core', 'one-more-episode')
const text = (path: string): string => readFileSync(join(example, 'public', path), 'utf8')
const episodes = JSON.parse(text('content/episodes.json')) as Episodes

/** A plain stand-in for the browser's storage. */
function storage(start: Record<string, string> = {}) {
  const held = new Map(Object.entries(start))
  return {
    held,
    getItem: (key: string) => held.get(key) ?? null,
    setItem: (key: string, value: string) => void held.set(key, value),
    removeItem: (key: string) => void held.delete(key),
  }
}
const save = (savedAt: number) => JSON.stringify({ format: 1, id: 'one-more-episode-auto', savedAt, state: { game: { stars: 2 } } })
const key = (slot: string) => `automata:one-more-episode:save:${slot}`

describe('the One more episode example', () => {
  test('its files load as the shell loads them, every level file and the episodes file checked', async () => {
    const result = await loadGame(async (path) => text(path), createContext(), { kinds: shellKinds })
    expect(result).toMatchObject({ ok: true })
  })

  test('Morning is out, Night is locked and Winter is coming soon, in that order', () => {
    expect(episodes.episodes.map((one) => [one.id, one.status])).toEqual([
      ['morning', 'out'],
      ['night', 'locked'],
      ['winter', 'coming-soon'],
    ])
    expect(nextAfter(episodes, 'morning')?.id).toBe('night')
    expect(nextAfter(episodes, 'night')?.id).toBe('winter')
  })

  test('Standard opens Morning only; Deluxe opens Night too; Winter is open in neither', () => {
    const open = (edition: string) => {
      const found = editionOf(episodes, edition)
      if (!found.ok) throw new Error(`No edition ${edition}.`)
      return episodes.episodes.filter((one) => isOpen(found.value, one)).map((one) => one.id)
    }
    expect(open('standard')).toEqual(['morning'])
    expect(open('deluxe')).toEqual(['morning', 'night'])
  })

  test('each episode has its own level file, marked with its episode, and three stars finish each', () => {
    const manifest = JSON.parse(text('automata.json')) as { content: { id: string; path: string; episode?: string }[] }
    const levels = manifest.content.filter((entry) => entry.id.endsWith('-level'))
    expect(levels.map((entry) => [entry.id, entry.episode])).toEqual(episodes.episodes.map((one) => [`${one.id}-level`, one.id]))
    for (const entry of levels) expect((JSON.parse(text(entry.path)) as { stars: number }).stars).toBe(3)
    const skies = levels.map((entry) => (JSON.parse(text(entry.path)) as { sky: string }).sky)
    expect(new Set(skies).size).toBe(3)
  })

  test('the edition is Deluxe until the visitor picks, then the one they picked', () => {
    const kept = storage()
    expect(editionKept(kept)).toBe('deluxe')
    keepEdition(kept, 'standard')
    expect(editionKept(kept)).toBe('standard')
    kept.setItem('one-more-episode:edition', 'gold')
    expect(editionKept(kept)).toBe('deluxe')
  })

  test('the newest save is the one saved last; one whose text does not read comes last', () => {
    expect(newestSlot(storage())).toBeUndefined()
    expect(newestSlot(storage({ [key('auto')]: save(10), [key('2')]: save(30), [key('1')]: save(20) }))).toBe('2')
    expect(newestSlot(storage({ [key('auto')]: '{"sav', [key('3')]: save(5) }))).toBe('3')
  })

  test('with nothing saved, a break is not asked for and nothing is broken', () => {
    const kept = storage()
    expect(askToBreak(kept)).toBe(false)
    expect(breakIfAsked(kept)).toBe('not-asked')
    expect(kept.held.size).toBe(0)
  })

  test('a break asked for cuts the newest save in half at the next start, once, and leaves the earlier save whole', () => {
    const [newest, earlier] = [save(20), save(10)]
    const kept = storage({ [key('auto')]: newest, [`${key('auto')}:before`]: earlier })
    expect(breakIfAsked(kept)).toBe('not-asked')
    expect(askToBreak(kept)).toBe(true)
    expect(kept.getItem(key('auto'))).toBe(newest) // only at the next start
    expect(breakIfAsked(kept)).toBe('broken')
    expect(kept.getItem(key('auto'))).toBe(newest.slice(0, Math.floor(newest.length / 2)))
    expect(kept.getItem(`${key('auto')}:before`)).toBe(earlier)
    expect(breakIfAsked(kept)).toBe('not-asked') // used once
  })

  test('a save with no earlier one that reads is kept whole, so the game always has one to offer (review I2)', () => {
    for (const before of [undefined, '{"sav']) {
      const only = save(20)
      const kept = storage({ [key('auto')]: only, ...(before === undefined ? {} : { [`${key('auto')}:before`]: before }) })
      expect(askToBreak(kept)).toBe(true)
      expect(breakIfAsked(kept)).toBe('kept-no-earlier')
      expect(kept.getItem(key('auto'))).toBe(only)
      expect(breakIfAsked(kept)).toBe('not-asked') // the ask is used even so
    }
  })

  test('it lists the six languages, each with the same words as English', () => {
    const manifest = JSON.parse(text('automata.json')) as { languages: string[] }
    expect(manifest.languages).toEqual(['en', 'es', 'pt', 'ja', 'zh', 'ko'])
    expect(readdirSync(join(example, 'messages')).toSorted()).toEqual(manifest.languages.map((code) => `${code}.json`).toSorted())
    const english = Object.keys(wordsOf(example, 'en')).toSorted()
    for (const code of manifest.languages) expect(Object.keys(wordsOf(example, code)).toSorted()).toEqual(english)
  })

  test('every episode and edition name in the episodes file is one of its words', () => {
    const words = wordsOf(example, 'en')
    for (const name of [...episodes.episodes, ...episodes.editions].map((one) => one.name)) expect(words[name]).toBeString()
  })

  test.each(['ja', 'zh', 'ko'])("every letter of its %s words is in the shell's letters file for it", (language) => {
    expect(missingLetters(wordsOf(example, language), lettersOf(language))).toEqual([])
  })
})
