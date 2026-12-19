import type { State } from '@automataframework/core'
import type { Delivery } from './game.ts'
import { clear2D, drawCircle2D, drawRect2D, view2D } from '@automataframework/2d'
import { type PathsFile, type Vector2D, content } from '@automataframework/core'
import { caption } from '../shared/caption.ts'
import { coarsePointer, figure, label } from '../shared/picture.ts'
import { gateX, gateY, mapFor } from './game.ts'
import { type Layout, layout } from './layout.ts'
import english from './messages/en.json' with { type: 'json' }
import spanish from './messages/es.json' with { type: 'json' }

const showMap = caption('map')

const gateHalfHeight = 14
let pixels = 1
// Keep the marker 4px outside the gate, below it on the graph to leave the names clear.
export const markerY = (map: Delivery['map']) =>
  gateY[map] + (map === 'grid' ? -1 : 1) * (gateHalfHeight + 18 / pixels)

function grid(words: typeof english, { across, down }: Layout, route: () => void) {
  const { rows } = content<PathsFile>('grid').grid!
  const width = across(30) - across(0)
  const height = down(30) - down(0)
  rows.forEach((line, row) => [...line].forEach((cell, column) => {
    drawRect2D(across(column * 30), down(row * 30), width - 1, height - 1, cell === '#' ? '#56606b' : '#3a4651')
  }))
  route()
  for (const [x, colour, name] of [[across(75), '#3e5a46', words.home], [across(495), '#8a6a3a', words.market]] as const) {
    drawRect2D(x - width / 2 + 1, down(60) + 1, width - 2, height - 2, colour)
    label(name.charAt(0), x, down(75) - 15, 23)
  }
}

function graph(words: typeof english, { across, down }: Layout, route: () => void) {
  const { edges, places } = content<PathsFile>('graph').graph!
  const position = (name: string) => {
    const { x, y } = places.find(place => place.id === name)!.position2D
    return { x: across(x), y: down(y) }
  }
  const links = edges.map(edge => ({ from: position(edge.from), to: position(edge.to), cost: edge.cost }))
  for (const { from, to } of links) {
    drawRect2D(Math.min(from.x, to.x) - 2, Math.min(from.y, to.y) - 2,
      Math.abs(to.x - from.x) + 4, Math.abs(to.y - from.y) + 4, '#c9d1d9')
  }
  route()
  for (const { from, to, cost } of links) {
    // Put costs beside each road so the courier never walks over the number.
    const vertical = from.x === to.x
    const x = from.x * 0.38 + to.x * 0.62 + (vertical ? -29 : 0)
    const y = from.y * 0.38 + to.y * 0.62 + (vertical ? 0 : 29)
    drawCircle2D(x, y, 13, '#14141c')
    label(String(cost), x, y - 14, 22)
  }
  for (const { id, position2D: { x, y } } of places) {
    drawCircle2D(across(x), down(y), 16, '#fff')
    drawCircle2D(across(x), down(y), 13, '#3e5a46')
    label(words[id as keyof typeof words], across(x), down(y) + (y < 100 ? -48 : 18), 23)
  }
}

function dots(from: Vector2D, to: Vector2D, spacing: number, { across, down }: Layout) {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  for (let distance = spacing; distance <= length; distance += spacing) {
    const share = distance / length
    drawCircle2D(across(from.x + share * (to.x - from.x)), down(from.y + share * (to.y - from.y)), 4, '#ffd23f')
  }
}

export function draw({ game: delivery }: State<Delivery>) {
  const words = document.documentElement.lang === 'es' ? spanish : english
  clear2D('#26313a')
  const { map, walk, blockers, position2D, x } = delivery
  const onGrid = map === 'grid'
  const gate = gateX[map]
  // The canvas inherits the live safe-area inset, zero when the controls strip covers the bottom.
  const canvasStyle = getComputedStyle(document.querySelector('canvas')!)
  const safeBottom = parseFloat(canvasStyle.getPropertyValue('--safe-bottom')) || 0
  const view = view2D()
  pixels = window.innerWidth / (view.right - view.left)
  const frame = layout(map, view, window.innerWidth, coarsePointer(), safeBottom)
  // Place dots above the roads but behind the initials and travel costs.
  const route = () => {
    const points = mapFor(map).positions2D
    for (let index = walk.index + 1; index < walk.places.length; index++)
      dots(points[walk.places[index - 1]!]!, points[walk.places[index]!]!, onGrid ? 30 : 24, frame)
  }
  if (onGrid) grid(words, frame, route)
  else graph(words, frame, route)
  showMap(words.map, words[map])
  const y = gateY[map]
  drawRect2D(gate - 10, y - gateHalfHeight, 20, gateHalfHeight * 2, blockers.closed['gate'] ? '#d1242f' : '#298650')
  if (blockers.closed['gate']) drawRect2D(gate - 2, y - gateHalfHeight, 4, gateHalfHeight * 2, '#fff')
  else drawRect2D(gate - 10, y - 2, 20, 4, '#fff')
  // The pointer and gatekeeper already share the gate's world coordinates. Only
  // the courier and its route use map coordinates, which may be compressed.
  figure(x, y - 8, 28)
  figure(frame.across(position2D.x), frame.down(position2D.y) - 8, 28, '#c2410c')
}
