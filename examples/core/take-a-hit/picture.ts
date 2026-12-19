import type { State } from '@automataframework/core'
import type { Yard } from './game.ts'
import { drawRect2D } from '@automataframework/2d'
import { isDead } from '@automataframework/core'
import { figure, landscape, triangle } from '../shared/picture.ts'

export function draw({ game: { life } }: State<Yard>, x: number, y: number) {
  const { left, right } = landscape('#33473a', '#3e5a46', 220)
  const wood = '#6d5a43'
  for (let x = Math.floor(left / 42) * 42; x < right; x += 42) drawRect2D(x + 10, 144, 10, 86, wood)
  for (const y of [164, 198]) drawRect2D(left, y, right - left, 8, wood)
  triangle(446, 190, 25, 18, '#8b95a1')
  drawRect2D(420, 209, 52, 52, '#8b95a1')
  figure(x, y, 58, undefined, isDead(life))
}
