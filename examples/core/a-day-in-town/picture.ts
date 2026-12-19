import type { State } from '@automataframework/core'
import type { Town } from './game.ts'
import { drawCircle2D, drawRect2D } from '@automataframework/2d'
import { flagOf } from '@automataframework/core'
import { figure, label, landscape, triangle } from '../shared/picture.ts'
import { places } from './game.ts'
import english from './messages/en.json' with { type: 'json' }
import spanish from './messages/es.json' with { type: 'json' }

function house(x: number, width: number, height: number, wall: string, roof: string) {
  drawRect2D(x - width / 2, 244 - height, width, height, wall)
  triangle(x, 244 - height - 42, width + 12, 42, roof)
  drawRect2D(x - 13, 244 - height / 2, 26, height / 2, '#2a211b')
}

export function draw({ game: town }: State<Town>) {
  const words = document.documentElement.lang === 'es' ? spanish : english
  const sleeping = town.activity === 'sleep'
  landscape(sleeping ? '#31384a' : '#556b4f', '#9c8a6a', 244)
  house(places.miller, 100, 78, '#c9b79c', '#8a3b2e')
  house(324, 132, 96, '#e0c9a6', '#5a4632')
  house(places.festival, 94, 74, '#b8c0ca', '#3f5568')
  label(words.bakery, 324, 157, 17, '#5a4632')
  label(words.miller, places.miller, 99, 14)
  label(words.festival, places.festival, 99, 14)
  const remembers = flagOf(town.memory, 'unpaid') && town.day > Number(town.memory.qualities['takenOn'])
  label(remembers ? words.memory : words[town.activity], 340, 78, 17)
  figure(town.bakerX, 249, 47, '#c2410c', sleeping)
  drawRect2D(448, 266, 28, 14, '#2a2a2a')
  drawCircle2D(476, 263, 8, '#2a2a2a')
  triangle(480, 251, 7, 10, '#2a2a2a')
  if (flagOf(town.memory, 'goal.cat.done')) drawCircle2D(491, 275, 6, '#ffcb71')
  figure(town.x, 265)
  drawRect2D(190, 304, 260, 36, '#282432')
  label(words[town.goal], 320, 309, 18)
}
