import type { State } from '@automataframework/core'
import type { Town } from './game.ts'
import { drawCircle2D, drawRect2D } from '@automataframework/2d'
import { flagOf } from '@automataframework/core'
import { caption, figure, label, landscape, triangle } from '../shared/picture.ts'
import { goalReach, places } from './game.ts'
import english from './messages/en.json' with { type: 'json' }
import spanish from './messages/es.json' with { type: 'json' }

function house(x: number, width: number, height: number, wall: string, roof: string) {
  drawRect2D(x - width / 2, 244 - height, width, height, wall)
  drawRect2D(x - width / 2, 236, width, 8, '#42352b')
  triangle(x, 244 - height - 42, width + 12, 42, roof)
  drawRect2D(x - 13, 244 - height / 2, 26, height / 2, '#2a211b')
}

export function draw({ game: town }: State<Town>) {
  const words = document.documentElement.lang === 'es' ? spanish : english
  const sleeping = town.activity === 'sleep'
  const view = landscape(sleeping ? '#31384a' : '#364b33', '#443629', 244)
  house(places.miller, 100, 78, '#c9b79c', '#8a3b2e')
  house(324, 132, 96, '#e0c9a6', '#5a4632')
  house(places.festival, 94, 74, '#b8c0ca', '#3f5568')
  label(words.bakery, 324, 155, 23, '#352819')
  label(words.mill, places.miller, 94, 24)
  label(words.fair, places.festival, 94, 24)
  const remembers = flagOf(town.memory, 'unpaid') && town.day > Number(town.memory.qualities['takenOn'])
  caption(words.speaker, remembers ? words.memory : words[town.activity], 350, 42)
  figure(town.bakerX, 249, 47, '#c2410c', sleeping)
  drawRect2D(448, 266, 28, 14, '#c3b8aa')
  drawCircle2D(476, 263, 8, '#c3b8aa')
  triangle(480, 251, 7, 10, '#c3b8aa')
  if (flagOf(town.memory, 'goal.cat.done')) drawCircle2D(491, 275, 6, '#ffcb71')
  figure(town.x, 265)
  let goal: keyof typeof words = town.goal
  if (goal === 'help') {
    if (Math.abs(town.x - places.baker) <= goalReach) goal = 'baker'
    if (Math.abs(town.x - places.miller) <= goalReach) goal = 'miller'
  }
  // Leave the lower right of a sideways phone free for the action hint.
  const goalX = view.left < -160 && navigator.maxTouchPoints ? 150 : 320
  caption(words.goal, words[goal], goalX, 306)
}
