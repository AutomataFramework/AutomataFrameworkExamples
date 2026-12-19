import type { State } from '@automataframework/core'
import type { Town } from './game.ts'
import { drawCircle2D, drawRect2D, view2D } from '@automataframework/2d'
import { flagOf } from '@automataframework/core'
import { caption } from '../shared/caption.ts'
import { coarsePointer, figure, label, landscape, triangle } from '../shared/picture.ts'
import { goalReach, places } from './game.ts'
import english from './messages/en.json' with { type: 'json' }
import spanish from './messages/es.json' with { type: 'json' }

const showGoal = caption('goal')
const showBaker = caption('speaker')

function house(x: number, width: number, height: number, wall: string, roof: string) {
  drawRect2D(x - width / 2, 244 - height, width, height, wall)
  drawRect2D(x - width / 2, 236, width, 8, '#42352b')
  triangle(x, 244 - height - 42, width + 12, 42, roof)
  drawRect2D(x - 13, 244 - height / 2, 26, height / 2, '#2a211b')
}

export function draw({ game: town }: State<Town>) {
  const words = document.documentElement.lang === 'es' ? spanish : english
  const sleeping = town.activity === 'sleep'
  // On short touch screens keep feet above the 48px hint and its 8px bottom inset.
  const view = view2D()
  const pixels = window.innerWidth / (view.right - view.left)
  const feet = coarsePointer() && view.left < -160 ? view.bottom - (48 + 8 + 10) / pixels : 300
  const short = feet < 300
  landscape(sleeping ? '#31384a' : '#364b33', '#443629', Math.min(244, feet - 6))
  house(places.miller, 100, 78, '#c9b79c', '#8a3b2e')
  house(324, 132, 96, '#e0c9a6', '#5a4632')
  house(places.festival, 94, 74, '#b8c0ca', '#3f5568')
  label(words.bakery, 324, 172, short ? 21 : 23, '#352819')
  label(words.mill, places.miller, short ? 112 : 94, 24)
  label(words.fair, places.festival, short ? 112 : 94, 24)
  const remembers = flagOf(town.memory, 'unpaid') && town.day > Number(town.memory.qualities['takenOn'])
  showBaker(words.speaker, remembers ? words.memory : words[town.activity])
  figure(town.bakerX, short ? feet - 29 : 249, short ? 40 : 47, '#c2410c', sleeping)
  const cat = Math.min(266, feet - 16)
  drawRect2D(448, cat, 28, 14, '#c3b8aa')
  drawCircle2D(476, cat - 3, 8, '#c3b8aa')
  triangle(480, cat - 15, 7, 10, '#c3b8aa')
  if (flagOf(town.memory, 'goal.cat.done')) drawCircle2D(491, cat + 9, 6, '#ffcb71')
  figure(town.x, short ? feet - 27 : 265, short ? 40 : 50)
  let goal: keyof typeof words = town.goal
  if (goal === 'help') {
    if (Math.abs(town.x - places.baker) <= goalReach) goal = 'baker'
    if (Math.abs(town.x - places.miller) <= goalReach) goal = 'miller'
  }
  showGoal(words.goal, words[goal])
}
