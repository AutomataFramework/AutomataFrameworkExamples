// The two examples with a pane, Change it live and One more episode, held upright (owner cards 2026-12-16 19:28 UTC,
// "Taller, like both mockups", about 250 px on a 360 px phone): the game is that high, not a 16 by 9 strip, so the main
// menu shows whole, every button inside the game's box, and the pane still fits whole under the game. The controls
// strip sits as each one's mockup draws it: right under the game in Change it live (step 9), under the pane in One
// more episode (step 10's board 1, owner card 2026-12-16 19:28 UTC "Between the game and the strip").
import type { Locator, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { pressToTry } from '../../ready.ts'
import { closeNotice } from '../../screen.ts'

type Box = { x: number; y: number; width: number; height: number }
type Look = { language: 'en' | 'es'; textSize: 0 | 2 }

const examples = [
  { name: 'change-it-live', pane: '.live-pane', parts: ['.live-pane select', '.live-pane .text', '.live-pane .says'], strip: 'under the game' },
  // One more episode's game also takes a taller page's spare height, so the pane's last button sits on the strip.
  { name: 'one-more-episode', pane: '.edition-pane', parts: ['.edition-pane .pick button', '.edition-pane .break'], strip: 'under the pane', last: '.edition-pane .break' },
] as const
// `roomy`: the page leaves the pane its room under a game of 25 / 36 of the width. The short ones are the Site's frame
// on a 360 by 640 phone (310 by 512), a phone with its browser bars showing (360 by 560) and a short tablet window:
// there the game gives way to the pane, never shorter than 16 by 9.
const sizes = [
  { width: 360, height: 640, roomy: true },
  { width: 375, height: 667, roomy: true },
  { width: 390, height: 844, roomy: true },
  { width: 820, height: 1180, roomy: true },
  { width: 310, height: 512, roomy: false },
  { width: 360, height: 560, roomy: false },
  { width: 820, height: 860, roomy: false },
  // One more episode's game would grow to about 269 px here, where the shell cuts Settings: it is held at 255.
  { width: 360, height: 570, roomy: false },
  // A narrow phone whose game would land in that band too (about 277 px): held at 255, not 222 (review of #103, R1).
  { width: 320, height: 568, roomy: false },
]
const looks: Look[] = [
  { language: 'en', textSize: 0 },
  { language: 'es', textSize: 0 },
  { language: 'es', textSize: 2 },
]

async function boxOf(part: Locator, name: string): Promise<Box> {
  const box = await part.boundingBox()
  if (!box) throw new Error(`The ${name} is not on the page.`)
  return box
}

const inside = (part: Box, room: Box): boolean =>
  part.x >= room.x - 0.5 && part.y >= room.y - 0.5 && part.x + part.width <= room.x + room.width + 0.5 && part.y + part.height <= room.y + room.height + 0.5

/** Starts the example in `look`, past its cover, on the main menu. */
async function toMenu(page: Page, name: string, look: Look): Promise<void> {
  const kept = { ...look, languagePicked: true, gpuNoted: true, flashSeen: true }
  await page.evaluate((settings) => localStorage.setItem(settings.key, settings.value), { key: `automata:${name}:settings`, value: JSON.stringify(kept) })
  await page.reload()
  await pressToTry(page)
  await page.waitForFunction(() => (window as unknown as { __automata: { screen(): string } }).__automata.screen() === 'menu', undefined, { timeout: 15_000 })
  await closeNotice(page)
}

/** At each upright size: the game's box is tall, the menu's buttons are inside it, and the pane is whole under it. */
async function checkUpright(page: Page, example: (typeof examples)[number], look: Look): Promise<void> {
  for (const view of sizes) {
    // oxlint-disable-next-line no-await-in-loop -- one size at a time
    await page.setViewportSize({ width: view.width, height: view.height })
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(400)
    const where = `${example.name} at ${view.width} by ${view.height} (${look.language}, text ${look.textSize})`
    // oxlint-disable-next-line no-await-in-loop
    const box = await boxOf(page.locator('[data-automata="box"]').first(), "game's box")
    // 25 / 36 of the width (250 px on a 360 px phone, at most 255 px on a phone); a 16 by 9 strip is 0.56 of it.
    const tall = Math.round(view.width < 720 ? Math.min(view.width * 25 / 36, 255) : view.width * 25 / 36)
    const strip = Math.round(view.width * 9 / 16)
    const grows = 'last' in example
    if (view.roomy && (grows ? box.height < tall - 1 : Math.abs(box.height - tall) > 1)) throw new Error(`${where}: the game is ${box.height} px high, not ${grows ? 'at least ' : ''}${tall}.`)
    if ((!grows && box.height > tall + 1) || box.height < strip - 1) throw new Error(`${where}: the game is ${box.height} px high, not between ${strip} and ${tall}.`)
    // Over 255 and under 280 px high the shell's menu on a phone cuts Settings (measured for #100 and #103).
    if (view.width < 720 && box.height > 255.5 && box.height < 280) throw new Error(`${where}: the game is ${box.height} px high, where the shell's menu is cut.`)
    // oxlint-disable-next-line no-await-in-loop
    const buttons = await page.locator('.automata-shell button:visible').all()
    if (buttons.length < 2) throw new Error(`${where}: the menu shows ${buttons.length} buttons.`)
    // On a short page the game gives way to the pane, and the menu is as it is on main (row 9-e (h)).
    for (const button of view.roomy ? buttons : []) {
      // At Bigger text 2 the menu's card scrolls (as in every example's box), so a button is first scrolled to.
      // oxlint-disable-next-line no-await-in-loop
      if (look.textSize > 0) await button.scrollIntoViewIfNeeded()
      // oxlint-disable-next-line no-await-in-loop
      const part = await boxOf(button, 'menu button')
      // oxlint-disable-next-line no-await-in-loop
      if (!inside(part, box)) throw new Error(`${where}: the menu's "${(await button.innerText()).trim()}" ${JSON.stringify(part)} is not whole inside the game ${JSON.stringify(box)}.`)
    }
    const page_ = { x: 0, y: 0, ...view }
    // oxlint-disable-next-line no-await-in-loop
    const pane = await boxOf(page.locator(example.pane), 'pane')
    if (pane.y < box.y + box.height - 0.5) throw new Error(`${where}: the pane starts at ${pane.y} px, over the game (bottom ${box.y + box.height} px).`)
    // oxlint-disable-next-line no-await-in-loop
    const band = await boxOf(page.locator('.automata-controls-banner'), 'controls strip')
    if (!inside(band, page_) || Math.round(band.height) !== (view.width < 720 ? 96 : 64)) throw new Error(`${where}: the controls strip ${JSON.stringify(band)} is not whole on the page at its height.`)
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
        if (!inside(at, page_) || (/button|select/.test(selector) && at.height < 40)) throw new Error(`${where}: ${selector} ${JSON.stringify(at)} is not whole on the page, or a button under 40 px high.`)
        // A status that fits on one line here can wrap to two on Linux. Leave room for the extra line in the Site frame.
        if (selector === '.live-pane .says' && view.width === 310 && view.height === 512 && at.height < 45) {
          const room = view.height - (at.y + at.height)
          if (room < 20) throw new Error(`${where}: only ${room} px below the single-line status. A second line needs 20 px.`)
        }
      }
  }
}

