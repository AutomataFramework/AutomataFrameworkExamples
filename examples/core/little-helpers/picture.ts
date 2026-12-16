import { clear2D, drawCircle2D, drawRect2D, view2D } from '@automataframework/2d'
import { type State, type Vector2D, position2D } from '@automataframework/core'
import { type Helpers, chest, ground, places, sign, spike, squareSize, star, walker } from './game.ts'

// How the game is drawn, as board 4 of the step 10a mockup draws it: a side view, the sky, the ground across all the
// screen shows, the chest, the sign right by it, the spike, the square and the star. Drawing is the only part that
// reads the screen (`view2D()`); the rules never do. One unit is the mockup's: 640 / 177.8 of the game's pixels.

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
  const ys = points.map((point) => point.y)
  for (let y = Math.min(...ys); y < Math.max(...ys); y += 0.5) {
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

/** A box with rounded top corners of `round`, as the chest's shut lid. */
function topRounded(x: number, y: number, width: number, height: number, round: number, colour: string): void {
  drawCircle2D(x + round, y + round, round, colour)
  drawCircle2D(x + width - round, y + round, round, colour)
  drawRect2D(x + round, y, width - 2 * round, height, colour)
  drawRect2D(x, y + round, width, height - round, colour)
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
    // The lid first, so the box's top edge is drawn over the lid's round corners.
    topRounded(lidLeft, top - lidHeight, width + 2 * edge, lidHeight, 11, colours.edge)
    topRounded(lidLeft + edge, top - lidHeight + edge, width, lidHeight - edge, 8, colours.lid)
    return box()
  }
  box()
  // Turned 70 degrees back on its bottom left corner: a cosine and a sine, worked out once.
  const [cos, sin] = [0.342, -0.94]
  const turned = (x: number, y: number): Vector2D => ({ x: lidLeft + x * cos - y * sin, y: top + x * sin + y * cos })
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

/** The star's five points, as the mockup's: a share of its box, from its top left corner. */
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
export function drawPicture(state: State<Helpers>): void {
  const view = view2D()
  clear2D(colours.sky)
  drawRect2D(view.left, ground, view.right - view.left, Math.max(view.bottom - ground, 0), colours.ground)
  state.world.query(chest).readEach(([kept]) => drawChest(kept.open))
  state.world.query(position2D, sign).readEach(([at, board]) => drawSign(at.x, board))
  state.world.query(position2D, spike).readEach(([at]) => drawSpike(at.x))
  const hurt = state.game.moving.at(-1) === 'hurt' && Math.floor(state.tick / 8) % 2 === 0
  state.world.query(position2D, walker).readEach(([at]) => drawRect2D(at.x, at.y, squareSize, squareSize, hurt ? colours.hurt : colours.square))
  state.world.query(position2D, star).readEach(([at]) => drawStar(at))
}
