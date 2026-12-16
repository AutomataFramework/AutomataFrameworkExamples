import { clear2D, drawCircle2D, drawRect2D, screenSize, shape2D, view2D } from '@automataframework/2d'
import { type State, position2D } from '@automataframework/core'
import { cameraOf, world } from './world.ts'

// How the world is drawn. Drawing is the only part of the game that reads the screen: what it shows (`view2D()`),
// and the part every screen shows whole (`screenSize()`). The camera follows the square, never the screen.

type View = { left: number; top: number; right: number; bottom: number }
type Point = { x: number; y: number }

/** Far-off stars in the sky, placed once from a fixed seed, so every screen shows the same sky. */
const skyDots = (() => {
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return Array.from({ length: 120 }, () => ({ x: next() * world.width, y: next() * (world.ground - 200) }))
})()

/** The sky, its far stars and the moon, then the ground across all the screen shows, past the world's ends too. */
function backdrop(camera: Point, view: View): void {
  clear2D('#1e2b55')
  for (const dot of skyDots) drawRect2D(dot.x - camera.x, dot.y - camera.y, 2, 2, 'rgba(255, 255, 255, 0.6)')
  drawCircle2D(1700 - camera.x, 520 - camera.y, 44, '#f4e9c1')
  const groundTop = world.ground - camera.y
  drawRect2D(view.left, groundTop, view.right - view.left, Math.max(view.bottom - groundTop, 0), '#5a3a22')
  drawRect2D(view.left, groundTop, view.right - view.left, 10, '#2f8f5b')
  // Past the world's left and right ends: a rock wall, so the end of the world reads as an end.
  for (const [left, width] of [[-4000, 4000], [world.width, 4000]] as const)
    drawRect2D(left - camera.x, view.top, width, Math.max(groundTop - view.top, 0), '#3b2a1e')
}

/** Every thing with a place and a shape, moved by the camera. */
function things(state: State<unknown>, camera: Point): void {
  state.world.query(position2D, shape2D).readEach(([at, look]) => {
    if (look.kind === 'circle') drawCircle2D(at.x - camera.x, at.y - camera.y, look.radius, look.color)
    else drawRect2D(at.x - camera.x, at.y - camera.y, look.width, look.height, look.color)
  })
}

/** A white dashed line round the part always seen (0, 0 to `screenSize()`), and what the screen adds dimmed. */
function linesRound(view: View): void {
  const [width, height] = screenSize()
  const dim = 'rgba(0, 0, 0, 0.35)'
  drawRect2D(view.left, view.top, view.right - view.left, -view.top, dim)
  drawRect2D(view.left, height, view.right - view.left, view.bottom - height, dim)
  drawRect2D(view.left, 0, -view.left, height, dim)
  drawRect2D(width, 0, view.right - width, height, dim)
  const [dash, thick] = [12, 2]
  for (let x = 0; x < width; x += dash * 2) {
    drawRect2D(x, 0, Math.min(dash, width - x), thick, '#ffffff')
    drawRect2D(x, height - thick, Math.min(dash, width - x), thick, '#ffffff')
  }
  for (let y = 0; y < height; y += dash * 2) {
    drawRect2D(0, y, thick, Math.min(dash, height - y), '#ffffff')
    drawRect2D(width - thick, y, thick, Math.min(dash, height - y), '#ffffff')
  }
}

/** The whole picture: the world as the camera on `square` sees it, across all the screen shows, and the lines if on. */
export function drawWorld(state: State<unknown>, square: Point, lines: boolean): void {
  const [camera, view] = [cameraOf(square), view2D()]
  backdrop(camera, view)
  things(state, camera)
  if (lines) linesRound(view)
}
