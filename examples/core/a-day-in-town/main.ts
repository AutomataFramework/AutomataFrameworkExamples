import { type Game, position2D, set, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { game as town, type Town, places } from './game.ts'
import { draw } from './picture.ts'

const baker = trait('baker')
export const game: Game<Town> = {
  ...town,
  systems: {
    start: [set('open', [state => {
      state.world.spawn(baker, position2D({ x: places.baker, y: 249 }))
    }])],
    late: [set('greet', [state => {
      state.world.query(position2D, baker).updateEach(([at]) => {
        const destination = state.game.activity === 'chat' ? places.baker + 28 : places.baker
        at.x += Math.sign(destination - at.x)
        state.store.setKey('bakerX', at.x)
      })
    }])],
  },
  draw,
}
startGame(game)
