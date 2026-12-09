// Reading what a game shows, for the cases: the colour of one pixel, and where a point of the game is on the page.
import type { Page } from 'playwright-core'

/**
 * The colour of one pixel of the game's own screen (`x`, `y` counted from the top left, in the game's pixels).
 * The picture is read in the browser's next frame, straight after the game has drawn it and before it is shown.
 */
export function pixel(page: Page, x: number, y: number): Promise<[number, number, number]> {
  return page.evaluate(
    ([px, py]) =>
      new Promise<[number, number, number]>((resolve, reject) =>
        requestAnimationFrame(() => {
          const canvas = document.querySelector('canvas') as HTMLCanvasElement
          const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGL2RenderingContext | null
          if (!gl) return reject(new Error('The game screen is not a WebGL canvas.'))
          const out = new Uint8Array(4)
          gl.readPixels(px, canvas.height - 1 - py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out)
          resolve([out[0] ?? 0, out[1] ?? 0, out[2] ?? 0])
        }),
      ),
    [x, y] as [number, number],
  )
}

/** Where a point of the game's screen is on the page, for a finger. */
export function onPage(page: Page, x: number, y: number): Promise<{ x: number; y: number }> {
  return page.evaluate(
    ([gx, gy]) => {
      const canvas = document.querySelector('canvas') as HTMLCanvasElement
      const box = canvas.getBoundingClientRect()
      return { x: box.left + (gx * box.width) / canvas.width, y: box.top + (gy * box.height) / canvas.height }
    },
    [x, y] as [number, number],
  )
}

/** One look at a running game: when it was taken (ms after the first was asked for), what `read` saw, and the picture. */
export type Look<T> = { at: number; seen: T; shot: Buffer }

/**
 * Looks at a running game twice in real time: `first` ms from now, and again `apart` ms after that, so whatever should
 * change while it plays (a timer, a score, something moving) can be seen changing, and whatever should hold can be seen
 * holding. One picture half a second in cannot tell a stuck timer from a working one (owner rule, 2026-12-02).
 * `between` runs straight after the first look, for a case that acts while the time passes.
 */
export async function looksApart<T>(
  page: Page,
  read: () => Promise<T>,
  { first = 500, apart = 3000, between }: { first?: number; apart?: number; between?: () => Promise<void> } = {},
): Promise<[Look<T>, Look<T>]> {
  const start = Date.now()
  const look = async (wait: number): Promise<Look<T>> => {
    // oxlint-disable-next-line no-await-in-loop -- real time must pass; a timeout can wake a millisecond early
    while (Date.now() - start < wait) await page.waitForTimeout(Math.max(1, wait - (Date.now() - start)))
    const at = Date.now() - start
    return { at, seen: await read(), shot: await page.screenshot() }
  }
  const one = await look(first)
  await between?.()
  const two = await look(one.at + apart)
  return [one, two]
}

/**
 * Closes the shell's notice when one shows, as a person taps its Close button: a machine with no graphics card gets one,
 * at the bottom middle of the game, over whatever a case would press there.
 */
export async function closeNotice(page: Page): Promise<void> {
  const close = page.getByRole('button', { name: 'Close', exact: true })
  if (!(await close.isVisible())) return
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await close.tap()
  else await close.click()
}
