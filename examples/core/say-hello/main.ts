import { clear2D, drawSet2D, shape2D } from '@automataframework/2d'
import { type Game, type State, position2D, random, set, stick, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import manifest from './public/automata.json' with { type: 'json' }

// A square, some stars, and six languages. Every word the player reads is the shell's or the game's own, in the
// language on (`messages/<language>.json`): the HUD's greeting and star count, the menu, pause and the Language screen.
// The game's rules know nothing of languages, so changing one from pause keeps the square and the count as they are.
type Stars = { stars: number }
const walker = trait('walker', { speed: 3 })
const star = trait('star')
const size = 32
const [across, down] = manifest.size as [number, number]
const somewhere = (state: State<Stars>) => ({ x: 20 + Math.floor(random(state) * (across - 40)), y: 60 + Math.floor(random(state) * (down - 80)) })

/** At the start of a new game: the square on the left, and three stars. */
function spawn(state: State<Stars>): void {
  state.world.spawn(walker, position2D({ x: 40, y: (down - size) / 2 }), shape2D({ kind: 'rect', width: size, height: size, color: '#2f5bff' }))
  for (let count = 0; count < 3; count += 1)
    state.world.spawn(star, position2D(somewhere(state)), shape2D({ kind: 'circle', radius: 12, color: '#e0a400' }))
}

/** Every tick: the "move" stick (arrow keys, a pad, or the on-screen stick under the thumb) pushes the square. */
function walk(state: State<Stars>): void {
  state.world.query(walker, position2D).updateEach(([own, at]) => {
    const [x, y] = stick('move')
    at.x = Math.min(Math.max(at.x + x * own.speed, 0), across - size)
    at.y = Math.min(Math.max(at.y + y * own.speed, 0), down - size)
  })
}

/** Every tick: a star under the square is counted in the store and moves on. */
function collect(state: State<Stars>): void {
  const me = state.world.queryFirst(walker, position2D)?.get(position2D)
  if (!me) return
  state.world.query(position2D, star).updateEach(([at]) => {
    if (Math.hypot(at.x - me.x - size / 2, at.y - me.y - size / 2) > size) return
    state.store.setKey('stars', state.game.stars + 1)
    Object.assign(at, somewhere(state))
  })
}

const game: Game<Stars> = {
  init: () => ({ stars: 0 }),
  update: (state) => state,
  draw: () => clear2D('#bfe3f5'),
  systems: { start: [set('spawn', [spawn])], update: [set('play', [walk, collect])], draw: [drawSet2D] },
}

startGame(game)
