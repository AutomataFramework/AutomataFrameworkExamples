// Check the menu, pane and controls together, including Site frames and short full-screen windows.
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { boxOf, whole, yellowUnder } from '../../layout.ts'
import { pressToTry } from '../../ready.ts'
import { reaches, startAt } from '../../screen.ts'

type Look = { language: 'en' | 'es'; textSize: 0 | 2 }

const examples = [
  { name: 'change-it-live', pane: '.live-pane', parts: ['.live-pane select', '.live-pane .text', '.live-pane .says'], strip: 'under the game' },
  // One more episode's game also takes a taller page's spare height, so the pane's last button sits on the strip.
  { name: 'one-more-episode', pane: '.edition-pane', parts: ['.edition-pane .pick button', '.edition-pane .break'], strip: 'under the pane', last: '.edition-pane .break' },
] as const
// Expected game heights for Change it live. On roomy pages the menu fits without scrolling at Normal,
// and One more episode can grow past its target height to put the pane right above the strip.
const sizes = [
  { width: 360, height: 640, liveHeight: 236, roomy: true },
  { width: 375, height: 667, liveHeight: 255, roomy: true },
  { width: 390, height: 844, liveHeight: 255, roomy: true },
  { width: 820, height: 1180, liveHeight: 569.44, roomy: true },
  { width: 310, height: 512, liveHeight: 190, roomy: false },
  { width: 360, height: 560, liveHeight: 190, roomy: false },
  { width: 820, height: 860, liveHeight: 488, roomy: false },
  // One more episode's game would grow to about 269 px here, where the shell cuts Settings: it is held at 255.
  { width: 360, height: 570, liveHeight: 190, roomy: false },
  // A narrow phone whose game would land in that band too (about 277 px): held at 255, not 222 (review of #103, R1).
  { width: 320, height: 568, liveHeight: 190, roomy: false },
]
const looks: Look[] = [
  { language: 'en', textSize: 0 },
  { language: 'es', textSize: 0 },
  { language: 'es', textSize: 2 },
]

// Let resize observers run before collecting the shell's animations. Its menu sheet takes 460 ms to enter.
// A resize can cancel an animation, in which case its finished promise rejects.
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    await Promise.allSettled(document.getAnimations().map((animation) => animation.finished))
    await document.fonts.ready
  })
}

async function resize(page: Page, { width, height }: { width: number; height: number }): Promise<void> {
  await page.setViewportSize({ width, height })
  await settle(page)
}

/** Starts the example in `look`, past its cover, on the main menu. */
async function toMenu(page: Page, name: string, look: Look): Promise<void> {
  const kept = { ...look, languagePicked: true, gpuNoted: true, flashSeen: true }
  await page.evaluate((settings) => localStorage.setItem(settings.key, settings.value), { key: `automata:${name}:settings`, value: JSON.stringify(kept) })
  await page.reload()
  await pressToTry(page)
  await startAt(page, 'menu')
  await settle(page)
}

