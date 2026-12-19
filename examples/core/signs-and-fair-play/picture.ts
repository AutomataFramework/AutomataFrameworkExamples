import type { Vector2D } from '@automataframework/core'
import type { State } from '@automataframework/core'
import type { Path } from './game.ts'
import { drawCircle2D, drawRect2D } from '@automataframework/2d'
import { type PlacesFile, content } from '@automataframework/core'
import { coarsePointer, figure, landscape } from '../shared/picture.ts'
import { things } from './game.ts'
import './path.css'

const radius = 31
let targetY = 232
let pixels = 1
// The shell draws a 28px marker. Leave 4px above the dots at every zoom.
export const markerY = () => targetY - radius - 2 - 18 / pixels

export function draw({ game: path }: State<Path>, gems: Vector2D[]) {
  const { left, right } = landscape('#3b5140', '#3b5140', 220)
  // Keep the target rings above Next when the buttons share the path on a short phone.
  const lift = left < -160 && coarsePointer() ? 36 : 0
  targetY = 232 - lift
  pixels = window.innerWidth / (right - left)
  for (let x = left; x < right; x += 5) drawRect2D(x, 205 - lift - 10 * Math.sin(x / 100), 5, 76, '#9c8a6a')
  for (const { position2D: { x } } of content<PlacesFile>('path').signs) {
    drawRect2D(x - 3, 150, 6, 64 - lift, '#6d5a43')
    drawRect2D(x - 30, 134, 60, 32, '#c9a86a')
    drawRect2D(x - 21, 144, 42, 3, '#6d5a43')
    drawRect2D(x - 21, 153, 28, 3, '#6d5a43')
  }
  for (const { x, y } of gems) {
    for (let row = -12; row <= 12; row++) {
      const half = 10 - Math.abs(row) * 0.75
      drawRect2D(x - half, 222 - lift + y + row, half * 2, 1, '#b8efff')
      if (half > 2) drawRect2D(x - half + 2, 222 - lift + y + row, half * 2 - 4, 1, '#339eee')
    }
  }
  for (const { id, position2D: { x } } of things) {
    if (path.target.id === id) for (let angle = 0; angle < 6.28; angle += Math.PI / 16)
      drawCircle2D(x + radius * Math.cos(angle), targetY + radius * Math.sin(angle), 2, '#fff')
    drawRect2D(x - 17, targetY - 15, 34, 31, id === 1 ? '#a0703c' : '#785031')
    drawRect2D(x - 19, targetY - (path.opened === id ? 27 : 17), 38, 6, '#d0ae78')
    if (id === 2) drawRect2D(x - 18, targetY + 6, 36, 5, '#9eaab2')
  }
  figure(path.x, 228 - lift)
  drawCircle2D(path.x + path.facing * 9, 210 - lift, 2.5, '#282639')
}
