import { describe, expect, test } from 'bun:test'
import { type Inputs, newState, step } from '../../../spikes/ruken-test-game/src/framework.ts'
import { makeGame } from '../../../spikes/ruken-test-game/src/features/play/play.ts'

const game = makeGame(0, () => [])
const input = (move: [number, number], add = false): Inputs => [{ down: add ? ['add'] : [], sticks: { move } }]
const run = (ticks: number, inputs: Inputs, state = newState(game, { players: 1, seed: 1 })) => {
  for (let i = 0; i < ticks; i++) state = step(game, state, inputs)
  return state
}

describe('the test game', () => {
  test('starts in the middle with the count it was given', () => {
    const state = newState(makeGame(7, () => []), { players: 1, seed: 1 })
    expect(state.game).toMatchObject({ x: 152, y: 82, count: 7 })
  })

  test('the stick moves the square 2 a tick, and it stops at each edge', () => {
    expect(run(1, input([1, 0])).game).toMatchObject({ x: 154, y: 82 })
    expect(run(200, input([1, 0])).game.x).toBe(304)
    expect(run(200, input([-1, 0])).game.x).toBe(0)
    expect(run(200, input([0, 1])).game.y).toBe(164)
    expect(run(200, input([0, -1])).game.y).toBe(0)
  })

  test('a press held for 30 ticks counts once, and two presses count twice', () => {
    expect(run(30, input([0, 0], true)).game.count).toBe(1)
    let state = run(5, input([0, 0], true))
    state = run(5, input([0, 0]), state)
    state = run(5, input([0, 0], true), state)
    expect(state.game.count).toBe(2)
  })
})