/** At each upright size: the game's box is tall, the menu's buttons are inside it, and the pane is whole under it. */
async function checkUpright(page: Page, example: (typeof examples)[number], look: Look): Promise<void> {
  for (const view of sizes) {
    // oxlint-disable-next-line no-await-in-loop -- one size at a time
    await resize(page, view)
    const where = `${example.name} at ${view.width} by ${view.height} (${look.language}, text ${look.textSize})`
    // oxlint-disable-next-line no-await-in-loop
    const box = await boxOf(page.locator('[data-automata="box"]').first(), "game's box")
    if (example.name === 'change-it-live') {
      if (Math.abs(box.height - view.liveHeight) > 0.5) throw new Error(`${where}: expected a ${view.liveHeight} px game, got ${box.height}.`)
    } else {
      const tall = Math.round(view.width < 720 ? Math.min(view.width * 25 / 36, 255) : view.width * 25 / 36)
      const minimum = view.roomy ? tall : Math.round(view.width * 9 / 16)
      if (box.height < minimum - 1) throw new Error(`${where}: the game is ${box.height} px high, expected at least ${minimum}.`)
    }
    // Over 255 and under 280 px high the shell's menu on a phone cuts Settings (measured for #100 and #103).
    if (view.width < 720 && box.height > 255.5 && box.height < 280) throw new Error(`${where}: the game is ${box.height} px high, where the shell's menu is cut.`)
    // oxlint-disable-next-line no-await-in-loop
    const buttons = await page.locator('.automata-shell button:visible').all()
    if (buttons.length < 2) throw new Error(`${where}: the menu shows ${buttons.length} buttons.`)
    for (const button of view.roomy ? buttons : []) {
      // At Bigger text 2 the menu's card scrolls (as in every example's box), so a button is first scrolled to.
      // oxlint-disable-next-line no-await-in-loop
      if (look.textSize > 0) await button.scrollIntoViewIfNeeded()
      // oxlint-disable-next-line no-await-in-loop
      const part = await boxOf(button, 'menu button')
      // oxlint-disable-next-line no-await-in-loop
      if (!whole(part, box)) throw new Error(`${where}: the menu's "${(await button.innerText()).trim()}" ${JSON.stringify(part)} is not whole inside the game ${JSON.stringify(box)}.`)
    }
    const page_ = { x: 0, y: 0, ...view }
    // oxlint-disable-next-line no-await-in-loop
    const pane = await boxOf(page.locator(example.pane), 'pane')
    if (pane.y < box.y + box.height - 0.5) throw new Error(`${where}: the pane starts at ${pane.y} px, over the game (bottom ${box.y + box.height} px).`)
    // oxlint-disable-next-line no-await-in-loop
    const band = await boxOf(page.locator('.automata-controls-banner'), 'controls strip')
    if (!whole(band, page_) || Math.round(band.height) !== (view.width < 720 ? 96 : 64)) throw new Error(`${where}: the controls strip ${JSON.stringify(band)} is not whole on the page at its height.`)
    const [over, under] = example.strip === 'under the pane' ? [pane, null] : [box, pane]
    if (band.y < over.y + over.height - 0.5) throw new Error(`${where}: the controls strip starts at ${band.y} px, not ${example.strip} (bottom ${over.y + over.height} px).`)
    if (under && under.y < band.y + band.height - 0.5) throw new Error(`${where}: the pane starts at ${under.y} px, over the controls strip (bottom ${band.y + band.height} px).`)
    if (!under && Math.abs(band.y + band.height - view.height) > 1) throw new Error(`${where}: the controls strip ends at ${band.y + band.height} px, not at the page's bottom (${view.height} px).`)
    if ('last' in example) {
      // No empty block between the pane's last button and the strip (board 1): only the pane's own padding (10 px on
      // a phone, 24 on a tablet), and up to 24 px more where the game is held at 255 px, out of the shell's 256 to 279
      // px band.
      // oxlint-disable-next-line no-await-in-loop
      const last = await boxOf(page.locator(example.last), example.last)
      const gap = band.y - (last.y + last.height)
      // oxlint-disable-next-line no-await-in-loop
      const padding = await page.locator(example.pane).evaluate((pane) => Number.parseFloat(getComputedStyle(pane).paddingBottom))
      const room = padding + 1 + (view.width < 720 && Math.abs(box.height - 255) < 1 ? 24 : 0)
      if (gap > room) throw new Error(`${where}: ${gap} px empty between ${example.last} and the controls strip, more than ${room}.`)
    }
    for (const selector of example.parts)
      // oxlint-disable-next-line no-await-in-loop
      for (const part of await page.locator(selector).all()) {
        // oxlint-disable-next-line no-await-in-loop
        const at = await boxOf(part, selector)
        if (!whole(at, page_) || (/button|select/.test(selector) && at.height < 40)) throw new Error(`${where}: ${selector} ${JSON.stringify(at)} is not whole on the page, or a button under 40 px high.`)
        // A status that fits on one line here can wrap to two on Linux. Leave room for the extra line in the Site frame.
        if (selector === '.live-pane .says' && view.width === 310 && view.height === 512 && at.height < 45) {
          const room = view.height - (at.y + at.height)
          if (room < 20) throw new Error(`${where}: only ${room} px below the single-line status. A second line needs 20 px.`)
        }
      }
  }
}

