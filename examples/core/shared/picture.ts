import { clear2D, drawCircle2D, drawRect2D, drawText2D, view2D } from '@automataframework/2d'

const pointer = globalThis.matchMedia?.('(pointer: coarse)')
export const coarsePointer = () => pointer?.matches ?? false

// Keep the action in the same 640 by 360 coordinates as pointer input.
// Continue the scenery into the extra space above, below and beside it.
export function landscape(sky: string, ground: string, horizon: number) {
  const view = view2D()
  clear2D(sky)
  drawRect2D(view.left, horizon, view.right - view.left, view.bottom - horizon, ground)
  return view
}

export function figure(x: number, y: number, size = 50, colour = '#2f5bff', lying = false) {
  const radius = size * 0.3
  const feet = y + size * 0.6
  drawRect2D(x - radius * 1.4, feet, radius * 2.8, size * 0.08, '#0005')
  if (lying) {
    drawRect2D(x - size * 0.8, feet - 2 * radius, size * 1.2, 2 * radius, colour)
    drawCircle2D(x + radius * 2, feet - radius, radius, '#f2d4b6')
    return
  }
  drawCircle2D(x, y + radius, radius, colour)
  drawRect2D(x - radius, y, radius * 2, radius, colour)
  drawCircle2D(x, y - size * 0.35, radius, '#f2d4b6')
}

export function label(words: string, x: number, y: number, size = 18, color = '#ffffff') {
  drawText2D(words, x, y, { align: 'center', size, color })
}

export function triangle(x: number, y: number, width: number, height: number, colour: string) {
  for (let row = 0; row < height; row += 2) {
    const half = (row + 2) / height * width / 2
    drawRect2D(x - half, y + row, 2 * half, 2, colour)
  }
}
