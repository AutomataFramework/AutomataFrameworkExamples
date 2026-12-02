import { clear2D, drawSet2D, shape2D } from '@automataframework/2d'
import { type Game, type State, isDown, position2D, set, stick, trait, wasPressed } from '@automataframework/core'
import { startGame } from '@automataframework/shell'

// One square, moved by whatever the player has: a finger, a gamepad, the keys, the mouse or a trackpad. The game never
// asks which: it reads two actions, "move" and "paint", named in `public/config/controls.json`, and the framework
// turns every device into them. So the player can move any action to another key in Controls, and the game is unchanged.

// The square is an entity in the game's world: a place, a shape, and how fast it goes.
const mover = trait('mover', { speed: 4 })

// The game's other numbers live in the store, `state.game`: here how many times the colour changed.
type Painted = { changes: number }

const colours = ['#ffec27', '#ff004d', '#00e436', '#29adff', '#ff77a8']
const size = 32
const picture = { width: 640, height: 360 }

/** At the start of a new game: the square, in the middle. */
function spawn(state: State<Painted>): void {
  const look = shape2D({ kind: 'rect', width: size, height: size, color: colours[0] ?? '' })
  state.world.spawn(mover, position2D({ x: (picture.width - size) / 2, y: (picture.height - size) / 2 }), look)
}

/** Every tick: a finger or the mouse held on the picture pulls the square to it; else the "move" stick pushes it. */
function move(state: State<Painted>): void {
  state.world.query(mover, position2D).updateEach(([own, at]) => {
    const pointing = isDown('pointer')
    const [x, y] = pointing ? [stick('pointer')[0] - at.x - size / 2, stick('pointer')[1] - at.y - size / 2] : stick('move')
    const length = Math.hypot(x, y)
    // A stick's push is already a share of full speed; a point is a distance, so it is walked at full speed, no farther.
    const step = pointing ? Math.min(own.speed, length) / (length || 1) : own.speed
    at.x = Math.min(Math.max(at.x + x * step, 0), picture.width - size)
    at.y = Math.min(Math.max(at.y + y * step, 0), picture.height - size)
  })
}

/** Every tick: a press of "paint" (only the tick it goes down) gives the square the next colour and counts it. */
function paint(state: State<Painted>): void {
  if (!wasPressed('paint')) return
  const changes = state.game.changes + 1
  state.store.setKey('changes', changes)
  state.world.query(mover, shape2D).updateEach(([, look]) => void (look.color = colours[changes % colours.length] ?? ''))
}

const game: Game<Painted> = {
  init: () => ({ changes: 0 }),
  update: (state) => state,
  draw: () => clear2D('#1d2b53'),
  systems: {
    start: [set('spawn', [spawn])],
    update: [set('move', [move]), set('paint', [paint])],
    draw: [drawSet2D],
  },
}

startGame(game)
