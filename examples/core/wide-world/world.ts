import { clamp, length2D } from '@automataframework/core'
import manifest from './public/automata.json' with { type: 'json' }

// The world's layout and how a body moves in it, as plain numbers and pure functions. Nothing here reads the screen:
// the rules see only the world, so a round plays the same, and a replay ends on the same state, on every screen.

/** The part every screen shows whole: the game's `size` in `automata.json`. */
export const seen = { width: manifest.size[0] as number, height: manifest.size[1] as number }
/** The world, in the game's pixels: far wider and taller than any screen shows. `ground` is the top of the ground. */
export const world = { width: 2560, height: 1600, ground: 1200 }
export const squareSize = 32
const [pace, jumpSpeed, fall] = [5, 11, 0.5]
/** How high a jump lifts the square's feet: the sum of its speed going up, tick by tick. */
export const jumpRise = (jumpSpeed * jumpSpeed) / (2 * fall) - jumpSpeed / 2

type Shelf = { x: number; y: number; width: number }
/** Platforms to jump onto, as steps up from the ground, and a high tier a phone held upright shows from below. */
export const platforms: Shelf[] = [
  { x: 300, y: 1110, width: 160 },
  { x: 540, y: 1030, width: 160 },
  { x: 780, y: 950, width: 180 },
  { x: 1020, y: 870, width: 160 },
  { x: 1180, y: 780, width: 140 },
  { x: 1380, y: 700, width: 160 },
  { x: 1300, y: 1110, width: 200 },
  { x: 1560, y: 1060, width: 180 },
  { x: 1780, y: 980, width: 160 },
  { x: 2000, y: 900, width: 180 },
  { x: 2220, y: 1110, width: 160 },
]
/** What a body can stand on: the ground, across the whole world, and the platforms. */
const tops: Shelf[] = [{ x: 0, y: world.ground, width: world.width }, ...platforms]
/** Where the stars are: over a platform each, a little above its top. */
export const starSpots = [1, 3, 5, 7, 9, 10].map((index) => {
  const shelf = platforms[index] as Shelf
  return { x: shelf.x + shelf.width / 2, y: shelf.y - 40 }
})
/** The flag at the far right: reach it to win. */
export const flag = { x: 2440, y: world.ground - 80, width: 40, height: 80 }

/**
 * The top of the first surface (of `shelves`) that feet falling from `before` to `after` cross, at `x` (the feet's
 * middle), or undefined. A platform is crossed only from above, so a jump passes up through it from below.
 */
export function landingOn(feet: { x: number; before: number; after: number }, shelves: Shelf[]): number | undefined {
  const crossed = shelves.filter((top) => feet.x >= top.x && feet.x <= top.x + top.width && feet.before <= top.y && feet.after >= top.y)
  return crossed.length === 0 ? undefined : Math.min(...crossed.map((top) => top.y))
}

type Body = { fallSpeed: number; onGround: boolean }
/**
 * One tick of a body at `at`: `push` (-1 to 1) walks it, `jumps()` is asked only while it stands (so an early press
 * the framework holds for it is taken then), and it falls onto the first top it crosses.
 */
export function step(body: Body, at: { x: number; y: number }, push: number, jumps: () => boolean): void {
  at.x = clamp(at.x + push * pace, 0, world.width - squareSize)
  const middle = at.x + squareSize / 2
  const feet = () => at.y + squareSize
  if (body.onGround && jumps()) Object.assign(body, { fallSpeed: -jumpSpeed, onGround: false })
  // Walked off the end of a platform: it falls.
  if (body.onGround && landingOn({ x: middle, before: feet(), after: feet() }, tops) === undefined) body.onGround = false
  if (body.onGround) return
  body.fallSpeed += fall
  const top = body.fallSpeed > 0 ? landingOn({ x: middle, before: feet(), after: feet() + body.fallSpeed }, tops) : undefined
  if (top === undefined) {
    at.y += body.fallSpeed
    return
  }
  Object.assign(body, { fallSpeed: 0, onGround: true })
  at.y = top - squareSize
}

/** True when the square at `at` touches the star at `star` (its middle). */
export const touches = (at: { x: number; y: number }, star: { x: number; y: number }): boolean =>
  length2D({ x: star.x - at.x - squareSize / 2, y: star.y - at.y - squareSize / 2 }) <= squareSize

/** True when the square at `at` has reached the flag. */
export const atFlag = (at: { x: number; y: number }): boolean => at.x + squareSize >= flag.x && at.y + squareSize > flag.y

/**
 * Where the camera's top left is, in the world: the square in the middle of the part always seen, held at the world's
 * edges. It reads only the square, never the screen, so the part always seen is the same on every screen.
 */
export function cameraOf(at: { x: number; y: number }): { x: number; y: number } {
  const hold = (value: number, most: number) => clamp(value, 0, most)
  return {
    x: hold(at.x + squareSize / 2 - seen.width / 2, world.width - seen.width),
    y: hold(at.y + squareSize / 2 - seen.height / 2, world.height - seen.height),
  }
}
