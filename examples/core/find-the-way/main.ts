import { type Game, position2D, set, trait, wasPressed } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { type Delivery, gateY, keeperStart, makeDelivery } from './game.ts'
import { draw, markerY } from './picture.ts'
import { walk } from '../shared/walk.ts'

const keeper = trait('keeper')
export const game: Game<Delivery> = {
  ...makeDelivery(markerY),
  systems: {
    start: [set('place', [state => {
      state.world.spawn(keeper, position2D({ x: state.game.x, y: gateY.grid }))
    }])],
    update: [set('walk', [state => {
      state.world.query(position2D, keeper).updateEach(([at]) => {
        if (wasPressed('map')) {
          const map = state.game.map === 'graph' ? 'grid' : 'graph'
          at.x = keeperStart[map]
          at.y = gateY[map]
        }
        at.x = walk(at.x)
        state.store.setKey('x', at.x)
      })
    }])],
  },
  draw,
}
startGame(game)
