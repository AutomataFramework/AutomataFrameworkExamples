// The controls strip (spec criterion 17): every example asks for it in its page file, so each one, on the small
// phone, the tablet and the computer, shows a strip named "Controls" under the game, never over it, at its fixed
// height, on the slide of the device in use: Touch where the main pointer is a finger, Keyboard and mouse elsewhere.
// The strip itself is the shell's (Framework CB-1); these cases check each example really turns it on.
import type { Locator, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { smallExamples } from '../../examples.ts'
import { pressToTry, waitReady } from '../../ready.ts'
import type { ProfileName } from '../../profiles.ts'

type Box = { x: number; y: number; width: number; height: number }

// The Controls screen is a region named "Controls" too, so the strip is found by its own class as well.
const strip = (page: Page): Locator =>
  page.getByRole('region', { name: /^(Controls|Controles)$/ }).and(page.locator('.automata-controls-banner'))

/** Where a part sits on the page, or why it cannot be measured. */
async function boxOf(part: Locator, name: string): Promise<Box> {
  const box = await part.boundingBox()
  if (!box) throw new Error(`The ${name} is not on the page.`)
  return box
}

/** The slide the strip should open on: Touch on a touch screen, Keyboard and mouse on the computer. */
const slideFor: Record<ProfileName, { slide: string; name: string }> = {
  phone: { slide: 'touch', name: 'Touch' },
  tablet: { slide: 'touch', name: 'Touch' },
  computer: { slide: 'desk', name: 'Keyboard and mouse' },
}

/** Checks the strip is shown under the game, at its height, on `want`'s slide, with a hint for the screen. */
async function stripUnderGame(page: Page, want: { slide: string; name: string }): Promise<void> {
  const band = strip(page)
  if ((await band.count()) !== 1) throw new Error(`There are ${await band.count()} controls strips, not 1.`)
  if (!(await band.isVisible())) throw new Error('The controls strip is on the page but hidden.')
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('The page has no size.')
  const [canvas, bar, under] = await Promise.all([
    // The game's box, not the canvas: a game that does not grow has a canvas past the box (its soft copy), clipped by it.
    boxOf(page.locator('[data-automata="box"]').first(), 'game'),
    // Held upright, the "Turn your screen sideways" question has a header too, so the bar is found by its own class.
    boxOf(page.getByRole('banner').and(page.locator('.automata-top-bar')), 'top bar'),
    boxOf(band, 'controls strip'),
  ])
  const height = viewport.width < 720 ? 96 : 64
  if (Math.round(under.height) !== height)
    throw new Error(`The strip is ${under.height} px high on a page ${viewport.width} px wide, not ${height} px.`)
  // The bottom of the part the game is put in: the page, or an example's own column for it (Change it live's pane sits
  // under the game when the screen is upright). An example that gives the strip a part of its own (One more episode,
  // under its pane) has it end at that part's bottom, whole on the page.
  const bottom = await page.evaluate(() => {
    const root = document.querySelector('.automata-top-bar')?.parentElement
    const own = document.querySelector('.automata-controls-banner')?.closest('.automata-controls-holder')?.parentElement
    if (own && own !== root) return Math.min(own.getBoundingClientRect().bottom, window.innerHeight)
    return !root || root === document.body ? window.innerHeight : root.getBoundingClientRect().bottom
  })
  if (Math.round(under.y + under.height) !== Math.round(bottom))
    throw new Error(`The strip ends at ${under.y + under.height} px, not at the bottom of the game's part of the page (${bottom} px).`)
  if (under.y < canvas.y + canvas.height - 1)
    throw new Error(`The strip's top (${under.y} px) is over the game, whose bottom is at ${canvas.y + canvas.height} px.`)
  if (bar.y + bar.height > canvas.y + 1)
    throw new Error(`The top bar ends at ${bar.y + bar.height} px, under the game's top at ${canvas.y} px.`)
  const slide = await band.getAttribute('data-slide')
  if (slide !== want.slide) throw new Error(`The strip shows the "${slide}" slide, not "${want.slide}".`)
  const current = band.locator('[aria-current="true"]')
  const label = await current.getAttribute('aria-label')
  if (label !== want.name) throw new Error(`The slide marked in use is "${label}", not "${want.name}".`)
  const hint = (await current.locator('.line').innerText()).replace(/\s+/g, ' ').trim()
  // A splash held by `skipAfter` (Framework step 4, criterion 17) shows no way to skip, on the splash or the strip,
  // until it may be skipped; then both say how. Its line is empty while the splash says nothing of skipping.
  const splash = page.locator('.automata-shell .splash')
  if ((await splash.count()) > 0 && !(await splash.locator('.skip').isVisible())) {
    if (hint !== '') throw new Error(`The "${want.name}" slide says "${hint}" while the splash cannot be skipped yet.`)
    return
  }
  if (hint === '') throw new Error(`The "${want.name}" slide shows no hint for this screen.`)
}

/**
 * Before the first press (Framework step 7, criterion 12, the owner's board 7): the hint floats in a bar at the bottom
 * of the game's box, under "Click to try" or "Tap to try", with a hint in it, and the strip under the game says nothing.
 */
async function floatingBarBeforeFirstTap(page: Page): Promise<void> {
  await page.reload()
  await waitReady(page)
  const bar = page.locator('.automata-floating-hint')
  if (!(await bar.isVisible())) throw new Error('Before the first press there is no floating bar over the game.')
  // The bar floats in the game's box: the picture's box above the strip, wider or taller than the picture itself on a
  // screen of another shape.
  const [game, floating] = await Promise.all([boxOf(bar.locator('xpath=..'), "game's box"), boxOf(bar, 'floating bar')])
  const inside = floating.x >= game.x - 1 && floating.x + floating.width <= game.x + game.width + 1
  const low = floating.y + floating.height <= game.y + game.height + 1 && floating.y > game.y + game.height / 2
  if (!inside || !low)
    throw new Error(`The floating bar sits at ${JSON.stringify(floating)}, not at the bottom of the game's box at ${JSON.stringify(game)}.`)
  const under = await boxOf(strip(page), 'controls strip')
  if (floating.y + floating.height > under.y + 1) throw new Error(`The floating bar reaches ${floating.y + floating.height} px, over the strip at ${under.y} px.`)
  if ((await bar.innerText()).trim() === '') throw new Error('The floating bar shows no hint.')
  const line = (await strip(page).locator('[aria-current="true"] .line').innerText()).trim()
  if (line !== '') throw new Error(`Before the first press the strip says "${line}"; the hint should only float.`)
  await pressToTry(page)
  if (await bar.isVisible()) throw new Error('After the first press the floating bar is still there.')
}

/**
 * Looks about 0.5 s and 3.5 s after the example opened (owner, 2026-12-02): the strip is right both times, so it
 * neither comes late nor slides away by itself.
 */
async function stripStaysUnderGame(page: Page, profile: ProfileName): Promise<void> {
  await floatingBarBeforeFirstTap(page)
  const start = Date.now()
  await page.waitForTimeout(500)
  await stripUnderGame(page, slideFor[profile])
  await page.waitForTimeout(Math.max(0, 3500 - (Date.now() - start)))
  await stripUnderGame(page, slideFor[profile])
}

const sizes: ProfileName[] = ['phone', 'tablet', 'computer']

export const cases: Case[] = smallExamples()
  .filter((example) => example.id.startsWith('core/'))
  .flatMap((example) =>
    sizes.map(
      (profile): Case => ({
        id: `core/controls-strip-${example.id.slice('core/'.length)}-${profile}`,
        slice: 'core',
        check: `On the ${profile === 'phone' ? 'small phone' : profile}, ${example.id} shows the "Controls" strip under the game at its fixed height, on the ${slideFor[profile].name} slide, seen 0.5 s and 3.5 s after it opens.`,
        kind: 'page',
        game: `examples/${example.id.replace('/', '-')}`,
        profile,
        run: (page) => stripStaysUnderGame(page, profile),
      }),
    ),
  )
