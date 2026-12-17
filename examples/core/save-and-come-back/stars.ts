import { type State, random } from '@automataframework/core'

export const size = 32
export const picture = { width: 640, height: 360 }

/** Somewhere new for a star, picked with the game's own seeded dice, so a save keeps where the next one goes. */
export function somewhere(state: State<unknown>, square: { x: number; y: number }) {
  const centerX = square.x + size / 2
  const centerY = square.y + size / 2
  for (let attempt = 0; attempt < 16; attempt++) {
    const x = 20 + Math.floor(random(state) * (picture.width - 40))
    const y = 40 + Math.floor(random(state) * (picture.height - 60))
    if (Math.hypot(x - centerX, y - centerY) >= size * 3) return { x, y }
  }
  // The farther side is always at least 300 pixels away, even from the middle.
  return { x: centerX < picture.width / 2 ? picture.width - 20 : 20, y: picture.height / 2 }
}
