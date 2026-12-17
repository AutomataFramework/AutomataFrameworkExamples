// Reading what a game shows, for the cases: the colour of one pixel, and where a point of the game is on the page.
import type { Locator, Page } from 'playwright-core'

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

type WindowWithShell = Window & { __automata: { screen(): string } }

export const screenNow = (page: Page): Promise<string> => page.evaluate(() => (window as unknown as WindowWithShell).__automata.screen())
export const touchScreen = (page: Page): Promise<boolean> => page.evaluate(() => navigator.maxTouchPoints > 0)

export async function press(page: Page, part: Locator): Promise<void> {
  if (await touchScreen(page)) await part.tap()
  else await part.click()
}

export const choose = (page: Page, name: string | RegExp, role: 'button' | 'radio' | 'switch' = 'button'): Promise<void> =>
  press(page, page.getByRole(role, { name, exact: typeof name === 'string' }).first())

/** Wait for a flow state without answering any questions on the way. */
export async function reaches(page: Page, name: string, timeout = 15_000): Promise<void> {
  try {
    await page.waitForFunction((want) => (window as unknown as WindowWithShell).__automata.screen() === want, name, { timeout })
  } catch {
    throw new Error(`The screen "${name}" never showed; the shell shows "${await screenNow(page)}".`)
  }
}

/** Only the full-screen startup notice. A Close button in a replay or a save question belongs to the case. */
export async function closeNotice(page: Page): Promise<boolean> {
  const answer = page.locator('.automata-shell [role="dialog"].full').getByRole('button', { name: /^(OK|Vale|Ok|好的|확인)$/ })
  if (!(await answer.isVisible())) return false
  await press(page, answer)
  await answer.waitFor({ state: 'hidden', timeout: 5000 })
  return true
}

/** Startup can hold the previous screen (even pick-language) under the notice until OK is pressed. */
export async function startAt(page: Page, target: 'menu' | 'play' | 'splash'): Promise<void> {
  const upright = page.getByRole('button', { name: 'Play upright anyway', exact: true })
  const language = page.locator('.automata-shell .view button.primary').first()
  for (const started = Date.now(); Date.now() - started < 15_000; ) {
    const current = await screenNow(page)
    if (current === target) return
    if (await closeNotice(page)) continue
    if (await upright.isVisible()) await press(page, upright)
    else if (current === 'pick-language' && await language.isVisible()) await press(page, language)
    else await page.waitForTimeout(25)
  }
  throw new Error(`Startup never reached "${target}". The shell shows "${await screenNow(page)}".`)
}

export async function newGame(page: Page): Promise<void> {
  await startAt(page, 'menu')
  await choose(page, 'New game')
  await reaches(page, 'play')
}

export async function openSection(page: Page, name: string): Promise<void> {
  const title = new RegExp(`^\\s*${name}\\s*$`)
  const heading = page.locator('.automata-shell [data-fold]').filter({ hasText: title })
  if ((await heading.getAttribute('data-fold')) === 'closed') await press(page, heading)
  await page.locator('.automata-shell [data-fold="open"]').filter({ hasText: title }).waitFor({ timeout: 5000 })
}
