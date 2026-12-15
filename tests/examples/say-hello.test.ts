// The Say hello example (step 7, languages) brings no font of its own: Japanese, Chinese and Korean letters come from
// the shell's cut of Noto Sans for that language, so each letter of its own words must be in the shell's letters file
// (Framework step 7 spec, criterion 15).
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { lettersOf, missingLetters, wordsOf } from './letters.ts'

const example = join(import.meta.dirname, '..', '..', 'examples', 'core', 'say-hello')
const words = (language: string): Record<string, string> => wordsOf(example, language)

describe('the Say hello example', () => {
  test('a letter missing from the letters file is named, with its word', () => {
    expect(missingLetters({ greeting: 'あ い' }, new Set(['あ']))).toEqual(['い in greeting'])
  })

  test.each(['ja', 'zh', 'ko'])("every letter of its %s words is in the shell's letters file for it", (language) => {
    expect(missingLetters(words(language), lettersOf(language))).toEqual([])
  })

  test('it lists the six languages, has their words, and brings no font and no pack of its own', () => {
    const manifest = JSON.parse(readFileSync(join(example, 'public', 'automata.json'), 'utf8')) as {
      languages: string[]
      assets?: { kind: string }[]
    }
    expect(manifest.languages).toEqual(['en', 'es', 'pt', 'ja', 'zh', 'ko'])
    expect(readdirSync(join(example, 'messages')).toSorted()).toEqual(manifest.languages.map((code) => `${code}.json`).toSorted())
    expect((manifest.assets ?? []).filter((asset) => asset.kind === 'font')).toEqual([])
    const english = Object.keys(words('en')).toSorted()
    for (const code of manifest.languages) expect(Object.keys(words(code)).toSorted()).toEqual(english)
  })
})
