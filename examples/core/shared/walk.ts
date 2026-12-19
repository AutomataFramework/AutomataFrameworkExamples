import { isDown, stick } from '@automataframework/core'

/** Hold the pointer to walk to it. A stick or the four movement keys also works. */
export function walk(x: number) {
  const distance = isDown('pointer') ? stick('pointer')[0] - x : stick('move')[0] * 4
  return Math.max(24, Math.min(616, x + Math.max(-4, Math.min(4, distance))))
}
