import { gateX, gateY } from './game.ts'

/** Fit the map around the gate, which stays under the shell's interaction marker. */
export function layout(map: 'grid' | 'graph', view: { left: number; right: number; bottom: number }, width: number, touch: boolean, safeBottom = 0) {
  const pixels = width / (view.right - view.left)
  // On a short screen put the map between the stick and Use. Else keep its bottom
  // clear of the stick (104px, inset 24px) including the graph's place names.
  const aboveStick = view.bottom - (safeBottom + 104 + 24 + 10) / pixels
  const short = touch && (view.left < -160 || aboveStick < 260)
  const right = short ? view.right - 240 / pixels : 620
  const bottom = touch && !short ? aboveStick : 360
  const gate = gateX[map]
  const row = gateY[map]
  const edge = map === 'grid' ? 620 : 580
  const horizontal = Math.max(0.45, Math.min(1, (right - gate) / (edge - gate)))
  // Allow for the 49px HUD and a 10px gap above the top wall.
  const aboveGate = short ? row - (59 / pixels + 360 - view.bottom) : 105
  // The label below the last node takes 46 world units even when the edges shorten.
  const vertical = map === 'grid'
    ? Math.max(0.45, Math.min(1, aboveGate / 105, (bottom - row) / (330 - row)))
    : Math.min(1, (bottom - 46 - row) / (292 - row))
  return {
    across: (column: number) => gate + (column + 20 - gate) * horizontal,
    down: (line: number) => row + (line + 90 - row) * vertical,
  }
}

export type Layout = ReturnType<typeof layout>
