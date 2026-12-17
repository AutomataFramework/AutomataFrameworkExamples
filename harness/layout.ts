import type { Locator, Page } from 'playwright-core'
import type { ProfileName } from './profiles.ts'

export type Box = { x: number; y: number; width: number; height: number }

export const boxOf = async (part: Locator, name: string): Promise<Box> => {
  const box = await part.boundingBox()
  if (!box) throw new Error(`The ${name} is not on the page.`)
  return box
}
export const meet = (one: Box, two: Box): boolean =>
  one.x < two.x + two.width - 0.5 && two.x < one.x + one.width - 0.5 && one.y < two.y + two.height - 0.5 && two.y < one.y + one.height - 0.5
export const whole = (part: Box, inside: Box): boolean =>
  part.x >= inside.x - 0.5 &&
  part.y >= inside.y - 0.5 &&
  part.x + part.width <= inside.x + inside.width + 0.5 &&
  part.y + part.height <= inside.y + inside.height + 0.5

/** How many pixels of the player's yellow square (#ffe92e) the game draws under `part` of the page, read straight from the canvas. */
export const yellowUnder = (page: Page, part: Box): Promise<number> =>
  page.evaluate(
    (at) =>
      new Promise<number>((resolve, reject) =>
        requestAnimationFrame(() => {
          const canvas = document.querySelector('canvas') as HTMLCanvasElement
          const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGL2RenderingContext | null
          if (!gl) return reject(new Error('The game screen is not a WebGL canvas.'))
          const box = canvas.getBoundingClientRect()
          const [across, down] = [canvas.width / box.width, canvas.height / box.height]
          const [x, y] = [Math.max(0, Math.round((at.x - box.left) * across)), Math.max(0, Math.round((at.y - box.top) * down))]
          const [width, height] = [Math.min(canvas.width - x, Math.round(at.width * across)), Math.min(canvas.height - y, Math.round(at.height * down))]
          const out = new Uint8Array(width * height * 4)
          gl.readPixels(x, canvas.height - y - height, width, height, gl.RGBA, gl.UNSIGNED_BYTE, out)
          let found = 0
          for (let i = 0; i < out.length; i += 4)
            if (Math.abs((out[i] ?? 0) - 255) < 12 && Math.abs((out[i + 1] ?? 0) - 233) < 12 && Math.abs((out[i + 2] ?? 0) - 46) < 20) found += 1
          resolve(found)
        }),
      ),
    part,
  )

const sideways = {
  phone: { width: 640, height: 360 },
  tablet: { width: 1024, height: 768 },
  computer: { width: 1280, height: 720 },
}

/** Check both the usual profile and its landscape layout, including the small phone's 212 px game. */
export async function checkPane(page: Page, profile: ProfileName, selector: string, parts: Locator[], leastHeight: number): Promise<void> {
  const initial = page.viewportSize()
  if (!initial) throw new Error('The page has no size.')
  const views = [initial, sideways[profile]]
  if (profile !== 'phone') views.push(sideways.phone)
  for (const view of views) {
    await page.setViewportSize(view)
    await page.waitForTimeout(300)
    const [game, pane, strip, ...controls] = await Promise.all([
      boxOf(page.locator('[data-automata="box"]'), 'game'),
      boxOf(page.locator(selector), 'pane'),
      boxOf(page.locator('.automata-controls-banner'), 'strip'),
      ...parts.map((part) => boxOf(part, part.toString())),
    ])
    const where = `${selector} at ${view.width} by ${view.height}`
    const screen = { x: 0, y: 0, ...view }
    const upright = view.height > view.width
    if (upright ? pane.y < game.y + game.height - 0.5 : pane.x < game.x + game.width - 0.5)
      throw new Error(`${where}: the pane must be ${upright ? 'below' : 'beside'} the game.`)
    if (view.height === 360 && Math.round(game.height) !== 212)
      throw new Error(`${where}: the game's box is ${game.height} px high, expected 212.`)
    function checkGroup(group: Box[], room: Box, minimum: number): void {
      for (const [index, part] of group.entries()) {
        if (!whole(part, room) || part.height < minimum || group.slice(index + 1).some((other) => meet(part, other)))
          throw new Error(`${where}: clipped, undersized or overlapping part ${index + 1} in ${JSON.stringify(group)}.`)
      }
    }
    checkGroup([game, pane, strip], screen, 1)
    checkGroup(controls, pane, leastHeight)
  }
}
