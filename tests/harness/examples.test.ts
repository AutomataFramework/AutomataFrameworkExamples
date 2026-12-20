import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { loadCases } from '../../harness/cases.ts'
import { smallExamples } from '../../harness/examples.ts'

describe('the small examples', () => {
  test('each is named for its folder in its automata.json', () => {
    const found = smallExamples()
    expect(found.map((e) => e.id)).toEqual([
      'core/a-day-in-town',
      'core/change-it-live',
      'core/checkpoints-and-doors',
      'core/find-the-way',
      'core/game-rules',
      'core/little-helpers',
      'core/move-with-anything',
      'core/music-and-sounds',
      'core/one-more-episode',
      'core/open-a-window',
      'core/page-around-the-game',
      'core/play-online',
      'core/play-together',
      'core/record-and-replay',
      'core/save-and-come-back',
      'core/say-hello',
      'core/settings-for-everyone',
      'core/signs-and-fair-play',
      'core/take-a-hit',
      'core/wide-world',
    ])
    for (const example of found) {
      const manifest = JSON.parse(readFileSync(join(example.source, 'public', 'automata.json'), 'utf8')) as { id: string }
      expect(manifest.id).toBe(example.id.split('/')[1] ?? '')
    }
  })

  test('every example is played by a case', async () => {
    const played = new Set((await loadCases()).flatMap((c) => (c.kind === 'page' ? [c.game] : [])))
    for (const example of smallExamples())
      expect(played.has(`examples/${example.id.replace('/', '-')}`)).toBe(true)
  })

  test('each example is one file of plain functions, short: under 60 lines', () => {
    for (const example of smallExamples())
      expect(readFileSync(join(example.source, 'main.ts'), 'utf8').split('\n').length).toBeLessThan(60)
  })

  // Owner, 2026-12-02: every example is built the way a real game is, on our stack: its things are entities in the
  // ECS world (named Koota traits, queried by its systems), the rest of its state is in the store, and it starts the
  // one way every game starts.
  test('each keeps its things in the ECS world, the rest in the store, and starts with startGame', () => {
    for (const example of smallExamples()) {
      const code = readFileSync(join(example.source, 'main.ts'), 'utf8')
      expect(code).toMatch(/\btrait\('[a-z-]+'/)
      expect(code).toMatch(/\bstate\.world\.query\(/)
      expect(code).toMatch(/\bstate\.game\b/)
      expect(code).toMatch(/\bstate\.store\.setKey\(/)
      expect(code).toMatch(/\bsystems: \{/)
      expect(code).toMatch(/\bset\('[a-z-]+'/)
      // Kept as it is given back, the game's door for a changed file goes to the page around it (Change it live).
      if (example.id === 'core/play-online') {
        expect(code).toContain("if (options.get('controls') === '1') {")
        expect(code).toMatch(/^} else startGame\(game, openPage\(await installDemo\(\)\)\)$/m)
      } else expect(code).toMatch(/^(const \{ changeContent \} = )?startGame\(game\b/m)
      // The old way: one array or object of things kept in the state, or the bare loop with no page around it.
      expect(code).not.toMatch(/\brun\(game\)/)
    }
  })

  test('each has a readme that says how it was made and names its patterns', () => {
    for (const example of smallExamples()) {
      const readme = readFileSync(join(example.source, 'README.md'), 'utf8')
      for (const heading of ['## How it was made', '## Patterns']) expect(readme).toContain(heading)
    }
  })
})
