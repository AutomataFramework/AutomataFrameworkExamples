// One more episode (step 10): a square collects three stars an episode, Morning then Night (only in Deluxe), with
// Winter coming soon, and the stars carry on. Beside the game the page's own pane picks the edition and can break the
// newest save, so the shell offers the save from before it. Each case drives the built example as a person would: a
// finger taps where there is touch, a click elsewhere, keys, and a held finger on the picture fed through the test API
// so the walk to a star is the same every time. Spec: Framework
// `docs/superpowers/specs/2026-12-16-step-10-episodes-and-editions-design.md`, criterion 9.
import type { Locator, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { pressToTry } from '../../ready.ts'
import { closeNotice, looksApart, pixel } from '../../screen.ts'

type Thing = { position2D: { x: number; y: number }; walker?: unknown; star?: unknown }
type Inputs = { down: string[]; sticks: Record<string, [number, number]> }
type Shell = {
  screen(): string
  feedRuns(runs: [number, Inputs[]][]): void
  state(): { tick: number; game: { episode: string; stars: number; caught: number }; entities?: Thing[] }
}
type Box = { x: number; y: number; width: number; height: number }

const shell = <Result>(page: Page, read: (api: Shell) => Result): Promise<Result> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<Result>
const screenNow = (page: Page): Promise<string> => shell(page, (automata) => automata.screen())
const touchScreen = (page: Page): Promise<boolean> => page.evaluate(() => navigator.maxTouchPoints > 0)
const game = (page: Page) => shell(page, (automata) => automata.state().game)

/** Waits until the shell shows the flow state `name`, and says which it shows if it never does. */
async function reaches(page: Page, name: string, timeout = 15_000): Promise<void> {
  try {
    await page.waitForFunction((want) => (window as unknown as { __automata: Shell }).__automata.screen() === want, name, {
      timeout,
    })
  } catch {
    throw new Error(`The screen "${name}" never showed; the shell shows "${await screenNow(page)}".`)
  }
}

/** Presses `part` the way this profile does: a finger's tap where there is touch, else a click. */
async function press(page: Page, part: Locator): Promise<void> {
  if (await touchScreen(page)) await part.tap()
  else await part.click()
}
const button = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true })

/** On the menu, past "Go on" under "Pick your language" and the no-graphics-card notice. */
async function toMenu(page: Page): Promise<void> {
  for (const started = Date.now(); Date.now() - started < 15_000; ) {
    // oxlint-disable-next-line no-await-in-loop -- a look a few times a second until the menu shows
    if ((await screenNow(page)) === 'menu') break
    const answer = page.getByRole('button', { name: /^(Play upright anyway|Go on)$/ }).first()
    // oxlint-disable-next-line no-await-in-loop
    if (await answer.isVisible()) await press(page, answer)
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(100)
  }
  await reaches(page, 'menu')
  await closeNotice(page)
}

/** From the menu, presses `name` ("New game" or "Continue") and waits for play. */
async function fromMenu(page: Page, name: string): Promise<void> {
  await toMenu(page)
  await press(page, button(page, name))
  await reaches(page, 'play')
}

/** Presses a button of the pane, which starts the page again: waits for the new page and presses "Click to try". */
async function pressAndStartAgain(page: Page, name: string): Promise<void> {
  await Promise.all([page.waitForEvent('load'), press(page, button(page, name))])
  await pressToTry(page)
}

/** The edition now shown as picked in the pane. */
const picked = (page: Page): Promise<string> => page.locator('.edition-pane .pick button[aria-pressed=true]').innerText()

/** Picks an edition in the pane, unless it is already the one picked. */
async function pickEdition(page: Page, name: 'Standard' | 'Deluxe'): Promise<void> {
  if ((await picked(page)).trim() === name) return
  await pressAndStartAgain(page, name)
  if ((await picked(page)).trim() !== name) throw new Error(`After picking ${name} the pane shows "${await picked(page)}" picked.`)
}

/**
 * Walks to the star with a finger held on it, 20 ticks at a time, until it is collected: the store counts one more, or
 * the episode is won and play ends.
 */
