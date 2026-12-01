// The game itself, as an Update Method the framework's Game Loop (`run`) calls: move the square, count each fresh
// press of "add". `update` is pure; the other players' squares are only read when drawing.
import { clear, drawRect } from '@automataframework/2d'
import type { Game } from '@automataframework/core'
import { FIELD, type Spot } from '../../../../../servers/test-room/protocol.ts'

export type Play = { x: number; y: number; count: number; addWasDown: boolean }

const SPEED = 2
const clamp = (value: number, most: number): number => Math.min(most, Math.max(0, value))

export function makeGame(startCount: number, others: () => Spot[]): Game<Play> {
  return {
    init: () => ({ x: 152, y: 82, count: startCount, addWasDown: false }),
    update(state, inputs) {
      const me = inputs[0]
      const [dx, dy] = me?.sticks['move'] ?? [0, 0]
      const play = state.game
      play.x = clamp(play.x + dx * SPEED, FIELD.width - FIELD.square)
      play.y = clamp(play.y + dy * SPEED, FIELD.height - FIELD.square)
      const addDown = me?.down.includes('add') === true
      if (addDown && !play.addWasDown) play.count++
      play.addWasDown = addDown
      return state
    },
    draw(state) {
      clear('#1d2b53')
      for (const other of others()) drawRect(other.x, other.y, FIELD.square, FIELD.square, '#29adff')
      drawRect(state.game.x, state.game.y, FIELD.square, FIELD.square, '#ffec27')
    },
  }
}
