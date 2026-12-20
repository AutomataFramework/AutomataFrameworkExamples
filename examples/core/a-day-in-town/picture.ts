import type { State } from '@automataframework/core'
import type { Town } from './game.ts'
import { drawCircle2D, drawRect2D, view2D } from '@automataframework/2d'
import { flagOf } from '@automataframework/core'
import { caption } from '../shared/caption.ts'
import { figure, label, landscape, triangle } from '../shared/picture.ts'
import { places } from './game.ts'
import english from './messages/en.json' with { type: 'json' }
import spanish from './messages/es.json' with { type: 'json' }

const showGoal = caption('goal')
const showBaker = caption('speaker')

function house(base: number, x: number, width: number, height: number, wall: string, roof: string) {
  drawRect2D(x - width / 2, base - height, width, height, wall)
  drawRect2D(x - width / 2, base - 8, width, 8, '#42352b')
  triangle(x, base - height - 42, width + 12, 42, roof)
  drawRect2D(x - 13, base - height / 2, 26, height / 2, '#2a211b')
}

export function draw({ game: town, tick }: State<Town>) {
  const words = document.documentElement.lang === 'es' ? spanish : english
  const sleeping = town.activity === 'sleep'
  const short = view2D().left < -160
  const base = short ? 198 : 244
  landscape(sleeping ? '#31384a' : '#364b33', '#443629', base)
  const gold = '#ffdc61'
  const choice = town.goal === 'help'
  const bakery = town.goal === 'bread' || choice
  house(base, places.miller, 100, 78, choice ? gold : '#c9b79c', '#8a3b2e')
  house(base, 324, 132, 96, bakery ? gold : '#e0c9a6', '#5a4632')
  house(base, places.festival, 94, 74, town.goal === 'festival' ? gold : '#b8c0ca', '#3f5568')
  label(words.bakery, 324, base - 72, 20, '#352819')
  label(words.mill, places.miller, base - 58, 21, '#352819')
  label(words.fair, places.festival, base - 56, 21, '#352819')
  if (town.goal === 'finished') {
    for (let i = -4; i <= 4; i++) {
      drawCircle2D(555 + i * 11, base - 76 - i * i, 5, i % 2 ? gold : '#ff7799')
    }
  }
  drawRect2D(264, base - 29, 48, 24, '#78452b')
  drawRect2D(260, base - 33, 56, 6, '#492918')
  drawCircle2D(278, base - 41, 9, '#ef9c35')
  drawCircle2D(296, base - 41, 9, '#ef9c35')
  drawRect2D(278, base - 50, 18, 18, '#ef9c35')
  for (const x of [278, 286, 294]) drawRect2D(x, base - 50, 4, 9, '#fff2b7')

  const remembers = flagOf(town.memory, 'unpaid') && town.day > Number(town.memory.qualities['takenOn'])
  showBaker(words.speaker, remembers ? words.memory : words[town.activity])
  figure(town.bakerX, base - 29, 40, '#c2410c', sleeping)
  if (!sleeping) drawRect2D(town.bakerX - 8, base - 26, 16, 17, '#fff9ea')
  const fed = flagOf(town.memory, 'goal.cat.done')
  label(words.pet, places.cat, base - 73, 22)
  if (town.goal !== 'bread' && !fed) {
    drawCircle2D(places.cat, base - 30, 26, '#abe1b9')
    drawCircle2D(places.cat, base - 30, 23, '#364b33')
  }
  drawRect2D(448, base - 32, 28, 14, '#c3b8aa')
  drawCircle2D(476, base - 35, 8, '#c3b8aa')
  triangle(480, base - 47, 7, 10, '#c3b8aa')
  if (fed) drawCircle2D(491, base - 23, 6, gold)
  const playerY = base + (short ? 23 : 33)
  figure(town.x, playerY, short ? 32 : 50)
  drawRect2D(town.x - 19, playerY + (short ? 20 : 30), 38, 4, '#73e6ff')
  drawRect2D(town.x - 12, playerY - 2, 24, 5, '#73e6ff')
  // Shell popups wait for hints to disappear on short screens. Use the goal row for immediate feedback.
  const confirmation = tick < town.confirmUntil && (choice || town.goal === 'finished')
  const title = confirmation ? (choice ? words.bought : words.done) : words.goal
  showGoal(title, words[town.goal], confirmation)
}