async function collectStar(page: Page): Promise<void> {
  const before = (await game(page)).stars
  for (let tries = 0; tries < 30; tries += 1) {
    // oxlint-disable-next-line no-await-in-loop -- one short walk, then a look
    if ((await screenNow(page)) !== 'play' || (await game(page)).stars > before) return
    // oxlint-disable-next-line no-await-in-loop
    const at = await shell(page, (automata) => automata.state().entities?.find((thing) => 'star' in thing)?.position2D)
    if (!at) throw new Error('The world holds no star.')
    // oxlint-disable-next-line no-await-in-loop
    const tick = await shell(page, (automata) => automata.state().tick)
    // oxlint-disable-next-line no-await-in-loop
    await page.evaluate(`window.__automata.feedRuns(${JSON.stringify([[20, [{ down: ['pointer'], sticks: { pointer: [at.x, at.y] } }]]])})`)
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForFunction(
      (until) => {
        const automata = (window as unknown as { __automata: Shell }).__automata
        return automata.screen() !== 'play' || automata.state().tick >= until
      },
      tick + 20,
      { timeout: 10_000 },
    )
  }
  throw new Error(`The square never reached the star: the store still counts ${(await game(page)).stars} stars.`)
}

async function collectStars(page: Page, count: number): Promise<void> {
  // oxlint-disable-next-line no-await-in-loop -- one star after another
  for (let star = 0; star < count; star += 1) await collectStar(page)
}

/** The words of the screen showing over the game, in one line. */
const shown = async (page: Page): Promise<string> =>
  (await page.locator('.automata-shell .view').last().innerText()).replace(/\s+/g, ' ')
const hud = async (page: Page): Promise<string> => (await page.locator('.automata-shell .hud').innerText()).replace(/\s+/g, ' ')
/** The sky's colour, from a pixel near the picture's top left (no HUD is drawn in the picture). */
const sky = (page: Page): Promise<string> => pixel(page, 4, 4).then((colour) => colour.join(','))

const boxOf = async (part: Locator, name: string): Promise<Box> => {
  const box = await part.boundingBox()
  if (!box) throw new Error(`The ${name} is not on the page.`)
  return box
}
const meet = (one: Box, two: Box): boolean =>
  one.x < two.x + two.width - 0.5 && two.x < one.x + one.width - 0.5 && one.y < two.y + two.height - 0.5 && two.y < one.y + one.height - 0.5

/** Bigger text 2 and the dyslexia-friendly letters, kept as the shell keeps them, then the page again: the HUD's chips
 * at their biggest. */
async function biggestText(page: Page): Promise<void> {
  const kept = { language: 'en', languagePicked: true, gpuNoted: true, flashSeen: true, textSize: 2, readableFont: true }
  await page.evaluate((settings) => localStorage.setItem('automata:one-more-episode:settings', JSON.stringify(settings)), kept)
  await page.reload()
  await pressToTry(page)
}

/** Where the star is drawn on the page: its circle (radius 12 in the game's 640 by 360 picture) as a box. */
const starOnPage = (page: Page): Promise<Box> =>
  page.evaluate(`(() => {
    const at = window.__automata.state().entities.find((thing) => 'star' in thing).position2D
    const picture = document.querySelector('canvas').getBoundingClientRect()
    const [across, down] = [picture.width / 640, picture.height / 360]
    return { x: picture.left + (at.x - 12) * across, y: picture.top + (at.y - 12) * down, width: 24 * across, height: 24 * down }
  })()`) as Promise<Box>

const example = 'examples/core-one-more-episode'
const sizes: ProfileName[] = ['phone', 'tablet', 'computer']
const forEachSize = (make: (profile: ProfileName) => Case): Case[] => sizes.map(make)
const at = (profile: ProfileName) => (profile === 'phone' ? 'small phone' : profile)

