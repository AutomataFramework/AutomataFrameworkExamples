import { type Game, type Vector2D, position2D, pullPickup2D, set, trait } from '@automataframework/core'
import { startGame } from '@automataframework/shell'
import { makePath, type Path } from './game.ts'
import { draw, markerY } from './picture.ts'

const gem = trait('gem')
export const game: Game<Path> = {
  ...makePath(markerY),
  systems: {
    start: [set('scatter', [state => {
      for (const x of [271, 354, 429]) state.world.spawn(gem, position2D({ x, y: 24 }))
    }])],
    late: [set('collect', [state => {
      const player = { x: state.game.x, y: 0 }
      state.world.query(position2D, gem).updateEach(([at], entity) => {
        if (pullPickup2D(at, player, { pullReach: 68, takeReach: 10, speed: 6 }) === 'taken') entity.destroy()
      })
      state.store.setKey('gems', `${3 - state.world.query(gem).length}/3`)
    }])],
  },
  draw(state) {
    const gems: Vector2D[] = []
    state.world.query(position2D, gem).readEach(([at]) => gems.push(at))
    draw(state, gems)
  },
}
startGame(game)
