import { describe, expect, test } from 'bun:test'
import { spotFrom } from '../../../servers/test-room/protocol.ts'

describe('a spot from a message', () => {
  test('anything that is not two finite numbers is no spot', () => {
    for (const value of [null, 'a', { x: 1 }, { x: Number.NaN, y: 0 }, { x: Number.POSITIVE_INFINITY, y: 0 }, { x: '1', y: 2 }])
      expect(spotFrom(value)).toBeNull()
  })

  test('a spot outside the field is clamped into it, and one inside is kept', () => {
    expect(spotFrom({ x: -5, y: 999 })).toEqual({ x: 0, y: 164 })
    expect(spotFrom({ x: 304, y: 164 })).toEqual({ x: 304, y: 164 })
    expect(spotFrom({ x: 10, y: 20, extra: 'ignored' })).toEqual({ x: 10, y: 20 })
  })
})
