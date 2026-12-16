// Change it live (step 9): a square catches stars, and the pane beside the game changes its level file while it plays.
// Each case drives the built example as a person would: a finger taps where there is touch, a click elsewhere, keys
// typed into the text, and a held finger on the picture fed through the test API so the walk is the same every time.
// Spec: Framework `docs/superpowers/specs/2026-12-09-step-9-content-files-design.md`, criterion 16.
import type { Locator, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { closeNotice, looksApart } from '../../screen.ts'

type Thing = { position2D: { x: number; y: number }; walker?: unknown; star?: { spot: number } }
type Inputs = { down: string[]; sticks: Record<string, [number, number]> }
type Shell = {
  screen(): string
  hud(): { values: string[] }
  feedRuns(runs: [number, Inputs[]][]): void
  state(): { tick: number; game: { caught: number[] }; entities?: Thing[] }
}
type Box = { x: number; y: number; width: number; height: number }

const shell = <Result>(page: Page, read: (api: Shell) => Result): Promise<Result> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<Result>
const screenNow = (page: Page): Promise<string> => shell(page, (automata) => automata.screen())
const touchScreen = (page: Page): Promise<boolean> => page.evaluate(() => navigator.maxTouchPoints > 0)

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

/** From "Click to try" to a new game, past "Go on" under "Pick your language" and the no-graphics-card notice. */
async function newGame(page: Page): Promise<void> {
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
  await press(page, page.getByRole('button', { name: 'New game', exact: true }))
  await reaches(page, 'play')
}

const pick = (page: Page): Locator => page.locator('.live-pane select')
const text = (page: Page): Locator => page.locator('.live-pane textarea')
const says = async (page: Page): Promise<string> => (await page.locator('.live-pane .says').innerText()).replace(/\s+/g, ' ')

/** Picks a file from the drop-down by its name, after a finger's tap or a click on it, and waits for its text. */
async function pickFile(page: Page, name: string): Promise<void> {
  await press(page, pick(page))
  await pick(page).selectOption({ label: name })
  await page.keyboard.press('Escape') // the pane's own: it hands the keys back to the game, and does not pause
  await page.waitForFunction(
    (wanted) => document.querySelector<HTMLSelectElement>('.live-pane select')?.selectedOptions[0]?.textContent === wanted,
    name,
  )
  await page.waitForTimeout(300)
}

/** Where the square is now. */
async function square(page: Page): Promise<{ x: number; y: number }> {
  const at = await shell(page, (automata) => automata.state().entities?.find((thing) => 'walker' in thing)?.position2D ?? null)
  if (!at) throw new Error('The world holds no square.')
  return at
}

/** Feeds `runs` and waits until they are played. */
async function feed(page: Page, runs: [number, Inputs[]][]): Promise<void> {
  const start = await shell(page, (automata) => automata.state().tick)
  const ticks = runs.reduce((sum, [count]) => sum + count, 0)
  await page.evaluate(`window.__automata.feedRuns(${JSON.stringify(runs)})`)
  await page.waitForFunction(
    (until) => (window as unknown as { __automata: Shell }).__automata.state().tick >= until,
    start + ticks,
    { timeout: 20_000 },
  )
}

/** How far the square goes in a tick: pushed right for 20 ticks from where it is, the distance read and divided. */
async function pixelsPerTick(page: Page): Promise<number> {
  await feed(page, [[20, [{ down: [], sticks: { move: [-1, 0] } }]]]) // first back to the left, so there is room
  const from = await square(page)
  await feed(page, [[20, [{ down: [], sticks: { move: [1, 0] } }]]])
  return ((await square(page)).x - from.x) / 20
}

const starsShown = async (page: Page): Promise<string> => (await shell(page, (automata) => automata.hud().values[0])) ?? ''
const starsOut = async (page: Page): Promise<number> =>
  (await shell(page, (automata) => automata.state().entities?.filter((thing) => 'star' in thing).length)) ?? 0

const boxOf = async (part: Locator, name: string): Promise<Box> => {
  const box = await part.boundingBox()
  if (!box) throw new Error(`The ${name} is not on the page.`)
  return box
}
const meet = (one: Box, two: Box): boolean =>
  one.x < two.x + two.width - 0.5 && two.x < one.x + one.width - 0.5 && one.y < two.y + two.height - 0.5 && two.y < one.y + one.height - 0.5

const game = 'examples/core-change-it-live'
const sizes: ProfileName[] = ['phone', 'tablet', 'computer']
const forEachSize = (make: (profile: ProfileName) => Case): Case[] => sizes.map(make)
/** A finger held on a point of the picture: the square walks to it. */
const to = (x: number, y: number): Inputs => ({ down: ['pointer'], sticks: { pointer: [x, y] } })

export const cases: Case[] = [
  ...forEachSize((profile) => ({
    id: `core/change-it-live-seen-apart-${profile}`,
    slice: 'core',
    check: `On the ${profile}, a new game plays under the HUD's "Stars 0 / 3": walking, the square moves, seen 0.5 s and 3.5 s apart, and the pane says "All good." beside or under it.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      await page.keyboard.down('ArrowUp')
      const [one, two] = await looksApart(page, () => square(page))
      await page.keyboard.up('ArrowUp')
      if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
      if (one.seen.y === two.seen.y) throw new Error(`The square stood at y ${one.seen.y} for 3 s while walking.`)
      if (one.shot.equals(two.shot)) throw new Error('The game looks just the same 3 s apart while the square walks.')
      const hud = (await page.locator('.automata-shell .hud').innerText()).replace(/\s+/g, ' ')
      if (!hud.includes('Stars 0 / 3')) throw new Error(`The HUD says "${hud}", not "Stars 0 / 3".`)
      const line = await says(page)
      if (!line.startsWith('All good.')) throw new Error(`Under the text the pane says "${line}", not "All good."`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/change-it-live-busy-day-${profile}`,
    slice: 'core',
    check: `On the ${profile}, with one star caught, picking "Busy day" gives nine stars and a faster square (pixels a tick read before and after), the star caught stays caught ("1 / 9", eight out) and the square stays where it was.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      await feed(page, [[90, [to(115, 108)]]]) // to the first star
      if ((await starsShown(page)) !== '1 / 3') throw new Error(`After walking to the first star the HUD shows "${await starsShown(page)}", not "1 / 3".`)
      const calm = await pixelsPerTick(page)
      const before = await square(page)
      await pickFile(page, 'Busy day')
      const after = await square(page)
      if (Math.abs(after.x - before.x) > 0.5 || Math.abs(after.y - before.y) > 0.5)
        throw new Error(`The square moved from ${JSON.stringify(before)} to ${JSON.stringify(after)} when the file changed.`)
      if ((await starsShown(page)) !== '1 / 9') throw new Error(`After "Busy day" the HUD shows "${await starsShown(page)}", not "1 / 9".`)
      if ((await starsOut(page)) !== 8) throw new Error(`After "Busy day" ${await starsOut(page)} stars are out, not 8.`)
      const busy = await pixelsPerTick(page)
      if (Math.round(calm) !== 4 || Math.round(busy) !== 9)
        throw new Error(`The square went ${calm} pixels a tick on Calm night and ${busy} on Busy day, not 4 and 9.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/change-it-live-mistake-named-${profile}`,
    slice: 'core',
    check: `On the ${profile}, picking "One with a mistake" shows "Line 7:" with the plain-words fix and "The game keeps the last good file.", marks line 7 in view, and the square keeps its speed.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      await pickFile(page, 'One with a mistake')
      const line = await says(page)
      const wanted = 'Line 7: "speed" should be a number, not "fast". Write it like 4, with no quotes. The game keeps the last good file.'
      if (line !== wanted) throw new Error(`Under the text the pane says "${line}", not "${wanted}".`)
      const marked = page.locator('.live-pane .lines b')
      if ((await marked.innerText()).trim() !== '7') throw new Error(`The line marked is "${await marked.innerText()}", not 7.`)
      const [area, mark] = await Promise.all([boxOf(text(page), 'text'), boxOf(marked, 'mark')])
      if (mark.y < area.y || mark.y + mark.height > area.y + area.height) throw new Error('Line 7 is marked out of view.')
      const speed = await pixelsPerTick(page)
      if (Math.round(speed) !== 4) throw new Error(`With the mistake the square went ${speed} pixels a tick, not 4 as before.`)
      if ((await screenNow(page)) !== 'play') throw new Error(`The game shows "${await screenNow(page)}", not play.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/change-it-live-typed-speed-${profile}`,
    slice: 'core',
    check: `On the ${profile}, typing 9 for the speed on line 7 (a finger's tap or a click in the text, then keys) says "All good." and the square goes 9 pixels a tick; the keys typed never moved it.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      await press(page, text(page))
      const before = await square(page)
      await page.keyboard.press('Control+Home')
      for (let line = 1; line < 7; line += 1) await page.keyboard.press('ArrowDown')
      await page.keyboard.press('End')
      await page.keyboard.press('ArrowLeft')
      await page.keyboard.press('Backspace')
      await page.keyboard.type('9')
      const after = await square(page)
      if (after.x !== before.x || after.y !== before.y) throw new Error('Keys typed in the text moved the square.')
      const line = await says(page)
      if (!line.startsWith('All good.')) throw new Error(`After typing 9 the pane says "${line}", not "All good."`)
      await page.keyboard.press('Escape')
      if ((await screenNow(page)) !== 'play') throw new Error(`Escape in the text left the game on "${await screenNow(page)}", not play.`)
      const speed = await pixelsPerTick(page)
      if (Math.round(speed) !== 9) throw new Error(`After typing 9 the square went ${speed} pixels a tick.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/change-it-live-pane-beside-game-${profile}`,
    slice: 'core',
    check: `On the ${profile}, and in the example's 212 px box (a phone held sideways, 640 by 360), the pane and the game's box never meet; the drop-down, the text and the line under it are whole on the page, under the game when the screen is upright.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      const views = [page.viewportSize(), { width: 640, height: 360 }]
      for (const view of views) {
        // oxlint-disable-next-line no-await-in-loop -- one size at a time
        if (view) await page.setViewportSize(view)
        // oxlint-disable-next-line no-await-in-loop
        await page.waitForTimeout(300)
        const size = `${view?.width} by ${view?.height}`
        // oxlint-disable-next-line no-await-in-loop
        const [box, pane, select, area, line] = await Promise.all([
          boxOf(page.locator('[data-automata="box"]'), "game's box"),
          boxOf(page.locator('.live-pane'), 'pane'),
          boxOf(pick(page), 'drop-down'),
          boxOf(text(page), 'text'),
          boxOf(page.locator('.live-pane .says'), 'line under the text'),
        ])
        if (meet(box, pane)) throw new Error(`At ${size} the pane ${JSON.stringify(pane)} meets the game's box ${JSON.stringify(box)}.`)
        for (const [name, part] of [['drop-down', select], ['text', area], ['line under the text', line]] as const) {
          const whole = part.x >= -0.5 && part.y >= -0.5 && part.x + part.width <= (view?.width ?? 0) + 0.5 && part.y + part.height <= (view?.height ?? 0) + 0.5
          if (!whole || part.height < 20) throw new Error(`At ${size} the ${name} is not whole on the page: ${JSON.stringify(part)}.`)
        }
        if (view && view.height > view.width && pane.y < box.y + box.height - 0.5)
          throw new Error(`At ${size}, upright, the pane starts at ${pane.y} px, not under the game (${box.y + box.height} px).`)
        if (view?.height === 360 && Math.round(box.height) < 205)
          throw new Error(`At ${size} the game's box is ${box.height} px high, not about 212.`)
      }
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/change-it-live-keys-alone-${profile}`,
    slice: 'core',
    check: `On the ${profile}, with keys alone: Tab reaches the drop-down (its arrows change the file, not the square), then the text; Escape hands the keys back, and the arrows walk the square again.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
      for (let tab = 0; tab < 30; tab += 1) {
        // oxlint-disable-next-line no-await-in-loop -- one key at a time, as a person presses them
        await page.keyboard.press('Tab')
        // oxlint-disable-next-line no-await-in-loop
        if (await pick(page).evaluate((select) => select === document.activeElement)) break
      }
      if (!(await pick(page).evaluate((select) => select === document.activeElement))) throw new Error('Tab never reached the drop-down.')
      const before = await square(page)
      await page.keyboard.press('ArrowDown')
      await page.waitForFunction(() => document.querySelector<HTMLSelectElement>('.live-pane select')?.value === '1')
      await page.waitForTimeout(300)
      if ((await starsShown(page)) !== '0 / 9') throw new Error(`After the drop-down's arrow the HUD shows "${await starsShown(page)}", not "0 / 9" (Busy day).`)
      const after = await square(page)
      if (after.x !== before.x || after.y !== before.y) throw new Error("The drop-down's arrow moved the square.")
      await page.keyboard.press('Tab')
      if (!(await text(page).evaluate((area) => area === document.activeElement))) throw new Error('Tab from the drop-down did not reach the text.')
      await page.keyboard.press('Escape')
      if ((await screenNow(page)) !== 'play') throw new Error(`Escape in the text left the game on "${await screenNow(page)}", not play.`)
      await page.keyboard.down('ArrowLeft')
      await page.waitForTimeout(500)
      await page.keyboard.up('ArrowLeft')
      if ((await square(page)).x >= after.x) throw new Error('After Escape the left arrow did not walk the square.')
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/change-it-live-file-did-not-come-${profile}`,
    slice: 'core',
    check: `On the ${profile}, a ready-made file that does not come (no network, then the server's "no") puts the drop-down back and says "That file did not open. Try again."; picked again once it can come, it is taken; and of two picks, the later one wins even when the first comes last.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      const choose = async (name: string): Promise<void> => {
        await press(page, pick(page))
        await pick(page).selectOption({ label: name })
        await page.keyboard.press('Escape')
      }
      const chosen = (): Promise<string> => pick(page).evaluate((select: HTMLSelectElement) => select.selectedOptions[0]?.textContent ?? '')
      const calmStill = async (how: string): Promise<void> => {
        await page.waitForFunction(() => document.querySelector('.live-pane .says')?.textContent?.includes('That file did not open.'))
        if ((await chosen()) !== 'Calm night') throw new Error(`${how}, the drop-down says "${await chosen()}", not "Calm night" again.`)
        if (!(await text(page).inputValue()).includes('#1e2b55')) throw new Error(`${how}, the text is no longer Calm night's.`)
        if ((await starsShown(page)) !== '0 / 3') throw new Error(`${how}, the HUD shows "${await starsShown(page)}", not "0 / 3".`)
      }
      await page.route('**/ready-made/busy-day.json', (route) => route.abort())
      await choose('Busy day')
      await calmStill('With no network')
      await page.unroute('**/ready-made/busy-day.json')
      await page.route('**/ready-made/busy-day.json', (route) => route.fulfill({ status: 500, body: 'Internal error' }))
      await choose('Busy day')
      await page.waitForTimeout(300)
      await calmStill('With the server saying no')
      await page.unroute('**/ready-made/busy-day.json')
      await pickFile(page, 'Busy day')
      if ((await starsShown(page)) !== '0 / 9') throw new Error(`Picked again once it can come, Busy day gives "${await starsShown(page)}", not "0 / 9".`)
      await page.route('**/ready-made/giant-square.json', async (route) => {
        await new Promise((done) => setTimeout(done, 2000))
        await route.continue()
      })
      await choose('Giant square')
      await pickFile(page, 'Calm night')
      await page.waitForTimeout(2500) // Giant square comes now, after Calm night
      if ((await chosen()) !== 'Calm night') throw new Error(`The slow Giant square came last and the drop-down says "${await chosen()}".`)
      if (!(await text(page).inputValue()).includes('#1e2b55')) throw new Error('The slow Giant square came last and took the text.')
      if ((await starsShown(page)) !== '0 / 3') throw new Error(`The slow Giant square came last and the HUD shows "${await starsShown(page)}".`)
    },
  })),
]
