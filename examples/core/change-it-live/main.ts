import { clear2D, drawSet2D, shape2D } from '@automataframework/2d'
import { type Game, type State, content, isDown, position2D, set, stick, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { openPage } from './pane.ts'
// A square catches stars. Its speed, size and colour, the sky and the stars come from one plain file, content/level.json
// (its shape: content/kinds/level.json), which the pane changes while the game plays. The game reads it every tick.
type Level = { sky: string; square: { speed: number; size: number; colour: string }; stars: { count: number; colour: string } }
const level = (): Level => content<Level>('level')
const walker = trait('walker')
const star = trait('star', { spot: 0 }) // the file says how many spots have a star; the store says which are caught
type Stars = { caught: number[]; starsShown: string }
const spots = [[115, 108], [461, 79], [560, 300], [550, 190], [192, 288], [300, 50], [77, 216], [420, 310], [600, 90],
  [250, 320], [160, 60], [40, 320]].map(([x = 0, y = 0]) => ({ x, y })) // none where the square starts, however big
/** The HUD's "Stars 1 / 3": the stars caught of those the file has now. */
const showCount = (state: State<Stars>, count = level().stars.count): void =>
  state.store.setKey('starsShown', `${state.game.caught.filter((spot) => spot < count).length} / ${count}`)
/** With no star out: one at each of the file's spots not caught yet, or at every spot again once all are caught. */
function placeStars(state: State<Stars>): void {
  const { count, colour } = level().stars
  if (count > 0 && spots.slice(0, count).every((_, spot) => state.game.caught.includes(spot))) state.store.setKey('caught', [])
  for (const [spot, at] of spots.slice(0, count).entries())
    if (!state.game.caught.includes(spot)) state.world.spawn(star({ spot }), position2D(at), shape2D({ kind: 'circle', radius: 12, color: colour }))
  showCount(state)
}
/** At the start of a new game: the square in the middle (then `placeStars`). */
const spawn = ({ world }: State<Stars>): void =>
  void world.spawn(walker, position2D({ x: 300, y: 160 }), shape2D({ kind: 'rect', width: 40, height: 40 })) // `walk` sizes it
/** Every tick, as the file says now: a finger or the mouse held on the picture pulls the square, else the stick pushes. */
function walk(state: State<Stars>): void {
  const { speed, size, colour } = level().square
  state.world.query(position2D, shape2D, walker).updateEach(([at, look]) => {
    const [x, y] = isDown('pointer') ? [stick('pointer')[0] - at.x - size / 2, stick('pointer')[1] - at.y - size / 2] : stick('move')
    const pace = isDown('pointer') ? Math.min(speed, Math.hypot(x, y)) / (Math.hypot(x, y) || 1) : speed
    at.x = Math.min(Math.max(at.x + x * pace, 0), 640 - size)
    at.y = Math.min(Math.max(at.y + y * pace, 0), 360 - size)
    Object.assign(look, { width: size, height: size, color: colour })
  })
}
/** Every tick: a star the square touches is caught. With every star caught, they all come back. */
function catchStars(state: State<Stars>): void {
  const [me, size] = [state.world.queryFirst(walker, position2D)?.get(position2D), level().square.size]
  state.world.query(star, position2D).forEach((entity) => {
    const [{ spot }, at] = [entity.get(star) ?? { spot: -1 }, entity.get(position2D) ?? { x: -99, y: -99 }]
    if (!me || at.x < me.x - 12 || at.x > me.x + size + 12 || at.y < me.y - 12 || at.y > me.y + size + 12) return
    entity.destroy()
    state.store.setKey('caught', [...state.game.caught, spot])
  })
  void (state.world.query(star).length === 0 ? placeStars(state) : showCount(state))
}
/** Once after the file changed (never inside a step): the square stays, caught stars stay caught, the rest match it. */
const reload = (state: State<Stars>): void => void (state.world.query(star).forEach((entity) => entity.destroy()), placeStars(state))
const game: Game<Stars> = {
  init: () => ({ caught: [], starsShown: '' }), update: (state) => state, draw: () => clear2D(level().sky),
  systems: { start: [set('spawn', [spawn, placeStars])], reload: [set('fit-the-change', [reload])], update: [set('play', [walk, catchStars])], draw: [drawSet2D] },
}
const page = openPage()
const { changeContent } = startGame(game, { root: page.game })
page.openPane(changeContent)