// The third number is the game height in portrait or the column width in landscape.
// Include both sides of the portrait cap and of the Deluxe note's two breakpoints.
const frames = [
  [310, 594, 190], [340, 675, 236.11], [360, 640, 236], [390, 600, 196], [390, 844, 255],
  [497, 760, 255], [498, 760, 345.83], [522, 714, 310], [600, 960, 416.67],
  [662, 662, 255], [662, 663, 255], [662, 683, 255], [662, 684, 280],
  [662, 700, 296], [662, 720, 316], [662, 792, 388], [690, 829, 425],
  [590, 360, 334], [640, 360, 376.89], [700, 450, 444], [700, 500, 444],
  [700, 501, 444], [740, 360, 376.89], [800, 600, 544],
] as const

async function checkMistake(page: Page, where: string): Promise<void> {
  const select = page.locator('.live-pane select')
  const { label, needed, available } = await select.evaluate((element: HTMLSelectElement) => {
    const style = getComputedStyle(element)
    const label = element.selectedOptions[0]?.label ?? ''
    const context = document.createElement('canvas').getContext('2d')!
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    const available = element.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight)
    return { label, needed: context.measureText(label).width, available }
  })
  if (label !== 'One with a mistake' || needed > available)
    throw new Error(`${where}: "${label}" needs ${needed} px in the select, with ${available} px available.`)
  const status = page.locator('.live-pane .says.mistake')
  const fits = await status.evaluate((element) => {
    const bounds = element.getBoundingClientRect()
    return element.checkVisibility() && bounds.bottom <= innerHeight && bounds.right <= innerWidth && bounds.left >= 0 && bounds.top >= 0 &&
      element.scrollHeight <= element.clientHeight && element.scrollWidth <= element.clientWidth
  })
  if (!fits) throw new Error(`${where}: the mistake runs past the frame or is cut off.`)
}

async function checkFrames(page: Page, example: (typeof examples)[number]): Promise<void> {
  if (example.name === 'change-it-live') {
    await page.locator('.live-pane select').selectOption({ label: 'One with a mistake' })
    await page.locator('.live-pane .mistake').getByText('The game keeps the last good file.', { exact: true }).waitFor()
  }
  for (const [width, height, expected] of frames) {
    const where = `${example.name} at ${width} by ${height}`
    await resize(page, { width, height })
    const pane = await boxOf(page.locator(example.pane), 'pane')
    const game = await boxOf(page.locator('[data-automata="box"]'), 'game')
    const upright = height >= width
    if (!whole(pane, { x: 0, y: 0, width, height }) || (upright ? pane.y < game.y + game.height : pane.x < game.x + game.width))
      throw new Error(`${where}: pane ${JSON.stringify(pane)} overlaps the game or leaves the frame.`)
    if (example.name === 'change-it-live') {
      if (!upright) {
        const column = await boxOf(page.locator('.live-page .game'), 'game column')
        if (column.height !== height) throw new Error(`${where}: the sideways game column is ${column.height} px tall, expected ${height}.`)
      }
      const size = upright ? game.height : game.width
      const room = upright ? pane.height : pane.width
      const expectedRoom = (upright ? height - 148 : width) - expected
      if (Math.abs(size - expected) > 0.5 || Math.abs(room - expectedRoom) > 0.5)
        throw new Error(`${where}: expected game ${expected} and pane ${expectedRoom}, got ${size} and ${room}.`)
      await checkMistake(page, where)
    } else {
      const note = page.locator('.edition-pane .opens')
      const visible = width >= 498 && height > 500
      if (await note.isVisible() !== visible) throw new Error(`${where}: the Deluxe note should be ${visible ? 'visible' : 'hidden'}.`)
      if (visible && (await note.innerText() !== 'Deluxe also opens the second episode, Night.' || !whole(await boxOf(note, 'Deluxe note'), pane)))
        throw new Error(`${where}: the full Deluxe note must fit inside the pane.`)
    }
  }
}

