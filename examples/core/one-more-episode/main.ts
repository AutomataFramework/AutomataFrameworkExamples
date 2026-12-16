import { clear2D, drawRect2D, drawSet2D, shape2D, view2D } from '@automataframework/2d'
import { type Game, type State, checkpoint, content, isDown, position2D, set, stick, trait, win } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { openPage } from './pane.ts'
import { breakIfAsked, editionKept } from './visitor.ts'
import { word } from './words.ts'
// A square collects stars, one episode at a time: Morning, then Night, then Winter (coming soon). The episodes and the
// editions are one content file, content/episodes.json; each episode's sky, ground and how many stars finish it are its
// own level file, read only when that episode is played. The stars carry into the next episode.
type Level = { sky: string; ground: string; stars: number }
type Episodes = { episode: string; stars: number; caught: number; episodeName: string } // stars: every episode's; caught: this one's
const [walker, star] = [trait('walker', { speed: 3 }), trait('star')]
const [size, width, height, ground] = [32, 640, 360, 280]
const spots = [{ x: 470, y: 160 }, { x: 250, y: 165 }, { x: 400, y: 230 }] // the star's, in turn: below the HUD at any text size
const levelOf = (state: State<Episodes>): Level => content<Level>(`${state.game.episode}-level`)
/** At the start of an episode: the square left of the middle (clear of a phone's touch stick), and the first star. */
function spawn(state: State<Episodes>): void {
  state.world.spawn(walker, position2D({ x: 260, y: ground - size - 8 }), shape2D({ kind: 'rect', width: size, height: size, color: '#ffe92e' }))
  state.world.spawn(star, position2D({ ...spots[0] ?? { x: 0, y: 0 } }), shape2D({ kind: 'circle', radius: 12, color: '#ff77a8' }))
}
/** Every tick: a finger or the mouse held on the picture pulls the square to it; else the "move" stick pushes it. */
function walk(state: State<Episodes>): void {
  state.world.query(walker, position2D).updateEach(([own, at]) => {
    const pointing = isDown('pointer')
    const [x, y] = pointing ? [stick('pointer')[0] - at.x - size / 2, stick('pointer')[1] - at.y - size / 2] : stick('move')
    const pace = pointing ? Math.min(own.speed, Math.hypot(x, y)) / (Math.hypot(x, y) || 1) : own.speed
    at.x = Math.min(Math.max(at.x + x * pace, 0), width - size)
    at.y = Math.min(Math.max(at.y + y * pace, 0), height - size)
  })
}
/** Every tick: a square on the star counts it and moves it on. Each star is a checkpoint; the episode's last one wins. */
function collect(state: State<Episodes>): void {
  const me = state.world.queryFirst(walker, position2D)?.get(position2D)
  state.world.query(position2D, star).updateEach(([at]) => {
    if (!me || Math.hypot(at.x - me.x - size / 2, at.y - me.y - size / 2) > size) return
    state.store.setKey('stars', state.game.stars + 1)
    state.store.setKey('caught', state.game.caught + 1)
    if (state.game.caught >= levelOf(state).stars) return win(state) // the shell shows the next-episode screen
    checkpoint() // the shell autosaves at the end of this step
    Object.assign(at, spots[state.game.caught % spots.length])
  })
}
/** The episode's name for the HUD, in the language picked: it changes only when the language does. */
const nameEpisode = (state: State<Episodes>): void => void (state.game.episodeName !== word(state.game.episode) && state.store.setKey('episodeName', word(state.game.episode)))
const game: Game<Episodes> = {
  // The shell says which episode starts, and what the one before handed on with `carry`.
  init: (start) => ({ episode: start.episode ?? 'morning', stars: (start.carried as { stars?: number } | undefined)?.stars ?? 0, caught: 0, episodeName: '' }),
  update: (state) => state,
  carry: (state) => ({ stars: state.game.stars }),
  draw(state) { // the sky, and the ground across all the screen shows (`view2D()`); the 2d draw system draws the things over them
    clear2D(levelOf(state).sky)
    const view = view2D()
    drawRect2D(view.left, ground, view.right - view.left, view.bottom - ground, levelOf(state).ground)
  },
  systems: { start: [set('spawn', [spawn])], update: [set('play', [walk, collect, nameEpisode])], draw: [drawSet2D] },
}
const [broke, edition] = [breakIfAsked(localStorage), editionKept(localStorage)] // the break first, before the game reads its saves
startGame(game, { ...openPage(edition, broke), edition }) // the game in its column, the controls strip under the pane
