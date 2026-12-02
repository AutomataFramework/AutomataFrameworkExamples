// Every example keeps its files in three folders under `public/` (owner, 2026-12-02: "controls.json shouldn't be in
// screens because it's not a screen"):
// - `config/`: how the game is set up: its controls, the page around it and its look (kinds controls, page, theme).
// - `screens/`: what a player sees and moves between: screens, the flow between them and the HUD (screen, flow, hud).
// - `content/`: what the game is made of: levels, episodes, credits and every kind a game makes itself.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'

const CONFIG_KINDS = new Set(['controls', 'page', 'theme'])
const SCREEN_KINDS = new Set(['screen', 'flow', 'hud'])

/** The folder under `public/` that a file of this kind belongs in. */
function folderFor(kind: string): 'config' | 'screens' | 'content' {
  if (CONFIG_KINDS.has(kind)) return 'config'
  if (SCREEN_KINDS.has(kind)) return 'screens'
  return 'content'
}

type Listed = { id: string; kind: string; path: string }

/** One plain sentence for each listed file that is not in its kind's folder. */
function layoutProblems(example: string, listed: readonly Listed[]): string[] {
  return listed.flatMap(({ id, kind, path }) => {
    const folder = folderFor(kind)
    if (path.startsWith(`${folder}/`) && !path.slice(folder.length + 1).includes('/')) return []
    return [`${example}: "${id}" is a ${kind} file, so it goes in public/${folder}/, not public/${path}.`]
  })
}

const root = join(import.meta.dirname, '..', '..')

function examples(): string[] {
  const top = join(root, 'examples')
  return readdirSync(top, { withFileTypes: true })
    .filter((slice) => slice.isDirectory())
    .flatMap((slice) =>
      readdirSync(join(top, slice.name), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => `examples/${slice.name}/${entry.name}`),
    )
}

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

  test('every example has examples to check', () => {
    expect(examples().length).toBeGreaterThan(0)
  })

  for (const example of examples()) {
    test(`${example} keeps each file in its folder`, () => {
      const manifest = JSON.parse(readFileSync(join(root, example, 'public', 'automata.json'), 'utf8')) as {
        content: Listed[]
      }
      expect(layoutProblems(example, manifest.content)).toEqual([])
    })
  }
})
