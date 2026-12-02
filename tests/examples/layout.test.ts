// Every example keeps its files in three folders under `public/` (owner, 2026-12-02: "controls.json shouldn't be in
// screens because it's not a screen"):
// - `config/`: how the game is set up: its controls, the page around it and its look (kinds controls, page, theme).
// - `screens/`: what a player sees and moves between: screens, the flow between them and the HUD (screen, flow, hud).
// - `content/`: what the game is made of: levels, episodes, credits and every kind a game makes itself.
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { smallExamples } from '../../harness/examples.ts'
// The rule itself lives with the other example rules, which the hook and this test share.
import { type Listed, folderFor, layoutProblems } from '../../scripts/example-rules.ts'

/** Every example the harness builds (built `dist` folders left out). */
const examples = (): string[] => smallExamples().map((example) => example.source)

describe('the folders', () => {
  test('controls, the page and the look are config; screens, the flow and the HUD are screens; the rest content', () => {
    expect(['controls', 'page', 'theme'].map(folderFor)).toEqual(['config', 'config', 'config'])
    expect(['screen', 'flow', 'hud'].map(folderFor)).toEqual(['screens', 'screens', 'screens'])
    expect(['level', 'episodes', 'credits', 'a-kind-of-its-own'].map(folderFor)).toEqual([
      'content',
      'content',
      'content',
      'content',
    ])
  })

  test('a file in the wrong folder is named, with the folder it goes in', () => {
    expect(layoutProblems('x', [{ id: 'controls', kind: 'controls', path: 'screens/controls.json' }])).toEqual([
      'x: "controls" is a controls file, so it goes in public/config/, not public/screens/controls.json.',
    ])
    expect(layoutProblems('x', [{ id: 'menu', kind: 'screen', path: 'screens/menu.json' }])).toEqual([])
  })

  test('there are examples to check', () => {
    expect(examples().length).toBeGreaterThan(0)
  })

  for (const example of examples()) {
    const name = relative(join(import.meta.dirname, '..', '..'), example)
    test(`${name} keeps each file in its folder`, () => {
      const manifest = JSON.parse(readFileSync(join(example, 'public', 'automata.json'), 'utf8')) as {
        content: Listed[]
      }
      expect(layoutProblems(name, manifest.content)).toEqual([])
    })
  }
})
