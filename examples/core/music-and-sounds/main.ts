import { drawSet2D, shape2D } from '@automataframework/2d'
import { type Game, type State, checkpoint, content, isDown, playBackground, playMusic, playSound, position2D, random, set, stick, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'

// A square walks between two rooms, each with its music and background sound (`content/rooms.json`): the music fades
// between them as it crosses and picks up where it left off. A star chimes and saves the game, so a load lands in its room.
type Room = { name: string; music: string; background: string; x: number; width: number; color: string }
type Walk = { stars: number; room: string }
const room = trait('room', { name: '', music: '', background: '' })
const walker = trait('walker', { speed: 3 })
const star = trait('star')
const size = 32
const somewhere = (state: State<Walk>) => ({ x: 20 + Math.floor(random(state) * 600), y: 40 + Math.floor(random(state) * 300) })
/** At the start of a new game: the rooms from their file, the square in the Garden, and three stars. */
function spawn(state: State<Walk>): void {
  for (const { name, music, background, x, width, color } of content<{ rooms: Room[] }>('rooms').rooms)
    state.world.spawn(room({ name, music, background }), position2D({ x, y: 0 }), shape2D({ kind: 'rect', width, height: 360, color }))
  state.world.spawn(walker, position2D({ x: 40, y: 164 }), shape2D({ kind: 'rect', width: size, height: size, color: '#ffec27' }))
  for (let count = 0; count < 3; count += 1) state.world.spawn(star, position2D(somewhere(state)), shape2D({ kind: 'circle', radius: 12, color: '#ff77a8' }))
}
/** Every tick: a finger or the mouse held on the picture pulls the square to it; else the "move" stick pushes it. */
function walk(state: State<Walk>): void {
  state.world.query(walker, position2D).updateEach(([own, at]) => {
    const pointing = isDown('pointer')
    const [x, y] = pointing ? [stick('pointer')[0] - at.x - size / 2, stick('pointer')[1] - at.y - size / 2] : stick('move')
    const pace = pointing ? Math.min(own.speed, Math.hypot(x, y)) / (Math.hypot(x, y) || 1) : own.speed
    at.x = Math.min(Math.max(at.x + x * pace, 0), 640 - size)
    at.y = Math.min(Math.max(at.y + y * pace, 0), 360 - size)
  })
}
/** Every tick: a star under the square chimes, is counted in the store, saves the game, and moves on. */
function collect(state: State<Walk>): void {
  const me = state.world.queryFirst(walker, position2D)?.get(position2D) ?? { x: -size, y: -size }
  state.world.query(position2D, star).updateEach(([at]) => {
    if (Math.hypot(at.x - me.x - size / 2, at.y - me.y - size / 2) > size) return
    state.store.setKey('stars', state.game.stars + 1)
    playSound('chime')
    checkpoint()
    Object.assign(at, somewhere(state))
  })
}
/** Every tick: the room the square is in asks for its music and background; asking for what already plays is free. */
function listen(state: State<Walk>): void {
  const middle = (state.world.queryFirst(walker, position2D)?.get(position2D)?.x ?? 0) + size / 2
  state.world.query(room, position2D, shape2D).readEach(([own, at, look]) => {
    if (middle < at.x || middle >= at.x + look.width) return
    playMusic(own.music, { resume: true })
    playBackground(own.background)
    state.store.setKey('room', own.name)
  })
}
const game: Game<Walk> = {
  init: () => ({ stars: 0, room: '' }),
  update: (state) => state,
  systems: { start: [set('spawn', [spawn])], update: [set('play', [walk, collect, listen])], draw: [drawSet2D] },
}

startGame(game)