/** In play on the upright small phone, the square starts clear of the touch stick (the step 10 mockup's board 1). */
async function squareClearOfStick(page: Page, example: (typeof examples)[number]): Promise<void> {
  await resize(page, { width: 360, height: 640 })
  await page.getByRole('button', { name: /^(New game|Juego nuevo)$/ }).first().tap()
  await reaches(page, 'play')
  await settle(page)
  const pads = await page.locator('.automata-shell .touch .pad').all()
  if (pads.length === 0) throw new Error(`${example.name}: in play on the small phone no touch control shows.`)
  for (const pad of pads) {
    // oxlint-disable-next-line no-await-in-loop -- one control at a time
    const under = await yellowUnder(page, await boxOf(pad, 'touch control'))
    if (under > 0) throw new Error(`${example.name}: the square starts under a touch control (${under} of its pixels).`)
  }
}

/**
 * Full screen keeps the how-to-play strip, held upright and sideways, as in every other example (owner card
 * 2026-12-17 00:05 UTC, "Yes, like the other examples"): the part the top bar puts full screen holds the strip, which
 * is whole on the screen at its height; leaving full screen puts the page back.
 */
async function fullScreenKeepsStrip(page: Page, example: (typeof examples)[number]): Promise<void> {
  for (const view of [{ width: 360, height: 640 }, { width: 640, height: 360 }]) {
    // oxlint-disable-next-line no-await-in-loop -- one size at a time
    await resize(page, view)
    const where = `${example.name} at ${view.width} by ${view.height} in full screen`
    // oxlint-disable-next-line no-await-in-loop
    await page.locator('.automata-top-bar button').first().click()
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForFunction(() => document.fullscreenElement !== null, undefined, { timeout: 5000 })
    // oxlint-disable-next-line no-await-in-loop
    await settle(page)
    const band = page.locator('.automata-controls-banner')
    if (!(await band.evaluate((strip) => document.fullscreenElement?.contains(strip) && strip.checkVisibility())))
      throw new Error(`${where}: the controls strip is hidden or outside the full-screen element.`)
    const strip = await boxOf(band, 'controls strip')
    const box = await boxOf(page.locator('[data-automata="box"]'), 'game')
    if (!whole(strip, { x: 0, y: 0, ...view }) || Math.round(strip.height) !== 96 || strip.y < box.y + box.height - 0.5)
      throw new Error(`${where}: the strip ${JSON.stringify(strip)} must fit below the game ${JSON.stringify(box)}.`)
    // oxlint-disable-next-line no-await-in-loop
    await page.locator('.automata-top-bar button').first().click()
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForFunction(() => document.fullscreenElement === null, undefined, { timeout: 5000 })
    await settle(page)
  }
}

export const cases: Case[] = examples.map((example) => ({
  id: `core/pane-examples-upright-${example.name}`,
  slice: 'core',
  check: example.name === 'change-it-live'
    ? 'The game leaves 256 px for the editor in portrait and landscape frames. The mistake label and status fit, the menu works in English and Spanish, and the strip stays below the game even in full screen.'
    : 'The Deluxe note shows from 498 px wide above 500 px tall. The menu works in English and Spanish, the upright pane sits on the controls strip and the strip stays visible in full screen.',
  kind: 'page',
  game: `examples/core-${example.name}`,
  profile: 'phone',
  async run(page) {
    for (const look of looks) {
      // oxlint-disable-next-line no-await-in-loop -- one look at a time
      await toMenu(page, example.name, look)
      // oxlint-disable-next-line no-await-in-loop
      await checkUpright(page, example, look)
      if (look.language === 'en') await checkFrames(page, example)
    }
    await fullScreenKeepsStrip(page, example)
    await squareClearOfStick(page, example)
  },
}))
