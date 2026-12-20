import type { State } from '@automataframework/core'
import type { Rooms } from './game.ts'
import { drawCircle2D, drawRect2D } from '@automataframework/2d'
import { type PlacesFile, content, isDead } from '@automataframework/core'
import { figure, landscape, triangle } from '../shared/picture.ts'
import { trap } from './game.ts'

export function draw({ game: { levels, life } }: State<Rooms>, at: { x: number; y: number }) {
  const hall = levels.now === 'hall'
  const { left, right, bottom } = landscape(hall ? '#3a3f52' : '#4a3d33', hall ? '#2d3142' : '#3a2f27', 230)
  for (let tile = Math.floor(left / 48) * 48; tile < right; tile += 48)
    drawRect2D(tile, 230, 2, bottom - 230, '#0002')
  const places = content<PlacesFile>(levels.now)
  const door = places.doors[0]!.position2D.x
  drawRect2D(door - 32, 120, 64, 110, '#c9a86a')
  drawRect2D(door - 28, 124, 56, 106, '#1c1f2a')
  drawCircle2D(door + 17, 177, 4, '#c9a86a')
  if (hall) {
    const lamp = places.checkpoints[0]!.position2D.x
    drawRect2D(lamp - 3, 132, 6, 98, '#8b95a1')
    drawCircle2D(lamp, 132, 32, '#ffd23f33')
    drawCircle2D(lamp, 132, 16, life.respawn.position2D.x === lamp ? '#70edac' : '#ffd23f')
    for (const offset of [-27, -9, 9, 27]) triangle(trap + offset, 208, 18, 22, '#b8c0ca')
  } else {
    drawRect2D(575, 147, 4, 83, '#b8c0ca')
    drawRect2D(579, 147, 36, 22, '#70edac')
  }
  figure(at.x, at.y, 50, undefined, isDead(life))
}
