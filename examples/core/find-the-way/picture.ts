import type { State } from '@automataframework/core'
import type { Delivery } from './game.ts'
import { clear2D, drawCircle2D, drawRect2D, view2D } from '@automataframework/2d'
import { type PathsFile, type Vector2D, content } from '@automataframework/core'
import { figure, label } from '../shared/picture.ts'
import { gateX, mapFor } from './game.ts'
import english from './messages/en.json' with { type: 'json' }
import spanish from './messages/es.json' with { type: 'json' }

function grid(left: number) {
  const { rows } = content<PathsFile>('grid').grid!
  rows.forEach((line, row) => [...line].forEach((cell, column) => {
    drawRect2D(left + column * 30, 70 + row * 30, 29, 29, cell === '#' ? '#56606b' : '#3a4651')
  }))
  for (const [x, colour, name] of [[left + 75, '#3e5a46', 'H'], [left + 495, '#8a6a3a', 'M']] as const) {
    drawRect2D(x - 13, 132, 26, 26, colour)
    label(name, x, 133)
  }
}

function graph(words: typeof english, left: number) {
  const { edges, places } = content<PathsFile>('graph').graph!
  const position = (name: string) => places.find(place => place.id === name)!.position2D
  for (const edge of edges) {
    const from = position(edge.from)
    const to = position(edge.to)
    drawRect2D(left - 2 + Math.min(from.x, to.x), 68 + Math.min(from.y, to.y),
      Math.abs(to.x - from.x) + 4, Math.abs(to.y - from.y) + 4, '#c9d1d9')
    const x = left + from.x * 0.38 + to.x * 0.62
    const y = 70 + from.y * 0.38 + to.y * 0.62
    drawCircle2D(x, y, 13, '#14141c')
    label(String(edge.cost), x, y - 11, 16)
  }
  for (const { id, position2D: { x, y } } of places) {
    drawCircle2D(x + left, y + 70, 16, '#fff')
    drawCircle2D(x + left, y + 70, 13, '#3e5a46')
    label(words[id as keyof typeof words], x + left, y + (y < 100 ? 26 : 90), 17)
  }
}

function dots(from: Vector2D, to: Vector2D, spacing: number, left: number) {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  for (let distance = spacing; distance <= length; distance += spacing) {
    const share = distance / length
    drawCircle2D(left + from.x + share * (to.x - from.x), 70 + from.y + share * (to.y - from.y), 4, '#ffd23f')
  }
}

export function draw({ game: delivery }: State<Delivery>) {
  const words = document.documentElement.lang === 'es' ? spanish : english
  clear2D('#26313a')
  const { map, walk, blockers, position2D, x } = delivery
  const onGrid = map === 'grid'
  // The second touch button sits over the southeast corner on a sideways phone.
  const left = view2D().left < -160 && navigator.maxTouchPoints ? -70 : 20
  if (onGrid) grid(left)
  else graph(words, left)
  label(words[map], left + 300, 318, 18)
  const gate = gateX[map] + left - 20
  const y = onGrid ? 175 : 132
  drawRect2D(gate - 10, y - 14, 20, 28, blockers.closed['gate'] ? '#d1242f' : '#298650')
  if (blockers.closed['gate']) drawRect2D(gate - 2, y - 14, 4, 28, '#fff')
  else drawRect2D(gate - 10, y - 2, 20, 4, '#fff')
  const points = mapFor(map).positions2D
  for (let index = walk.index + 1; index < walk.places.length; index++)
    dots(points[walk.places[index - 1]!]!, points[walk.places[index]!]!, onGrid ? 30 : 24, left)
  figure(x + left - 20, y - 8, 28)
  figure(position2D.x + left, position2D.y + 62, 28, '#c2410c')
}
