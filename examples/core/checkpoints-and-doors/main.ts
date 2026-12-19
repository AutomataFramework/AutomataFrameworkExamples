import { type Game, position2D, set, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { game as rooms, type Rooms } from './game.ts'
import { draw } from './picture.ts'

const explorer = trait('explorer')
export const game: Game<Rooms> = {
  ...rooms,
  systems: {
    start: [set('enter', [state => {
      state.world.spawn(explorer, position2D({ x: state.game.x, y: 200 }))
    }])],
    late: [set('follow', [state => {
      state.world.query(position2D, explorer).updateEach(([at]) => { at.x = state.game.x })
      state.store.setKey('deaths', state.game.life.deaths)
    }])],
  },
  draw(state) {
    state.world.query(position2D, explorer).readEach(([at]) => draw(state, at))
  },
}
startGame(game)
