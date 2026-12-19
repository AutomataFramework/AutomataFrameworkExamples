import { type Game, type State, clamp, isDown, playersJoined, playersLeft, popup, position2D, randomPick, set, stick, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { drawFigure, drawSky, drawStar } from './picture.ts'
import { installDemo, openControls } from './demo.ts'
import { openControlsPane, openPage } from './pane.ts'

type Race = { scores: number[] }
const flyer = trait('flyer', { place: 0 })
const star = trait('star')
const stops = [[320, 140], [412, 218], [212, 190], [360, 160], [265, 225], [465, 175], [186, 145]] as const

function arrive(state: State<Race>, place: number): void {
  state.world.spawn(flyer({ place }), position2D({ x: place % 2 ? 514 : 126, y: place < 2 ? 140 : 222 }))
}

function start(state: State<Race>): void {
  for (const { id } of state.players) arrive(state, id)
  state.world.spawn(star, position2D({ x: stops[0][0], y: stops[0][1] }))
}

function race(state: State<Race>): void {
  for (const entity of state.world.query(flyer)) if (playersLeft().includes(entity.get(flyer)!.place)) entity.destroy()
  for (const place of playersJoined()) arrive(state, place)
  state.world.query(flyer, position2D).updateEach(([{ place }, at]) => {
    const [x, y] = stick('move', place)
    const step = (isDown('boost', place) ? 5 : 2) / Math.max(1, Math.hypot(x, y))
    at.x = clamp(at.x + x * step, 42, 598)
    at.y = clamp(at.y + y * step, 122, 226)
  })
  state.world.query(position2D, star).updateEach(([target]) => {
    const winner = state.world.query(flyer, position2D).find((entity) => {
      const at = entity.get(position2D)!
      return Math.hypot(at.x - target.x, at.y - target.y) < 35
    })
    if (!winner) return
    const player = winner.get(flyer)!.place
    state.store.setKey('scores', state.game.scores.map((score, place) => place === player ? score + 1 : score))
    popup('gotStar', { player })
    const [x, y] = randomPick(state, stops.filter(([next]) => Math.abs(next - target.x) > 80))!
    Object.assign(target, { x, y })
  })
}

const game: Game<Race> = {
  init: () => ({ scores: [0, 0, 0, 0] }),
  systems: { start: [set('start', [start])], update: [set('race', [race])] },
  update: (state) => state,
  draw(state) {
    const offset = drawSky()
    state.world.query(position2D, star).readEach(([at]) => drawStar(at, state.tick, offset))
    state.world.query(flyer, position2D).readEach(([{ place }, at]) => drawFigure(at, place, offset))
  },
}
const options = new URLSearchParams(location.search)
if (options.get('controls') === '1') {
  const controls = openControls(options.get('channel') || 'automata-play-online')
  openControlsPane(controls, { siteTheme: options.get('theme') === 'site', language: options.get('lang') })
} else startGame(game, openPage(await installDemo()))
