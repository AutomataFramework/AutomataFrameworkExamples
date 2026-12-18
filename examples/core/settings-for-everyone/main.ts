/// <reference types="vite/client" />
// The shell ships no font: a game brings OpenDyslexic, and the letters switch shows only on a page that has it.
import '@fontsource/opendyslexic/400.css'
import '@fontsource/opendyslexic/700.css'
import { clear2D, drawRect2D, drawSet2D, shape2D, view2D } from '@automataframework/2d'
import { type Game, type State, isDown, position2D, set, stick, takePress, trait } from '@automataframework/core'
import { playerColours, startGame } from '@automataframework/shell'

// A square that walks, runs and jumps. It reads three actions from `public/config/controls.json`; everything a player
// sets for their hands and eyes (layouts, keys, colours, letters, on-screen buttons) is the shell's. No setting is read.
const onSky: Record<string, string> = { '#987000': '#ffec27', '#0072b2': '#56b4e9', '#c2410c': '#ee7733' }
const walker = trait('walker', { speed: 3 })
const jumper = trait('jumper', { fallSpeed: 0, onGround: true as boolean })
type Jumps = { jumps: number }
const size = 32
const picture = { width: 640, height: 360 }
const floor = 300
const ground = floor - size
/** At the start of a new game: the square, standing on the floor in the middle. */
function spawn(state: State<Jumps>): void {
  const look = shape2D({ kind: 'rect', width: size, height: size, color: '#ffec27' })
  state.world.spawn(walker, jumper, position2D({ x: (picture.width - size) / 2, y: ground }), look)
}

/** Every tick: "move" walks the square, "run" held (or tapped on) doubles its pace; it wears player 1's colour. */
function walk(state: State<Jumps>): void {
  const pace = stick('move')[0] * (isDown('run') ? 2 : 1)
  state.world.query(walker, position2D, shape2D).updateEach(([own, at, look]) => {
    at.x = Math.min(Math.max(at.x + pace * own.speed, 0), picture.width - size)
    look.color = onSky[playerColours.get()[0]!] ?? playerColours.get()[0]! // brighter shades for the dark sky
  })
}

/** Every tick: a standing square jumps when the game can take a press of "jump" (early ones too, under Easier). */
function jump(state: State<Jumps>): void {
  state.world.query(jumper, position2D).updateEach(([body, at]) => {
    if (body.onGround && takePress('jump')) {
      Object.assign(body, { fallSpeed: -9, onGround: false })
      state.store.setKey('jumps', state.game.jumps + 1)
    }
    if (body.onGround) return
    body.fallSpeed += 0.5
    at.y = Math.min(at.y + body.fallSpeed, ground)
    if (at.y === ground) Object.assign(body, { fallSpeed: 0, onGround: true })
  })
}
const game: Game<Jumps> = {
  init: () => ({ jumps: 0 }),
  update: (state) => state,
  draw: () => {
    const view = view2D() // the floor runs across all the screen shows, so a screen of any shape shows more floor
    clear2D('#1d2b53')
    drawRect2D(view.left, floor, view.right - view.left, view.bottom - floor, '#5f574f')
  },
  systems: { start: [set('spawn', [spawn])], update: [set('move', [walk, jump])], draw: [drawSet2D] },
}

startGame(game)
