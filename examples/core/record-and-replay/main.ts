import '@fontsource/opendyslexic/400.css' // the shell ships no font for the letters switch: a game brings OpenDyslexic
import { clear2D, drawSet2D, shape2D } from '@automataframework/2d'
import { type Game, type State, checkpoint, isDown, position2D, set, slowMotion, stick, trait, win } from '@automataframework/core'
import { playerColours, startGame } from '@automataframework/shell'
// A square steered through three gates to a flag. Nothing here records or replays: the win screen's button is enough.
const onSky: Record<string, string> = { '#987000': '#ffec27', '#0072b2': '#56b4e9', '#c2410c': '#ee7733' }
const walker = trait('walker', { speed: 3 })
const gate = trait('gate', { passed: false as boolean })
type Gates = { gates: number; gatesShown: string; finishing: number }
const size = 32
const gates = [136, 240, 120].map((y, at) => ({ x: 176 + at * 144, y: y - 48, width: 16, height: 96 }))
const flag = { x: 588, y: 220, width: 28, height: 20 }, pole = { ...flag, width: 4, height: 64 } // both win, as drawn
const meets = (one: typeof flag, two: typeof flag): boolean =>
  one.x < two.x + two.width && two.x < one.x + one.width && one.y < two.y + two.height && two.y < one.y + one.height
/** At the start of a new game: the three gates, the flag, and the square on the left. */
function spawn(state: State<Gates>): void {
  for (const { x, y, width, height } of gates)
    state.world.spawn(gate, position2D({ x, y }), shape2D({ kind: 'rect', width, height, color: '#7fe3c4' }))
  for (const [{ x, y, width, height }, color] of [[pole, '#c2c3c7'], [flag, '#ff004d']] as const)
    state.world.spawn(position2D({ x, y }), shape2D({ kind: 'rect', width, height, color }))
  state.world.spawn(walker, position2D({ x: 56, y: 248 }), shape2D({ kind: 'rect', width: size, height: size, color: '#ffec27' }))
}

/** Every tick: a finger or the mouse held on the picture pulls the square to it; else the "move" stick pushes it. */
function walk(state: State<Gates>): void {
  state.world.query(walker, position2D, shape2D).updateEach(([own, at, look]) => {
    const [x, y] = isDown('pointer') ? [stick('pointer')[0] - at.x - size / 2, stick('pointer')[1] - at.y - size / 2] : stick('move')
    const pace = isDown('pointer') ? Math.min(own.speed, Math.hypot(x, y)) / (Math.hypot(x, y) || 1) : own.speed
    at.x = Math.min(Math.max(at.x + x * pace, 0), 640 - size)
    at.y = Math.min(Math.max(at.y + y * pace, 0), 360 - size)
    look.color = onSky[playerColours.get()[0]!] ?? playerColours.get()[0]! // brighter shades for the dark sky
  })
}

/** Every tick: a gate touched first is counted, dimmed and marked; with all passed, the flag slows 20 ticks, then wins. */
function pass(state: State<Gates>): void {
  const square = { x: -size, y: -size, ...state.world.queryFirst(walker, position2D)?.get(position2D), width: size, height: size }
  state.world.query(gate, position2D, shape2D).updateEach(([own, place, look]) => {
    if (own.passed || !meets(square, { ...place, width: look.width, height: look.height })) return
    own.passed = true
    look.color = '#3c6b60'
    state.store.setKey('gates', state.game.gates + 1)
    state.store.setKey('gatesShown', `${state.game.gates} / ${gates.length}`)
    checkpoint() // a moment worth keeping: the shell autosaves here, and the replay's line gets a dot
  })
  const finishing = state.game.finishing
  if (finishing === 0 && state.game.gates === gates.length && (meets(square, flag) || meets(square, pole))) state.store.setKey('finishing', 20)
  if (finishing > 0) slowMotion(0.5) // asks for half speed; the shell keeps full speed when Less motion is on
  if (finishing > 0) state.store.setKey('finishing', finishing - 1)
  if (finishing === 1) win(state)
}
const game: Game<Gates> = {
  init: () => ({ gates: 0, gatesShown: `0 / ${gates.length}`, finishing: 0 }),
  update: (state) => state,
  draw: () => clear2D('#1d2b53'),
  systems: { start: [set('spawn', [spawn])], update: [set('play', [walk, pass])], draw: [drawSet2D] },
}
startGame(game)
