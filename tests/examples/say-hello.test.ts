// The Say hello example (step 7, languages) brings no font of its own: Japanese, Chinese and Korean letters come from
// the shell's cut of Noto Sans for that language, which holds each language's everyday letters and no more. A letter
// of the example's own words that is not in its language's cut would show in the device's letters, or as a blank box,
// so each one must be in the shell's letters file (Framework step 7 spec, criterion 15).
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'

const example = join(import.meta.dirname, '..', '..', 'examples', 'core', 'say-hello')
const words = (language: string): Record<string, string> =>
  JSON.parse(readFileSync(join(example, 'messages', `${language}.json`), 'utf8')) as Record<string, string>
const shellFonts = join(createRequire(import.meta.url).resolve('@automataframework/shell/fonts/fonts.json'), '..')
const lettersOf = (language: string): Set<string> =>
  new Set(readFileSync(join(shellFonts, `letters-${language}.txt`), 'utf8').replaceAll('\n', ''))

/** Every letter of `language`'s own words that its letters file lacks, with the word it is in. */
export function missingLetters(own: Record<string, string>, letters: Set<string>): string[] {
  return Object.entries(own).flatMap(([name, text]) =>
    name === '$schema' ? [] : [...text].filter((letter) => letter.trim() && !letters.has(letter)).map((letter) => `${letter} in ${name}`),
  )
}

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
