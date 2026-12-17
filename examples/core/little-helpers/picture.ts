import { clear2D, drawCircle2D as circle, drawRect2D as rectangle, view2D } from '@automataframework/2d'
import { type State, type Vector2D, position2D } from '@automataframework/core'
import { type Helpers, chest, ground, places, sign, spike, squareSize, star, walker } from './game.ts'

// Keep the scene centred in the whole box when the shell reserves thumb room on an upright screen.
// Only the artwork and hint coordinates use this offset. Movement and saved positions stay in game units.
let offset = 0
export const pictureY = (y: number) => y + offset
const drawRect2D = (x: number, y: number, width: number, height: number, colour: string) =>
  rectangle(x, pictureY(y), width, height, colour)
const drawCircle2D = (x: number, y: number, radius: number, colour: string) => circle(x, pictureY(y), radius, colour)

const colours = {
  sky: '#1e2b55',
  ground: '#2f8f5b',
  square: '#ffe92e',
  hurt: '#ff8a80',
  wood: '#a8642a',
  lid: '#c47a35',
  edge: '#5c3310',
  board: '#e8d9b0',
  lit: '#fff27a',
  spike: '#dfe5ee',
  star: '#ff9f43',
}
const edge = 3

/** Fills the shape with corners `points`, a row of half a pixel at a time (2D has rectangles, circles and lines). */
function fillShape2D(points: readonly Vector2D[], colour: string): void {
  const heights = points.map((point) => point.y)
  const bottom = Math.max(...heights)
  for (let y = Math.min(...heights); y < bottom; y += 0.5) {
    const middle = y + 0.25
    const crossings: number[] = []
    for (const [index, one] of points.entries()) {
      const two = points[(index + 1) % points.length] as Vector2D
      if ((one.y <= middle && two.y > middle) || (two.y <= middle && one.y > middle))
        crossings.push(one.x + ((middle - one.y) / (two.y - one.y)) * (two.x - one.x))
    }
    crossings.sort((left, right) => left - right)
    for (let at = 0; at + 1 < crossings.length; at += 2) {
      const [from, to] = [crossings[at] as number, crossings[at + 1] as number]
      drawRect2D(from, y, to - from, 0.5, colour)
    }
  }
}

/** A chest lid with rounded top corners. */
function topRounded(x: number, y: number, width: number, height: number, radius: number, colour: string): void {
  drawCircle2D(x + radius, y + radius, radius, colour)
  drawCircle2D(x + width - radius, y + radius, radius, colour)
  drawRect2D(x + radius, y, width - 2 * radius, height, colour)
  drawRect2D(x, y + radius, width, height - radius, colour)
}

/** The chest: a wooden box, its lid shut, or turned back 70 degrees on its back edge once it is open. */
function drawChest(open: boolean): void {
  const [width, height, lidHeight] = [47, 36, 18]
  const left = places.chest - width / 2
  const top = ground - height
  const box = (): void => {
    drawRect2D(left, top, width, height, colours.edge)
    drawRect2D(left + edge, top + edge, width - 2 * edge, height - 2 * edge, colours.wood)
  }
  const lidLeft = left - edge
  if (!open) {
    // The lid first, so the box's top edge is drawn over the lid's rounded corners.
    topRounded(lidLeft, top - lidHeight, width + 2 * edge, lidHeight, 11, colours.edge)
    topRounded(lidLeft + edge, top - lidHeight + edge, width, lidHeight - edge, 8, colours.lid)
    return box()
  }
  box()
  // Turned 70 degrees back on its bottom left corner: a cosine and a sine, worked out once.
  const [cosine, sine] = [0.342, -0.94]
  const turned = (x: number, y: number): Vector2D => ({ x: lidLeft + x * cosine - y * sine, y: top + x * sine + y * cosine })
  const lidWidth = width + 2 * edge
  fillShape2D([turned(0, 0), turned(lidWidth, 0), turned(lidWidth, -lidHeight), turned(0, -lidHeight)], colours.edge)
  fillShape2D(
    [turned(edge, -edge), turned(lidWidth - edge, -edge), turned(lidWidth - edge, -lidHeight + edge), turned(edge, -lidHeight + edge)],
    colours.lid,
  )
}

/**
 * The sign: a post, and a board on top of it shaped as an arrow. Turned, the arrow points the other way; read, the
 * board is lit for good.
 */
function drawSign(x: number, { read, turned }: { read: boolean; turned: boolean }): void {
  const way = turned ? -1 : 1
  const [top, high] = [ground - 50, 25]
  const arrow = (grow: number): Vector2D[] => [
    { x: x - way * (21 + grow), y: top - grow },
    { x: x + way * (13 + grow), y: top - grow },
    { x: x + way * (25 + grow * 1.5), y: top + high / 2 },
    { x: x + way * (13 + grow), y: top + high + grow },
    { x: x - way * (21 + grow), y: top + high + grow },
  ]
  drawRect2D(x - 3, top, 6, 50, colours.edge)
  fillShape2D(arrow(0), colours.edge)
  fillShape2D(arrow(-edge), read ? colours.lit : colours.board)
}

/** The spike: one pale triangle on the ground. */
const drawSpike = (x: number): void =>
  fillShape2D([{ x: x - 14.5, y: ground }, { x, y: ground - 32 }, { x: x + 14.5, y: ground }], colours.spike)

/** The star's corners as percentages of its box. */
const starPoints = [
  [50, 0], [61, 35], [98, 35], [68, 57], [79, 91], [50, 70], [21, 91], [32, 57], [2, 35], [39, 35],
] as const
const starSize = 29
function drawStar(at: Vector2D): void {
  const corner = { x: at.x - starSize / 2, y: at.y - starSize / 2 }
  fillShape2D(
    starPoints.map(([x, y]) => ({ x: corner.x + (x / 100) * starSize, y: corner.y + (y / 100) * starSize })),
    colours.star,
  )
}

/** The whole picture. Hurt, the square blinks pink eight times a second. */
export function drawPicture(state: State<Helpers>, backdrop: () => void): void {
  const view = view2D()
  // The short phone's action row occupies the bottom 56 pixels, including the spike's usual spot.
  offset = (view.top + view.bottom - 360) / 2 - (view.right - view.left >= 1200 ? 35 : 0)
  clear2D(colours.sky)
  drawRect2D(view.left, ground, view.right - view.left, Math.max(view.bottom - pictureY(ground), 0), colours.ground)
  backdrop()
  state.world.query(chest).readEach(([kept]) => drawChest(kept.open))
  state.world.query(position2D, sign).readEach(([at, board]) => drawSign(at.x, board))
  state.world.query(position2D, spike).readEach(([at]) => drawSpike(at.x))
  const hurt = state.game.moving.at(-1) === 'hurt' && Math.floor(state.tick / 8) % 2 === 0
  state.world.query(position2D, walker).readEach(([at]) => drawRect2D(at.x, at.y, squareSize, squareSize, hurt ? colours.hurt : colours.square))
  state.world.query(position2D, star).readEach(([at]) => drawStar(at))
}

export function drawDoor(at: Vector2D): void {
  drawRect2D(at.x - 20, at.y - 64, 40, 64, colours.edge)
  drawRect2D(at.x - 17, at.y - 61, 34, 61, colours.wood)
  drawCircle2D(at.x + 10, at.y - 30, 3, colours.square)
}
