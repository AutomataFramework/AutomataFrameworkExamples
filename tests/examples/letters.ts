// Japanese, Chinese and Korean letters come from the shell's cut of Noto Sans for that language, which holds each
// language's everyday letters and no more. A letter of an example's own words that is not in its language's cut would
// show in the device's letters, or as a blank box (Framework step 7 spec, criterion 15). Shared by every example
// that brings those languages.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const shellFonts = join(createRequire(import.meta.url).resolve('@automataframework/shell/fonts/fonts.json'), '..')

/** The letters the shell's cut for `language` holds. */
export const lettersOf = (language: string): Set<string> =>
  new Set(readFileSync(join(shellFonts, `letters-${language}.txt`), 'utf8').replaceAll('\n', ''))

/** An example's own words in `language`, from its `messages/` folder. */
export const wordsOf = (example: string, language: string): Record<string, string> =>
  JSON.parse(readFileSync(join(example, 'messages', `${language}.json`), 'utf8')) as Record<string, string>

/** Every letter of `language`'s own words that its letters file lacks, with the word it is in. */
export function missingLetters(own: Record<string, string>, letters: Set<string>): string[] {
  return Object.entries(own).flatMap(([name, text]) =>
    name === '$schema' ? [] : [...text].filter((letter) => letter.trim() && !letters.has(letter)).map((letter) => `${letter} in ${name}`),
  )
}
