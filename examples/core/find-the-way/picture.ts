import type { State } from '@automataframework/core'
import type { Delivery } from './game.ts'
import { clear2D, drawCircle2D, drawRect2D, view2D } from '@automataframework/2d'
import { type PathsFile, type Vector2D, content } from '@automataframework/core'
import { caption, figure, label } from '../shared/picture.ts'
import { gateX, gateY, mapFor } from './game.ts'
import english from './messages/en.json' with { type: 'json' }
import spanish from './messages/es.json' with { type: 'json' }

const top = 90
type Across = (x: number) => number

function grid(across: Across) {
  const { rows } = content<PathsFile>('grid').grid!
  const width = across(30) - across(0)
  rows.forEach((line, row) => [...line].forEach((cell, column) => {
    drawRect2D(across(column * 30), top + row * 30, width - 1, 29, cell === '#' ? '#56606b' : '#3a4651')
  }))
  for (const [x, colour, name] of [[across(75), '#3e5a46', 'H'], [across(495), '#8a6a3a', 'M']] as const) {
    drawRect2D(x - 13, top + 62, 26, 26, colour)
    label(name, x, top + 60, 23)
  }
}

function graph(words: typeof english, across: Across) {
  const { edges, places } = content<PathsFile>('graph').graph!
  const position = (name: string) => {
    const { x, y } = places.find(place => place.id === name)!.position2D
    return { x: across(x), y }
  }
  for (const edge of edges) {
    const from = position(edge.from)
    const to = position(edge.to)
    drawRect2D(Math.min(from.x, to.x) - 2, top - 2 + Math.min(from.y, to.y),
      Math.abs(to.x - from.x) + 4, Math.abs(to.y - from.y) + 4, '#c9d1d9')
    const x = from.x * 0.38 + to.x * 0.62
    const y = top + from.y * 0.38 + to.y * 0.62
    drawCircle2D(x, y, 13, '#14141c')
    label(String(edge.cost), x, y - 14, 22)
  }
  for (const { id, position2D: { x, y } } of places) {
    drawCircle2D(across(x), y + top, 16, '#fff')
    drawCircle2D(across(x), y + top, 13, '#3e5a46')
    label(words[id as keyof typeof words], across(x), y + top + (y < 100 ? -48 : 18), 23)
  }
}

function dots(from: Vector2D, to: Vector2D, spacing: number, across: Across) {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  for (let distance = spacing; distance <= length; distance += spacing) {
    const share = distance / length
    drawCircle2D(across(from.x + share * (to.x - from.x)), top + from.y + share * (to.y - from.y), 4, '#ffd23f')
  }
}

export function draw({ game: delivery }: State<Delivery>) {
  const words = document.documentElement.lang === 'es' ? spanish : english
  clear2D('#26313a')
  const { map, walk, blockers, position2D, x } = delivery
  const onGrid = map === 'grid'
  const gate = gateX[map]
  // On sideways phones keep the route clear of Use and the gate under its marker.
  const scale = view2D().left < -160 && navigator.maxTouchPoints ? 2 / 3 : 1
  const across = (column: number) => gate + (column + 20 - gate) * scale
  if (onGrid) grid(across)
  else graph(words, across)
  caption(words.map, words[map], 420, 24)
  const y = gateY[map]
  drawRect2D(gate - 10, y - 14, 20, 28, blockers.closed['gate'] ? '#d1242f' : '#298650')
  if (blockers.closed['gate']) drawRect2D(gate - 2, y - 14, 4, 28, '#fff')
  else drawRect2D(gate - 10, y - 2, 20, 4, '#fff')
  const points = mapFor(map).positions2D
  for (let index = walk.index + 1; index < walk.places.length; index++)
    dots(points[walk.places[index - 1]!]!, points[walk.places[index]!]!, onGrid ? 30 : 24, across)
  figure(across(x - 20), y - 8, 28)
  figure(across(position2D.x), position2D.y + top - 8, 28, '#c2410c')
}
