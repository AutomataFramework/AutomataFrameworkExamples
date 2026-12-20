import { strict as assert } from 'node:assert'
import type { Case } from '../../cases.ts'
import { newGame } from '../../screen.ts'

const examples = ['change-it-live', 'save-and-come-back', 'game-rules', 'one-more-episode', 'record-and-replay', 'move-with-anything']

export const cases: Case[] = examples.map((example): Case => ({
  id: `core/pointer-walk-${example}`,
  slice: 'core',
  kind: 'page',
  profile: 'computer',
  game: `examples/core-${example}`,
  check: `Holding the pointer in ${example} ${example === 'move-with-anything' ? 'moves' : 'does not move'} the square.`,
  async run(page) {
    await newGame(page)
    const read = (hold: boolean) => page.evaluate((point) => {
      type Thing = { position2D: { x: number; y: number } }
      type Shell = {
        state(): { entities: Thing[]; tick: number }
        feedRuns(runs: [number, { down: string[]; sticks: { pointer: [number, number] } }[]][]): void
      }
      const api = (window as unknown as { __automata: Shell }).__automata
      const { entities, tick } = api.state()
      if (point) api.feedRuns([[20, [{ down: ['pointer'], sticks: { pointer: [600, 100] } }]]])
      const square = entities.find((thing) => 'walker' in thing || 'mover' in thing)
      if (!square) throw new Error('Missing square')
      return { at: square.position2D, tick }
    }, hold)
    const before = await read(true)
    await page.waitForFunction(`window.__automata.state().tick >= ${before.tick + 20}`)
    const after = await read(false)
    if (example === 'move-with-anything') assert(after.at.x > before.at.x)
    else assert.deepEqual(after.at, before.at)
  },
}))
