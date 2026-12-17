// Wide world ships Jump and Lines. Add four test actions to the served controls file to exercise both rings
// without giving the public game buttons that do nothing.
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { type Box, boxOf, meet, whole, yellowUnder } from '../../layout.ts'
import { pressToTry } from '../../ready.ts'
import { newGame } from '../../screen.ts'

export async function sixButtons(page: Page): Promise<void> {
  await page.route('**/config/controls.json', async (route) => {
    const response = await route.fetch()
    const controls = await response.json()
    for (const label of ['A', 'B', 'C', 'D'])
      controls.actions.push({ kind: 'button', id: `extra-${label.toLowerCase()}`, label, keys: [], pad: [] })
    await route.fulfill({ response, json: controls })
  })
}

const middle = (box: Box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 })

/** Three buttons on the inner ring and two in its gaps on the outer ring, all smaller than Jump. */
function checkRings(main: Box, others: Box[]): void {
  const origin = middle(main)
  const points = others.map((button) => {
    if (button.width >= main.width) throw new Error('Jump must be the largest button.')
    const across = origin.x - middle(button).x
    const up = origin.y - middle(button).y
    return { radius: Math.hypot(across, up), angle: Math.atan2(up, across) }
  }).sort((a, b) => a.angle - b.angle)
  const inner = points.filter((_, index) => index % 2 === 0).map((point) => point.radius)
  const outer = points.filter((_, index) => index % 2 === 1).map((point) => point.radius)
  const spread = (ring: number[]) => Math.max(...ring) - Math.min(...ring)
  if (spread(inner) > 2 || spread(outer) > 2 || Math.min(...outer) <= Math.max(...inner) + 2)
    throw new Error(`Expected alternating inner and outer rings around Jump, saw ${JSON.stringify(points)}.`)
}

async function checkArc(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(400)
  const game = await boxOf(page.locator('[data-automata="box"]'), 'game')
  if (Math.round(game.height) !== height - 148) throw new Error(`Unexpected phone game height ${game.height}.`)
  if (!(await yellowUnder(page, game))) throw new Error('The starting square is missing.')
  const pads = page.locator('.automata-shell .touch')
  if (await pads.locator('.pad.button').count() !== 6) throw new Error('Expected exactly six action buttons.')
  const jump = await boxOf(pads.getByRole('button', { name: 'Jump', exact: true }), 'Jump')
  const others = await Promise.all((await pads.locator('.pad.button:not(.main)').all()).map((pad) => boxOf(pad, 'button')))
  if (others.length !== 5) throw new Error(`Expected five buttons around Jump, found ${others.length}.`)
  checkRings(jump, others)
  // The pads are circles. Their transparent bounding-box corners can cross without either hit area touching.
  const circles = [jump, ...others, await boxOf(pads.locator('.pad.stick'), 'stick')]
  for (const [index, one] of circles.entries()) {
    for (const two of circles.slice(index + 1)) {
      const distance = Math.hypot(middle(one).x - middle(two).x, middle(one).y - middle(two).y)
      if (distance <= (one.width + two.width) / 2) throw new Error(`Two touch controls meet at ${width} by ${height}.`)
    }
  }
  const hud = [
    await boxOf(page.locator('.hud .chip.text'), 'Stars'),
    await boxOf(page.locator('.hud .pausebtn'), 'Pause'),
  ]
  for (const [index, part] of [...circles, ...hud].entries()) {
    if (!whole(part, game) || hud.some((other) => other !== part && meet(part, other)))
      throw new Error(`At ${width} by ${height} part ${index + 1} is clipped or overlaps another: ${JSON.stringify(part)}.`)
    if (await yellowUnder(page, part)) throw new Error(`At ${width} by ${height} part ${index + 1} covers the starting square.`)
  }
}

export const cases: Case[] = [{
  id: 'core/wide-world-six-button-arc',
  slice: 'core',
  check: 'At 360 by 640 and 640 by 360, six touch buttons form two rings around Jump, clear of the stick, HUD and square.',
  kind: 'page',
  game: 'examples/core-wide-world',
  profile: 'phone',
  async run(page) {
    await sixButtons(page)
    await page.reload()
    await pressToTry(page)
    await newGame(page)
    await checkArc(page, 360, 640)
    await checkArc(page, 640, 360)
  },
}]
