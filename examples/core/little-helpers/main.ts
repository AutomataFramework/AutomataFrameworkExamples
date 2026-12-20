import { type State, addVersionStep, hint, position2D, set, trait, wasPressed, win } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { type Helpers, ground, makeRound, places, reachDistance, squareSize, walker } from './game.ts'
import { openPage } from './page.ts'
import { drawDoor, drawPicture, pictureY } from './picture.ts'

// Carry the star back to the start to finish early. The door is out of reach of the chest and sign.
const door = trait('helper-door')
function addDoor(state: State<Helpers>): void {
  state.world.spawn(door, position2D({ x: places.start, y: ground }))
}

function exit(state: State<Helpers>): void {
  if (state.game.holding.at(-1) !== 'holding') return
  const square = state.world.queryFirst(walker)?.get(position2D)
  if (!square) return
  state.world.query(position2D, door).readEach(([at]) => {
    if (Math.abs(square.x + squareSize / 2 - at.x) >= reachDistance) return
    state.store.setKey('reach', 'door')
    hint({
      thing: 'door', label: 'leave', at: { x: at.x, y: pictureY(at.y - 90) },
      box: { x: at.x - 20, y: pictureY(at.y - 64), width: 40, height: 64 },
    })
    if (wasPressed('use')) win(state)
  })
}

function picture(state: State<Helpers>): void {
  drawPicture(state, () => {
    if (state.game.holding.at(-1) === 'holding')
      state.world.query(position2D, door).readEach(([at]) => drawDoor(at))
  })
}

const { root, strip, doingNow } = openPage()
const round = makeRound(pictureY)
// Version 1 used names now registered by the framework's places feature.
addVersionStep('little-helpers', 'world', 1, saved => {
  for (const entity of saved.entities) {
    for (const name of ['door', 'sign']) {
      if (!Object.hasOwn(entity, name)) continue
      entity['helper-' + name] = entity[name]
      delete entity[name]
    }
  }
  return saved
})
export const game = {
  version: 2,
  ...round,
  systems: {
    start: [...round.systems.start, set('door', [addDoor])],
    update: [...round.systems.update, set('exit', [exit])],
    draw: [set('picture', [picture]), doingNow],
  },
}
startGame(game, { root, strip })
