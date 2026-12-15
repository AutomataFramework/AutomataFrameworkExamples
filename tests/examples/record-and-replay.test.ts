// The Record and replay example (step 8): its files ask for what the spec's criterion 25 names. The win card leads
// with "Watch the replay" (shown only once a round is kept), the flow leaves `watch-replay` to the shell, Accessibility
// is four drop-downs with Game speed under Playing, and the words are in six languages, with Noto Sans letters for each.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { lettersOf, missingLetters, wordsOf } from './letters.ts'

const example = join(import.meta.dirname, '..', '..', 'examples', 'core', 'record-and-replay')
const file = <Shape>(path: string): Shape => JSON.parse(readFileSync(join(example, 'public', path), 'utf8')) as Shape

type Item = { type: string; id?: string; label?: string; does?: string; when?: string; main?: boolean; setting?: string; items?: Item[] }
type Screen = { items: Item[] }
type Flow = { screens: Record<string, { screen?: string; on: Record<string, string> }> }

describe('the Record and replay example', () => {
  test('its win card has "Watch the replay" first and main, shown only with a round kept, then Play again and Main menu', () => {
    const buttons = file<Screen>('screens/win.json').items.filter((item) => item.type === 'button')
    expect(buttons.map((button) => button.does)).toEqual(['watch-replay', 'new-game', 'main-menu'])
    expect(buttons[0]).toMatchObject({ label: 'watchReplay', main: true, when: 'has-replay' })
  })

  test('its flow leaves watch-replay to the shell, and play goes to the win card on a win', () => {
    const flow = file<Flow>('screens/flow.json')
    expect(Object.values(flow.screens).some((state) => 'watch-replay' in state.on)).toBe(false)
    expect(flow.screens['play']?.on['win']).toBe('win')
  })

  test('its Accessibility is four drop-downs, with Less motion and Game speed under Playing', () => {
    const sections = file<Screen>('screens/access.json').items
    expect(sections.map((item) => `${item.type} ${item.label}`)).toEqual([
      'section quickHelp',
      'section seeing',
      'section hearingAndSpeech',
      'section playing',
    ])
    expect(sections[3]?.items?.map((item) => item.setting)).toEqual(['motion', 'gameSpeed'])
  })

  test('the HUD shows the gates passed, and the game keeps the count in the store', () => {
    const hud = file<{ items: { shows: string; label: string }[] }>('screens/hud.json')
    expect(hud.items).toEqual([expect.objectContaining({ shows: 'game.gatesShown', label: 'gates' })])
  })

  test('it lists the six languages, each with the same words as English', () => {
    const manifest = file<{ languages: string[] }>('automata.json')
    expect(manifest.languages).toEqual(['en', 'es', 'pt', 'ja', 'zh', 'ko'])
    expect(readdirSync(join(example, 'messages')).toSorted()).toEqual(manifest.languages.map((code) => `${code}.json`).toSorted())
    const english = Object.keys(wordsOf(example, 'en')).toSorted()
    for (const code of manifest.languages) expect(Object.keys(wordsOf(example, code)).toSorted()).toEqual(english)
  })

  test.each(['ja', 'zh', 'ko'])("every letter of its %s words is in the shell's letters file for it", (language) => {
    expect(missingLetters(wordsOf(example, language), lettersOf(language))).toEqual([])
  })
})
