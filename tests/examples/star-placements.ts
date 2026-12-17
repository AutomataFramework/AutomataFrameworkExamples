import { expect, mock } from 'bun:test'
import { type Game, type State, newState, position2D, restoreState, serialize, step, takeCheckpoint, trait } from '@automataframework/core'

type Stars = { stars: number }
type Point = { x: number; y: number }

// Take the game the example hands to the browser shell and run its systems without a screen.
let game: Game<Stars>
mock.module('@automataframework/shell', () => ({
  startGame(example: Game<Stars>) {
    game = example
  },
}))
await import('../../examples/core/save-and-come-back/main.ts')

const walker = trait('walker', { speed: 3 })
const star = trait('star')

// Seed 29773 used to put the second star beside the first. Seed 87 put the first under the square.
const seeds = [29773, ...Array.from({ length: 999 }, (_, index) => index + 1)]
const corners = [{ x: 0, y: 0 }, { x: 608, y: 0 }, { x: 0, y: 328 }, { x: 608, y: 328 }]

function checkStar(state: State<Stars>, seed: number): Point {
  const square = state.world.queryFirst(walker, position2D)?.get(position2D)
  const at = state.world.queryFirst(star, position2D)?.get(position2D)
  if (!square || !at) throw new Error(`Missing square or star for seed ${seed}`)
  expect(at.x).toBeGreaterThanOrEqual(20)
  expect(at.x).toBeLessThanOrEqual(620)
  expect(at.y).toBeGreaterThanOrEqual(40)
  expect(at.y).toBeLessThanOrEqual(340)
  expect(Math.hypot(at.x - square.x - 16, at.y - square.y - 16), `seed ${seed}`).toBeGreaterThanOrEqual(96)
  return at
}

/** Put the square and star together, then let the game's next tick collect the star. */
function collectAt(state: State<Stars>, square: Point, seed: number): Point {
  state.world.queryFirst(walker)?.set(position2D, square)
  state.world.queryFirst(star)?.set(position2D, {
    x: Math.min(620, Math.max(20, square.x + 16)),
    y: Math.min(340, Math.max(40, square.y + 16)),
  })
  const before = state.game.stars
  step(game, state, [])
  expect(state.game.stars).toBe(before + 1)
  expect(takeCheckpoint()).toBe(true)
  return checkStar(state, seed)
}

function checkSeed(seed: number): void {
  const state = newState(game, { players: 1, seed })
  const first = checkStar(state, seed)
  const current = collectAt(state, { x: first.x - 16, y: first.y - 16 }, seed)
  const saved = serialize(state)
  const square = { x: current.x - 16, y: current.y - 16 }
  const next = collectAt(state, square, seed)

  const restored = restoreState(saved)
  if (!restored.ok) throw new Error(restored.missing)
  expect(checkStar(restored.state, seed)).toEqual(current)
  expect(collectAt(restored.state, square, seed), `seed ${seed}`).toEqual(next)
  for (const place of [{ x: 304, y: 164 }, ...corners]) collectAt(restored.state, place, seed)
}

for (const seed of seeds) checkSeed(seed)
