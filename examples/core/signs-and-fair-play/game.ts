import {
  type Game, type PlacesFile, type Signs, content, createSigns, hint, pickTarget, popup,
  updateSigns, wasPressed,
} from '@automataframework/core'
import { walk } from '../shared/walk.ts'

export const things = [
  { id: 1, name: 'crate', position2D: { x: 533, y: 0 } },
  { id: 2, name: 'barrel', position2D: { x: 595, y: 0 } },
]
export type Path = {
  x: number
  facing: number
  signs: Signs
  gems: string
  target: ReturnType<typeof pickTarget>
  opened: number
}

export const makePath = (markerY: () => number): Game<Path> => ({
  init: () => ({
    x: 198, facing: 1, signs: createSigns(),
    gems: '0/3', target: { id: null, until: 0 }, opened: 0,
  }),
  update(state) {
    const path = { ...state.game }
    const x = walk(path.x)
    if (x !== path.x) path.facing = Math.sign(x - path.x)
    path.x = x
    const player = { x, y: 0 }
    updateSigns(state, path.signs, player, content<PlacesFile>('path').signs)
    const reach = 78
    path.target = pickTarget(state, path.target, player, { x: path.facing, y: 0 }, things, { reach, holdTicks: 12 })
    if (wasPressed('next')) {
      const other = things.find(thing => thing.id !== path.target.id && Math.abs(thing.position2D.x - x) <= reach)
      if (other) path.target = { id: other.id, until: state.tick + 90 }
    }
    const offered = things.find(thing => thing.id === path.target.id)
    if (offered) {
      hint({ thing: offered.name, label: 'use', at: { x: offered.position2D.x, y: markerY() } })
      if (wasPressed('use')) {
        path.opened = offered.id
        popup(offered.id === 1 ? 'foundCrate' : 'foundBarrel')
      }
    }
    state.game = path
    return state
  },
})
