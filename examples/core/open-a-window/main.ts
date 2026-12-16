import { clear2D, drawSet2D, shape2D } from '@automataframework/2d'
import { type Game, type State, position2D, secondsFromTicks, set, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'

// The game loop and its state. The framework owns the clock: it runs every system below 60 times a second, the same
// on a slow phone and a fast computer, and draws as often as the screen can. The game never reads the time itself.

// The things in the window are entities in the game's world: each ball has a place, a speed and a shape.
const speed = trait('speed', { x: 0, y: 0 })

// The game's other numbers live in the store, `state.game`: here only how many whole seconds it has run.
type Clock = { seconds: number }

const width = 320
const height = 180
const radius = 10

/** At the start: three balls, each with its own place, speed and colour. */
function spawn(state: State<Clock>): void {
  const balls: [number, number, number, number, string][] = [
    [60, 50, 1.5, 1, '#ff004d'],
    [160, 120, -1, 1.5, '#00e436'],
    [260, 70, 1, -1.25, '#ffec27'],
  ]
  for (const [x, y, speedX, speedY, color] of balls)
    state.world.spawn(position2D({ x, y }), speed({ x: speedX, y: speedY }), shape2D({ kind: 'circle', radius, color }))
}

/** Every tick: each ball moves by its speed, and turns back at the edge of the window. */
function move(state: State<Clock>): void {
  state.world.query(position2D, speed).updateEach(([at, by]) => {
    at.x += by.x
    at.y += by.y
    if (at.x < radius || at.x > width - radius) by.x = -by.x
    if (at.y < radius || at.y > height - radius) by.y = -by.y
  })
}

/** Every tick: the seconds come from the tick count, so they are exact, and are written to the store once a second. */
function count(state: State<Clock>): void {
  const seconds = Math.floor(secondsFromTicks(state.tick))
  if (seconds !== state.game.seconds) state.store.setKey('seconds', seconds)
}

const game: Game<Clock> = {
  init: () => ({ seconds: 0 }),
  update: (state) => state,
  draw: () => clear2D('#1d2b53'),
  systems: {
    start: [set('spawn', [spawn])],
    update: [set('move', [move]), set('count', [count])],
    draw: [drawSet2D],
  },
}

startGame(game)
