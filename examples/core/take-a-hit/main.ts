import { type Game, position2D, set, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { game as yard, type Yard } from './game.ts'
import { draw } from './picture.ts'

const trainee = trait('trainee')
export const game: Game<Yard> = {
  ...yard,
  systems: {
    start: [set('stand', [state => {
      state.world.spawn(trainee, position2D(state.game.life.respawn.position2D))
    }])],
    late: [set('health', [state => state.store.setKey('points', state.game.life.health.now)])],
  },
  draw(state) {
    state.world.query(position2D, trainee).readEach(([at]) => draw(state, at.x, at.y))
  },
}
startGame(game)