export const cases: Case[] = [
  ...forEachSize((profile) => ({
    id: `core/one-more-episode-seen-apart-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, a new game plays Morning under the HUD's "Stars 0" and "Morning": walking, the square moves, seen 0.5 s and 3.5 s apart.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await fromMenu(page, 'New game')
      const square = () => shell(page, (automata) => automata.state().entities?.find((thing) => 'walker' in thing)?.position2D)
      await page.keyboard.down('ArrowUp')
      const [one, two] = await looksApart(page, square)
      await page.keyboard.up('ArrowUp')
      if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
      if (one.seen?.y === two.seen?.y) throw new Error(`The square stood at y ${one.seen?.y} for 3 s while walking.`)
      if (one.shot.equals(two.shot)) throw new Error('The game looks just the same 3 s apart while the square walks.')
      const words = await hud(page)
      if (!words.includes('Stars 0') || !words.includes('Morning')) throw new Error(`The HUD says "${words}", not "Stars 0" and "Morning".`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/one-more-episode-deluxe-plays-night-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, as Deluxe, three stars lead to "Play next episode"; Night starts with "Stars 3" and "Night" under a different sky, and after a reload Continue plays Night again with its 3 stars.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await pickEdition(page, 'Deluxe')
      await fromMenu(page, 'New game')
      const morningSky = await sky(page)
      await collectStars(page, 3)
      await reaches(page, 'next')
      await press(page, button(page, 'Play next episode'))
      await reaches(page, 'play')
      const night = await game(page)
      if (night.episode !== 'night' || night.stars !== 3) throw new Error(`The next episode is ${night.episode} with ${night.stars} stars, not Night with 3.`)
      await page.waitForTimeout(300)
      const words = await hud(page)
      if (!words.includes('Stars 3') || !words.includes('Night')) throw new Error(`Night's HUD says "${words}", not "Stars 3" and "Night".`)
      const nightSky = await sky(page)
      if (nightSky === morningSky) throw new Error(`Night's sky is ${nightSky}, the same as Morning's.`)
      await page.reload()
      await pressToTry(page)
      await fromMenu(page, 'Continue')
      const back = await game(page)
      if (back.episode !== 'night' || back.stars !== 3) throw new Error(`After a reload Continue plays ${back.episode} with ${back.stars} stars, not Night with 3.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/one-more-episode-standard-stops-at-night-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, as Standard, three stars lead to "This episode isn't in your edition of the game." with nothing to play; after picking Deluxe and Continue, the third star leads on to "Play next episode".`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await pickEdition(page, 'Standard')
      await fromMenu(page, 'New game')
      await collectStars(page, 3)
      await reaches(page, 'next')
      const words = await shown(page)
      if (!words.includes("This episode isn't in your edition of the game.")) throw new Error(`After Morning, as Standard, the screen says "${words}".`)
      if ((await button(page, 'Play next episode').count()) > 0) throw new Error('As Standard the screen still offers "Play next episode".')
      await press(page, button(page, 'Main menu'))
      await reaches(page, 'menu')
      await pickEdition(page, 'Deluxe')
      await fromMenu(page, 'Continue')
      const kept = await game(page)
      if (kept.episode !== 'morning' || kept.stars !== 2) throw new Error(`Continue plays ${kept.episode} with ${kept.stars} stars, not Morning with 2.`)
      await collectStars(page, 1)
      await reaches(page, 'next')
      if ((await button(page, 'Play next episode').count()) !== 1) throw new Error(`As Deluxe the screen says "${await shown(page)}", with no "Play next episode".`)
      await press(page, button(page, 'Play next episode'))
      await reaches(page, 'play')
      const night = await game(page)
      if (night.episode !== 'night' || night.stars !== 3) throw new Error(`The next episode is ${night.episode} with ${night.stars} stars, not Night with 3.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/one-more-episode-winter-coming-soon-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, as Deluxe, after Morning and Night the screen says "Coming soon. Check back later!" with nothing to play.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await pickEdition(page, 'Deluxe')
      await fromMenu(page, 'New game')
      await collectStars(page, 3)
      await reaches(page, 'next')
      await press(page, button(page, 'Play next episode'))
      await reaches(page, 'play')
      await collectStars(page, 3)
      await reaches(page, 'next')
      const words = await shown(page)
      if (!words.includes('Coming soon. Check back later!')) throw new Error(`After Night the screen says "${words}".`)
      if ((await button(page, 'Play next episode').count()) > 0) throw new Error('After Night the screen still offers "Play next episode".')
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/one-more-episode-break-offers-earlier-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, after two stars "Break my newest save" starts the page again; Continue asks "Autosave is damaged" with "Load the earlier save" and "Not now"; "Not now" leaves the menu as it was, and "Load the earlier save" plays on with 2 stars.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await fromMenu(page, 'New game')
      await collectStars(page, 2)
      await pressAndStartAgain(page, 'Break my newest save')
      const auto = await page.evaluate(() => localStorage.getItem('automata:one-more-episode:save:auto') ?? '')
      try {
        JSON.parse(auto)
        throw new Error('The Autosave still reads after "Break my newest save".')
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('The Autosave')) throw error
      }
      await toMenu(page)
      const question = page.getByRole('dialog')
      await press(page, button(page, 'Continue'))
      await question.waitFor({ timeout: 5000 })
      const asked = (await question.innerText()).replace(/\s+/g, ' ')
      for (const words of ['Autosave is damaged', 'Load the save from before it?', 'Load the earlier save', 'Not now'])
        if (!asked.includes(words)) throw new Error(`The question says "${asked}", without "${words}".`)
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
      await press(page, button(page, 'Not now'))
      await question.waitFor({ state: 'hidden', timeout: 5000 })
      if ((await screenNow(page)) !== 'menu') throw new Error(`"Not now" left the shell on "${await screenNow(page)}", not the menu.`)
      if ((await button(page, 'Continue').count()) !== 1) throw new Error('After "Not now" the menu no longer offers Continue.')
      await press(page, button(page, 'Continue'))
      await question.waitFor({ timeout: 5000 })
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))
      await press(page, button(page, 'Load the earlier save'))
      await reaches(page, 'play')
      const back = await game(page)
      if (back.episode !== 'morning' || back.stars !== 2) throw new Error(`The earlier save plays ${back.episode} with ${back.stars} stars, not Morning with 2.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/one-more-episode-break-with-nothing-saved-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, with nothing saved, "Break my newest save" says "Nothing is saved yet. Collect a star first." and the page does not start again.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await toMenu(page)
      await page.evaluate(() => Object.assign(window, { samePage: true }))
      await press(page, button(page, 'Break my newest save'))
      const says = page.locator('.edition-pane .says')
      await says.filter({ hasText: 'Nothing is saved yet. Collect a star first.' }).waitFor({ timeout: 3000 })
      await page.waitForTimeout(500)
      if (!(await page.evaluate(() => (window as { samePage?: boolean }).samePage === true))) throw new Error('The page started again with nothing saved.')
      if ((await screenNow(page)) !== 'menu') throw new Error(`The shell shows "${await screenNow(page)}", not the menu as before.`)
      // A press by mouse or finger hands the keys back at once (review I1): the arrows walk the square in a new game.
      if (await page.evaluate(() => document.activeElement?.closest('.edition-pane') !== null))
        throw new Error('After pressing "Break my newest save" the focus stayed in the pane.')
      await fromMenu(page, 'New game')
      const square = async () =>
        (await shell(page, (automata) => automata.state().entities?.find((thing) => 'walker' in thing)?.position2D)) ?? { x: -1, y: -1 }
      const before = await square()
      await page.keyboard.down('ArrowRight')
      await page.waitForTimeout(500)
      await page.keyboard.up('ArrowRight')
      if ((await square()).x <= before.x) throw new Error('After pressing "Break my newest save" the right arrow did not walk the square.')
      await collectStars(page, 1)
      await page.waitForTimeout(300)
      if ((await page.locator('.edition-pane .says').innerText()).trim() !== '') throw new Error('Once a star was saved the pane still says nothing is saved.')
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/one-more-episode-break-needs-an-earlier-save-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, with one star saved and the game left from the menu, "Break my newest save" breaks nothing: the pane says to collect one more star first, and Continue still plays the star.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await fromMenu(page, 'New game')
      await collectStars(page, 1)
      await page.waitForFunction(() => localStorage.getItem('automata:one-more-episode:save:auto') !== null)
      await page.keyboard.press('Escape')
      await reaches(page, 'pause')
      await press(page, button(page, 'Main menu'))
      const leave = page.locator('.automata-shell .modal [role="dialog"]').getByRole('button', { name: 'Leave', exact: true })
      for (let look = 0; look < 20 && (await screenNow(page)) !== 'menu'; look += 1) {
        // oxlint-disable-next-line no-await-in-loop -- answer the leave question if the shell asks it
        if (await leave.isVisible()) await press(page, leave)
        // oxlint-disable-next-line no-await-in-loop
        await page.waitForTimeout(100)
      }
      await reaches(page, 'menu')
      const saved = await page.evaluate(() => localStorage.getItem('automata:one-more-episode:save:auto'))
      await pressAndStartAgain(page, 'Break my newest save')
      const after = await page.evaluate(() => localStorage.getItem('automata:one-more-episode:save:auto'))
      if (after !== saved) throw new Error('The only save was broken, with nothing earlier to offer.')
      const says = (await page.locator('.edition-pane .says').innerText()).trim()
      if (!says.startsWith('Nothing was broken. Collect one more star first')) throw new Error(`The pane says "${says}", not why nothing was broken.`)
      await fromMenu(page, 'Continue')
      const back = await game(page)
      if (back.stars !== 1) throw new Error(`Continue plays ${back.stars} stars, not the 1 saved.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/one-more-episode-pane-beside-game-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, and in the example's 212 px box (a phone held sideways, 640 by 360), the pane and the game's box never meet; the two edition buttons and the break button are whole on the page, under the game when the screen is upright.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await fromMenu(page, 'New game')
      for (const view of [page.viewportSize(), { width: 640, height: 360 }]) {
        // oxlint-disable-next-line no-await-in-loop -- one size at a time
        if (view) await page.setViewportSize(view)
        // oxlint-disable-next-line no-await-in-loop
        await page.waitForTimeout(300)
        const size = `${view?.width} by ${view?.height}`
        // oxlint-disable-next-line no-await-in-loop
        const [box, pane, ...parts] = await Promise.all([
          boxOf(page.locator('[data-automata="box"]'), "game's box"),
          boxOf(page.locator('.edition-pane'), 'pane'),
          ...['Standard', 'Deluxe', 'Break my newest save'].map((name) => boxOf(button(page, name), `"${name}" button`)),
        ])
        if (meet(box, pane)) throw new Error(`At ${size} the pane ${JSON.stringify(pane)} meets the game's box ${JSON.stringify(box)}.`)
        for (const part of parts) {
          const whole = part.x >= -0.5 && part.y >= -0.5 && part.x + part.width <= (view?.width ?? 0) + 0.5 && part.y + part.height <= (view?.height ?? 0) + 0.5
          if (!whole || part.height < 40) throw new Error(`At ${size} a pane button is not whole on the page, or under 40 px high: ${JSON.stringify(part)}.`)
          if (meet(part, box)) throw new Error(`At ${size} a pane button ${JSON.stringify(part)} meets the game's box.`)
        }
        if (view && view.height > view.width && pane.y < box.y + box.height - 0.5)
          throw new Error(`At ${size}, upright, the pane starts at ${pane.y} px, not under the game (${box.y + box.height} px).`)
        if (view?.height === 360 && Math.round(box.height) < 205)
          throw new Error(`At ${size} the game's box is ${box.height} px high, not about 212.`)
      }
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/one-more-episode-keys-alone-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, with keys alone Tab reaches Standard, Deluxe and "Break my newest save" in turn, keys there never move the square, and Escape hands the keys back: the arrows walk the square again.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await fromMenu(page, 'New game')
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
      const square = async () =>
        (await shell(page, (automata) => automata.state().entities?.find((thing) => 'walker' in thing)?.position2D)) ?? { x: -1, y: -1 }
      const focused = (): Promise<string> => page.evaluate(() => (document.activeElement?.closest('.edition-pane') ? (document.activeElement.textContent ?? '') : ''))
      const reached: string[] = []
      for (let tab = 0; tab < 30 && reached.length < 3; tab += 1) {
        // oxlint-disable-next-line no-await-in-loop -- one key at a time, as a person presses them
        await page.keyboard.press('Tab')
        // oxlint-disable-next-line no-await-in-loop
        const name = (await focused()).trim()
        if (name && !reached.includes(name)) reached.push(name)
      }
      if (reached.join(', ') !== 'Standard, Deluxe, Break my newest save') throw new Error(`Tab reached ${reached.join(', ') || 'nothing'} in the pane.`)
      const before = await square()
      await page.keyboard.down('ArrowLeft')
      await page.waitForTimeout(300)
      await page.keyboard.up('ArrowLeft')
      const after = await square()
      if (after.x !== before.x || after.y !== before.y) throw new Error('An arrow pressed in the pane moved the square.')
      await page.keyboard.press('Escape')
      if ((await screenNow(page)) !== 'play') throw new Error(`Escape in the pane left the game on "${await screenNow(page)}", not play.`)
      await page.keyboard.down('ArrowRight')
      await page.waitForTimeout(500)
      await page.keyboard.up('ArrowRight')
      if ((await square()).x <= after.x) throw new Error('After Escape the right arrow did not walk the square.')
    },
  })),
  {
    id: 'core/one-more-episode-stars-clear-of-hud',
    slice: 'core',
    check: 'At Bigger text 2 with the dyslexia-friendly letters, in the 212 px box (640 by 360) and on a small phone held upright (360 by 640), every star of an episode is drawn clear of the HUD\'s chips (design round I1).',
    kind: 'page',
    game: example,
    profile: 'phone',
    async run(page) {
      await biggestText(page)
      await fromMenu(page, 'New game')
      for (let spot = 0; spot < 3; spot += 1) {
        for (const view of [{ width: 640, height: 360 }, { width: 360, height: 640 }]) {
          // oxlint-disable-next-line no-await-in-loop -- one size at a time
          await page.setViewportSize(view)
          // oxlint-disable-next-line no-await-in-loop
          await page.waitForTimeout(300)
          // oxlint-disable-next-line no-await-in-loop
          const [star, chips] = await Promise.all([starOnPage(page), page.locator('.automata-shell .hud .chip').all()])
          if (chips.length === 0) throw new Error(`At ${view.width} by ${view.height} the HUD shows no chips.`)
          for (const chip of chips) {
            // oxlint-disable-next-line no-await-in-loop
            const box = await boxOf(chip, 'HUD chip')
            if (meet(star, box))
              throw new Error(`At ${view.width} by ${view.height} star ${spot + 1} ${JSON.stringify(star)} is under the chip "${await chip.innerText()}" ${JSON.stringify(box)}.`)
          }
        }
        // oxlint-disable-next-line no-await-in-loop -- the next star shows where this one is collected
        if (spot < 2) await collectStar(page)
      }
    },
  },
  {
    id: 'core/one-more-episode-narrow-pane',
    slice: 'core',
    check: 'In a frame as small as the site\'s on a computer (664 by 520, a pane about 205 px wide), "Standard" and "Deluxe" are each whole in the pane, one over the other, and neither word is cut (design round I3).',
    kind: 'page',
    game: example,
    profile: 'computer',
    async run(page) {
      await page.setViewportSize({ width: 664, height: 520 })
      await toMenu(page)
      const pane = await boxOf(page.locator('.edition-pane'), 'pane')
      if (pane.width > 260) throw new Error(`The pane is ${pane.width} px wide, not narrow (260 px or less): the case proves nothing.`)
      const standard = await boxOf(button(page, 'Standard'), '"Standard" button')
      const deluxe = await boxOf(button(page, 'Deluxe'), '"Deluxe" button')
      for (const [name, part] of [['Standard', standard], ['Deluxe', deluxe]] as const) {
        if (part.x < pane.x - 0.5 || part.x + part.width > pane.x + pane.width + 0.5)
          throw new Error(`"${name}" ${JSON.stringify(part)} is not whole in the pane ${JSON.stringify(pane)}.`)
        // oxlint-disable-next-line no-await-in-loop
        const cut = await button(page, name).evaluate((one) => one.scrollWidth > one.clientWidth + 1)
        if (cut) throw new Error(`The word "${name}" is cut in its button.`)
      }
      if (meet(standard, deluxe) || deluxe.y < standard.y + standard.height - 0.5)
        throw new Error(`"Deluxe" ${JSON.stringify(deluxe)} is not under "Standard" ${JSON.stringify(standard)}.`)
    },
  },
]
