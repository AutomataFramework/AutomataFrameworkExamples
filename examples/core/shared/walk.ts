import { stick } from '@automataframework/core'

export function walk(x: number) {
  return Math.max(24, Math.min(616, x + stick('move')[0] * 4))
}
