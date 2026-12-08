import { clear2D, drawSet2D, shape2D } from '@automataframework/2d'
import { type Game, type State, checkpoint, isDown, position2D, random, set, stick, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'

// A square that collects stars. Each star is a checkpoint: the game saves itself there, into the Autosave. Pause to
// save into a slot of your own, or to load one. Every save card shows a small picture, the stars and the time played.
const walker = trait('walker', { speed: 3 })
const star = trait('star')
type Stars = { stars: number }
const size = 32
const picture = { width: 640, height: 360 }

/** Somewhere new for a star, picked with the game's own seeded dice, so a save keeps where the next one goes. */
const somewhere = (state: State<Stars>) => ({
  x: 20 + Math.floor(random(state) * (picture.width - 40)),
  y: 40 + Math.floor(random(state) * (picture.height - 60)),
})

/** At the start of a new game: the square on the left, and the first star. */
function spawn(state: State<Stars>): void {
  const look = shape2D({ kind: 'rect', width: size, height: size, color: '#ffec27' })
  state.world.spawn(walker, position2D({ x: 40, y: (picture.height - size) / 2 }), look)
  state.world.spawn(star, position2D(somewhere(state)), shape2D({ kind: 'circle', radius: 12, color: '#ff77a8' }))
}

/** Every tick: a finger or the mouse held on the picture pulls the square to it; else the "move" stick pushes it. */
function walk(state: State<Stars>): void {
  state.world.query(walker, position2D).updateEach(([own, at]) => {
    const pointing = isDown('pointer')
    const [x, y] = pointing ? [stick('pointer')[0] - at.x - size / 2, stick('pointer')[1] - at.y - size / 2] : stick('move')
    const length = Math.hypot(x, y)
    const pace = pointing ? Math.min(own.speed, length) / (length || 1) : own.speed
    at.x = Math.min(Math.max(at.x + x * pace, 0), picture.width - size)
    at.y = Math.min(Math.max(at.y + y * pace, 0), picture.height - size)
  })
}

/** Every tick: a square on a star counts it in the store, marks a checkpoint (the game saves), and moves the star on. */
function collect(state: State<Stars>): void {
  const me = state.world.queryFirst(walker, position2D)?.get(position2D)
  if (!me) return
  state.world.query(position2D, star).updateEach(([at]) => {
    if (Math.hypot(at.x - me.x - size / 2, at.y - me.y - size / 2) > size) return
    state.store.setKey('stars', state.game.stars + 1)
    checkpoint()
    Object.assign(at, somewhere(state))
  })
}

const game: Game<Stars> = {
  init: () => ({ stars: 0 }),
  update: (state) => state,
  draw: () => clear2D('#1d2b53'),
  systems: { start: [set('spawn', [spawn])], update: [set('play', [walk, collect])], draw: [drawSet2D] },
}

startGame(game)
