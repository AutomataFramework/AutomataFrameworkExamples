import { clear2D, drawSet2D, shape2D } from '@automataframework/2d'
import { type Game, type State, position2D, secondsFromTicks, set, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'

// A game with almost nothing in it: three dots that drift and bounce, and a count of the seconds played. Everything
// around it (the language question, the loading bar, the menu, pause, settings, the sound mixer and `?debug`) comes
// from `startGame` and the files in `public/config/` and `public/screens/`, so there is nothing more to write here.

// The dots are entities in the game's world: each has a place, a speed and a shape.
const speed = trait('speed', { x: 0, y: 0 })

// The game's other numbers live in the store, `state.game`: here only the seconds played.
type Played = { seconds: number }

const dot = shape2D({ kind: 'circle', radius: 10, color: '#ffec27' })

/** At the start of a new game: three dots, each with its own place and speed. */
function spawn(state: State<Played>): void {
  for (const [x, y, speedX, speedY] of [
    [100, 80, 1.5, 1],
    [320, 250, -1, 1.5],
    [520, 120, 1, -1.25],
  ] as const)
    state.world.spawn(position2D({ x, y }), speed({ x: speedX, y: speedY }), dot)
}

/** Every tick: each dot moves by its speed, and turns back at the edges. */
function move(state: State<Played>): void {
  state.world.query(position2D, speed).updateEach(([at, by]) => {
    at.x += by.x
    at.y += by.y
    if (at.x < 10 || at.x > 630) by.x = -by.x
    if (at.y < 10 || at.y > 350) by.y = -by.y
  })
}

/** Every tick: the whole seconds played, written to the store when they change, so the HUD shows them. */
function count(state: State<Played>): void {
  const seconds = Math.floor(secondsFromTicks(state.tick))
  if (seconds !== state.game.seconds) state.store.setKey('seconds', seconds)
}

const game: Game<Played> = {
  init: () => ({ seconds: 0 }),
  update: (state) => state,
  draw: () => clear2D('#1d2b53'),
  systems: {
    start: [set('spawn', [spawn])],
    update: [set('move', [move]), set('count', [count])],
    draw: [drawSet2D],
  },
}

// The game's own words (its name and "Seconds played", in English and Spanish) come from `messages/`.
startGame(game)
