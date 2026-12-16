import { shape2D } from '@automataframework/2d'
import { type Game, type State, position2D, set, stick, takePress, trait, wasPressed, win } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { drawWorld } from './picture.ts'
import { atFlag, flag, platforms, squareSize, starSpots, step, touches, world } from './world.ts'
// A square walks and jumps through a world far wider and taller than any screen, collecting stars, to a flag. The game
// fills the screen it is on: turn the phone or pull the window and you see more world, never black bars. The part
// every screen shows whole is the game's size (640 by 360). The world is `world.ts`; drawing it is `picture.ts`.

// The things in the world are entities: the square that walks and jumps, the platforms, the stars and the flag.
const walker = trait('walker', { fallSpeed: 0, onGround: true as boolean })
const [platform, star, goal] = [trait('platform'), trait('star'), trait('goal')]
/** The game's other numbers live in the store: the stars collected (the HUD shows them) and whether "Lines" is on. */
type Wide = { stars: number; lines: boolean }

/** At the start of a new game: the platforms, the stars, the flag, and the square on the ground at the left. */
function spawn(state: State<Wide>): void {
  const shelf = (width: number) => shape2D({ kind: 'rect', width, height: 16, color: '#2f8f5b' })
  for (const { x, y, width } of platforms) state.world.spawn(platform, position2D({ x, y }), shelf(width))
  for (const at of starSpots) state.world.spawn(star, position2D(at), shape2D({ kind: 'circle', radius: 12, color: '#ff9f43' }))
  state.world.spawn(goal, position2D(flag), shape2D({ kind: 'rect', width: 6, height: flag.height, color: '#dfe5ee' }))
  state.world.spawn(position2D({ x: flag.x + 6, y: flag.y }), shape2D({ kind: 'rect', width: 34, height: 22, color: '#ff5d5d' }))
  const look = shape2D({ kind: 'rect', width: squareSize, height: squareSize, color: '#ffe92e' })
  state.world.spawn(walker, position2D({ x: 120, y: world.ground - squareSize }), look)
}

/** Every tick: "move" walks the square; a press of "jump" lifts it off what it stands on; it falls onto a top. */
const walk = (state: State<Wide>): void =>
  void state.world.query(walker, position2D).updateEach(([body, at]) => step(body, at, stick('move')[0], () => takePress('jump')))

/** Every tick: a star the square touches is counted in the store and is gone; the flag wins the round. */
function collect(state: State<Wide>): void {
  const me = state.world.queryFirst(walker, position2D)?.get(position2D)
  if (!me) return
  const touched = state.world.query(star, position2D).filter((thing) => touches(me, thing.get(position2D) ?? flag))
  for (const thing of touched) {
    thing.destroy()
    state.store.setKey('stars', state.game.stars + 1)
  }
  if (atFlag(me)) win(state) // the shell shows the win card, with "Watch the replay"
}

/** Every tick: a press of "lines" turns the dashed line round the part always seen on or off. */
const lines = (state: State<Wide>): void => void (wasPressed('lines') && state.store.setKey('lines', !state.game.lines))

const square = (state: State<Wide>) => state.world.queryFirst(walker, position2D)?.get(position2D) ?? { x: 0, y: 0 }
const game: Game<Wide> = {
  init: () => ({ stars: 0, lines: false }),
  update: (state) => state,
  draw: (state) => drawWorld(state, square(state), state.game.lines), // the only part that reads the screen
  systems: { start: [set('spawn', [spawn])], update: [set('play', [walk, collect, lines])] },
}

startGame(game)