/** How many pixels of the player's yellow square (#ffe92e) the game draws under `part` of the page, read straight from the canvas. */
const yellowUnder = (page: Page, part: Box): Promise<number> =>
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

/** In play on the upright small phone, the square starts clear of the touch stick (the step 10 mockup's board 1). */
async function squareClearOfStick(page: Page, example: (typeof examples)[number]): Promise<void> {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.getByRole('button', { name: /^(New game|Juego nuevo)$/ }).first().tap()
  await page.waitForFunction(() => (window as unknown as { __automata: { screen(): string } }).__automata.screen() === 'play', undefined, { timeout: 15_000 })
  await page.waitForTimeout(500)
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
    await page.setViewportSize(view)
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(400)
    const where = `${example.name} at ${view.width} by ${view.height} in full screen`
    // oxlint-disable-next-line no-await-in-loop
    await page.locator('.automata-top-bar button').first().click()
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForFunction(() => document.fullscreenElement !== null, undefined, { timeout: 5000 })
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(400)
    // oxlint-disable-next-line no-await-in-loop
    const seen = await page.evaluate(() => {
      const band = document.querySelector('.automata-controls-banner')
      const full = document.fullscreenElement
      const at = band?.getBoundingClientRect()
      return { holds: !!band && !!full && full.contains(band), at: at ? { y: at.y, height: at.height, bottom: at.bottom } : null, screen: innerHeight }
    })
    if (!seen.holds) throw new Error(`${where}: the controls strip is outside the part put full screen.`)
    if (!seen.at || seen.at.height < 63 || seen.at.y < 0 || seen.at.bottom > seen.screen + 0.5) throw new Error(`${where}: the controls strip ${JSON.stringify(seen.at)} is not whole on the screen.`)
    // oxlint-disable-next-line no-await-in-loop
    await page.locator('.automata-top-bar button').first().click()
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForFunction(() => document.fullscreenElement === null, undefined, { timeout: 5000 })
  }
}

export const cases: Case[] = examples.map((example) => ({
  id: `core/pane-examples-upright-${example.name}`,
  slice: 'core',
  check: `${example.name} held upright (360 by 640, 375 by 667, 390 by 844, the tablet), in English and Spanish at Normal and Spanish at Bigger text 2: the game is 25 / 36 of the width high (at most 255 px on a phone; One more episode's grows into a taller page's spare room, never 256 to 279 px on a phone), not a 16 by 9 strip, and every menu button is whole inside it (scrolled to, at Bigger text 2); on a short page (310 by 512, 360 by 560, 820 by 860, 360 by 570, 320 by 568) the game gives way, never under 16 by 9; the pane is always whole under it, and the controls strip whole under the game (Change it live) or under the pane at the page's bottom with no empty block over it (One more episode); in full screen, upright and sideways, the strip stays whole on the screen.`,
  kind: 'page',
  game: `examples/core-${example.name}`,
  profile: 'phone',
  async run(page) {
    for (const look of looks) {
      // oxlint-disable-next-line no-await-in-loop -- one look at a time
      await toMenu(page, example.name, look)
      // oxlint-disable-next-line no-await-in-loop
      await checkUpright(page, example, look)
    }
    await fullScreenKeepsStrip(page, example)
    await squareClearOfStick(page, example)
  },
}))
