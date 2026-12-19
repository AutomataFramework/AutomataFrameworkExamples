import { clear2D, drawCircle2D as circle, drawRect2D as rectangle, view2D } from '@automataframework/2d'
import type { Vector2D } from '@automataframework/core'
import { playerColours, softLook } from '@automataframework/shell'

const white = '#fffdf0'
const sky = '#1e2b55'

// Centre the race in the box even when the shell leaves room for a thumb below it.
export function drawSky(): number {
  const { left, right, top, bottom } = view2D()
  clear2D(sky)
  for (let x = Math.floor(left / 180) * 180; x < right; x += 180) {
    for (let y = Math.floor(top / 130) * 130; y < bottom; y += 130) {
      circle(x + 21, y + 12, 1.5, '#738dc4')
      circle(x + 69, y + 105, 1, '#a1b5ed')
      circle(x + 126, y + 40, 2, '#536696')
      rectangle(x + 44, y + 51, 2, 8, '#889dd2')
      rectangle(x + 41, y + 54, 8, 2, '#889dd2')
    }
  }
  return (top + bottom - 360) / 2 - 14
}

export function drawStar(at: Vector2D, tick: number, offset: number): void {
  const y = at.y + offset
  const glow = 35 + 4 * Math.sin(tick / 12)
  for (let radius = glow; radius > 10; radius -= 5) circle(at.x, y, radius, 'rgba(255,200,65,0.09)')
  for (let row = -26; row <= 26; row++) {
    const half = 1 + 24 * (1 - Math.abs(row) / 26) ** 2.6
    rectangle(at.x - half, y + row, 2 * half, 1, '#ffca39')
  }
  circle(at.x, y, 7, '#fff5ab')
}

// Draw the shell's four marks twice, leaving a pale rim around each silhouette.
export function drawFigure(at: Vector2D, place: number, offset: number): void {
  const mark = softLook.playerMarks[place]
  const x = at.x
  const y = at.y + offset
  function body(size: number, colour: string): void {
    if (mark === 'circle') return circle(x, y, size, colour)
    if (mark === 'square') return rectangle(x - size, y - size, 2 * size, 2 * size, colour)
    const radius = Math.round(size * 1.3)
    for (let row = -radius; row < radius; row++) {
      const half = mark === 'triangle' ? (radius + row) / 2 : radius - Math.abs(row)
      rectangle(x - half, y + row, 2 * half, 1, colour)
    }
  }
  body(23, white)
  body(19, playerColours.get()[place]!)
  for (const eye of [x - 5, x + 5]) {
    const middle = mark === 'triangle' ? y + 7 : y
    rectangle(eye - 2.5, middle - 4, 5, 9, white)
    rectangle(eye - 1.5, middle - 2, 3, 6, '#12182e')
  }
}
