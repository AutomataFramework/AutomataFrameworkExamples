// Wide world (step 10c): a square walks and jumps through a world wider and taller than any screen, to a flag. The
// game fills its box on every screen, sideways and upright, with the part always seen (640 by 360) whole in it;
// "Lines" draws a dashed line round that part. Each case drives the built example as a person would: a finger taps
// where there is touch, a click elsewhere, keys and a pad. Every number is measured on the page: boxes by their
// places, colours from a picture of the page. Spec: Framework
// `docs/superpowers/specs/2026-12-16-step-10c-fill-the-whole-screen-design.md`, criterion 19.
import type { Locator, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { pressToTry } from '../../ready.ts'
import { closeNotice, looksApart } from '../../screen.ts'

type Box = { x: number; y: number; width: number; height: number }
type Thing = { position2D: { x: number; y: number }; walker?: unknown }
type Inputs = { down: string[]; sticks: Record<string, [number, number]> }
type Seen = { scale: number; canvas: { left: number; top: number; width: number; height: number }; view: { left: number; top: number } }
type Replay = { tick: number; last: number; same: boolean | null }
type Shell = {
  screen(): string
  send(event: string): void
  feedRuns(runs: [number, Inputs[]][]): void
  view(): Seen
  replay(): Replay | null
  state(): { tick: number; game: { stars: number; lines: boolean }; entities?: Thing[] }
}

const example = 'examples/core-wide-world'
/** The game's size in `automata.json`: the part every screen shows whole. */
const size = { width: 640, height: 360 }
/** The colour "Lines" draws in. */
const lineColour = [255, 255, 255]

const shell = <Result>(page: Page, read: (api: Shell) => Result): Promise<Result> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<Result>
const screenNow = (page: Page): Promise<string> => shell(page, (automata) => automata.screen())
const game = (page: Page) => shell(page, (automata) => automata.state().game)
const touchScreen = (page: Page): Promise<boolean> => page.evaluate(() => navigator.maxTouchPoints > 0)
const square = async (page: Page): Promise<{ x: number; y: number }> =>
  (await shell(page, (automata) => automata.state().entities?.find((thing) => 'walker' in thing)?.position2D)) ?? { x: -1, y: -1 }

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

/** Waits for `count` more of the game's ticks. */
async function ticks(page: Page, count: number): Promise<void> {
  const from = await shell(page, (automata) => automata.state().tick)
  await page.waitForFunction(
    (until) => (window as unknown as { __automata: Shell }).__automata.state().tick >= until,
    from + count,
    { timeout: 10_000 },
  )
}

/** Presses `part` the way this profile does: a finger's tap where there is touch, else a click. */
async function press(page: Page, part: Locator): Promise<void> {
  if (await touchScreen(page)) await part.tap()
  else await part.click()
}
const button = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true })

/** From the menu (past "Go on" under "Pick your language" and the no-graphics-card notice), a new game in play. */
async function newGame(page: Page): Promise<void> {
  for (const started = Date.now(); Date.now() - started < 15_000; ) {
    // oxlint-disable-next-line no-await-in-loop -- a look a few times a second until the menu shows
    if ((await screenNow(page)) === 'menu') break
    const answer = page.getByRole('button', { name: 'Go on', exact: true })
    // oxlint-disable-next-line no-await-in-loop
    if (await answer.isVisible()) await press(page, answer)
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(100)
  }
  await reaches(page, 'menu')
  await closeNotice(page)
  await press(page, button(page, 'New game'))
  await reaches(page, 'play')
}

const boxOf = async (part: Locator, name: string): Promise<Box> => {
  const box = await part.boundingBox()
  if (!box) throw new Error(`The ${name} is not on the page.`)
  return box
}
const meet = (one: Box, two: Box): boolean =>
  one.x < two.x + two.width - 0.5 && two.x < one.x + one.width - 0.5 && one.y < two.y + two.height - 0.5 && two.y < one.y + one.height - 0.5
const whole = (part: Box, inside: Box): boolean =>
  part.x >= inside.x - 0.5 &&
  part.y >= inside.y - 0.5 &&
  part.x + part.width <= inside.x + inside.width + 0.5 &&
  part.y + part.height <= inside.y + inside.height + 0.5
const said = (box: Box): string => `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}x${Math.round(box.height)}`

/** Where the part always seen is on the page, from the test API's `view()`: the scale, the canvas's box and the view. */
async function alwaysSeen(page: Page): Promise<Box> {
  const seen = await shell(page, (automata) => automata.view())
  return {
    x: seen.canvas.left - seen.view.left * seen.scale,
    y: seen.canvas.top - seen.view.top * seen.scale,
    width: size.width * seen.scale,
    height: size.height * seen.scale,
  }
}

/** The colours at `points` of the page, from a picture of it: what the player sees. */
async function colours(page: Page, points: [number, number][]): Promise<number[][]> {
  const shot = (await page.screenshot()).toString('base64')
  return page.evaluate(
    async ([png, at]) => {
      const image = new Image()
      image.src = `data:image/png;base64,${png}`
      await image.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
      const pen = canvas.getContext('2d') as CanvasRenderingContext2D
      pen.drawImage(image, 0, 0)
      const scale = image.width / innerWidth
      return at.map(([x, y]) => [...pen.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data].slice(0, 3))
    },
    [shot, points] as const,
  )
}
const black = (colour: number[]): boolean => colour.every((value) => value <= 24)
const near = (colour: number[], wanted: number[], by = 40): boolean =>
  colour.every((value, index) => Math.abs(value - (wanted[index] ?? 0)) <= by)

/** The four corners of `box`, 3 px in. */
const corners = (box: Box): [number, number][] => [
  [box.x + 3, box.y + 3],
  [box.x + box.width - 4, box.y + 3],
  [box.x + 3, box.y + box.height - 4],
  [box.x + box.width - 4, box.y + box.height - 4],
]

/** The profile's own screen held sideways, then upright. */
type Way = { name: string; width: number; height: number }
function turns(page: Page): [Way, Way] {
  const own = page.viewportSize() ?? { width: 1280, height: 720 }
  const [short, long] = [Math.min(own.width, own.height), Math.max(own.width, own.height)]
  return [
    { name: 'sideways', width: long, height: short },
    { name: 'upright', width: short, height: long },
  ]
}

/** Turns the page to `way` and waits until the picture has been fitted to it. */
async function turn(page: Page, way: { width: number; height: number }): Promise<void> {
  await page.setViewportSize(way)
  // Frames, not ticks: the game's clock stands still on the win card while its replay shows.
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        let left = 6
        const next = () => (--left === 0 ? done() : requestAnimationFrame(next))
        requestAnimationFrame(next)
      }),
  )
}

/** Whether the dashed line of "Lines" shows at the top left corner of the part always seen. */
async function linesShow(page: Page): Promise<boolean> {
  const always = await alwaysSeen(page)
  const scale = always.width / size.width
  const [corner] = (await colours(page, [[always.x + 1 * scale, always.y + 1 * scale]])) as [number[]]
  return near(corner, lineColour)
}

/** Checks one press of "Lines" by `pressLines` turns the line on, whole on screen and of the game's shape, and a second off. */
async function linesByOnePress(page: Page, how: string, pressLines: () => Promise<void>): Promise<void> {
  if ((await game(page)).lines) throw new Error(`Before ${how}, "Lines" is already on.`)
  if (await linesShow(page)) throw new Error(`Before ${how}, the line already shows.`)
  await pressLines()
  await ticks(page, 4)
  if (!(await game(page)).lines) throw new Error(`${how} did not turn "Lines" on.`)
  if (!(await linesShow(page))) throw new Error(`After ${how}, "Lines" is on but no line shows at the part's corner.`)
  const always = await alwaysSeen(page)
  const gameBox = await boxOf(page.locator('[data-automata="box"]'), "game's box")
  if (!whole(always, gameBox)) throw new Error(`After ${how}, the lined part ${said(always)} is not whole in the game's box ${said(gameBox)}.`)
  if (Math.abs(always.width / always.height - size.width / size.height) > 0.01)
    throw new Error(`After ${how}, the lined part is ${said(always)}, not the game's own shape (640 by 360).`)
  await pressLines()
  await ticks(page, 4)
  if ((await game(page)).lines || (await linesShow(page))) throw new Error(`A second ${how} did not turn "Lines" off.`)
}

/** A pad the page can read, as the framework's own tests stand one in: 17 buttons, 4 axes, `window.__pad`. */
async function standInPad(page: Page): Promise<void> {
  await page.context().addInitScript(() => {
    const pad = {
      id: 'stand-in pad',
      index: 0,
      connected: true,
      mapping: 'standard',
      timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    }
    Object.assign(window, { __pad: pad })
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad, null, null, null] })
  })
  await page.reload()
  await pressToTry(page)
}

/** Holds the pad's button `index` down for a few ticks, then lets it go. */
async function padPress(page: Page, index: number): Promise<void> {
  const hold = (down: boolean) =>
    page.evaluate(
      ([at, pressed]) => {
        const pad = (window as unknown as { __pad: { buttons: { pressed: boolean; value: number }[] } }).__pad
        Object.assign(pad.buttons[at] ?? {}, { pressed, value: pressed ? 1 : 0 })
      },
      [index, down] as const,
    )
  await hold(true)
  await ticks(page, 4)
  await hold(false)
}

const sizes: ProfileName[] = ['phone', 'tablet', 'computer']
const forEachSize = (make: (profile: ProfileName) => Case): Case[] => sizes.map(make)
const at = (profile: ProfileName) => (profile === 'phone' ? 'small phone' : profile)

/** Walks right on the ground to the flag, one run the shell records: about 9 s of play. */
const toTheFlag: [number, Inputs[]][] = [
  [30, [{ down: [], sticks: {} }]],
  [520, [{ down: [], sticks: { move: [1, 0] } }]],
]

export const cases: Case[] = [
  ...forEachSize((profile) => ({
    id: `core/wide-world-seen-apart-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, a new game plays under the HUD's "Stars 0": holding right, the square walks, seen 0.5 s and 3.5 s apart.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await newGame(page)
      await page.keyboard.down('ArrowRight')
      const [one, two] = await looksApart(page, () => square(page))
      await page.keyboard.up('ArrowRight')
      if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
      if (two.seen.x <= one.seen.x) throw new Error(`The square stood at x ${one.seen.x} for 3 s while walking right.`)
      if (one.shot.equals(two.shot)) throw new Error('The game looks just the same 3 s apart while the square walks.')
      const hud = (await page.locator('.automata-shell .hud').innerText()).replace(/\s+/g, ' ')
      if (!hud.includes('Stars 0')) throw new Error(`The HUD says "${hud}", not "Stars 0".`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/wide-world-fills-its-box-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, sideways and upright, the picture covers the game's box to the pixel, the part always seen is whole in it, and no corner of the box is black.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await newGame(page)
      for (const way of turns(page)) {
        // oxlint-disable-next-line no-await-in-loop -- one way at a time
        await turn(page, way)
        // oxlint-disable-next-line no-await-in-loop
        const [gameBox, canvas, always] = await Promise.all([
          boxOf(page.locator('[data-automata="box"]'), "game's box"),
          boxOf(page.locator('[data-automata="box"] canvas').first(), 'picture'),
          alwaysSeen(page),
        ])
        const differs = ['x', 'y', 'width', 'height'].some((side) => Math.abs(canvas[side as keyof Box] - gameBox[side as keyof Box]) > 0.5)
        if (differs) throw new Error(`${way.name}: the picture ${said(canvas)} does not cover the game's box ${said(gameBox)}.`)
        if (!whole(always, gameBox)) throw new Error(`${way.name}: the part always seen ${said(always)} is not whole in the box ${said(gameBox)}.`)
        // oxlint-disable-next-line no-await-in-loop
        const found = await colours(page, corners(gameBox))
        for (const [index, colour] of found.entries())
          if (black(colour)) throw new Error(`${way.name}: corner ${index + 1} of the game's box is black (${colour.join(', ')}).`)
      }
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/wide-world-lines-${profile}`,
    slice: 'core',
    check:
      profile === 'computer'
        ? 'On the computer, L and then a pad\'s Y each turn "Lines" on: a dashed line round a box of the game\'s own shape, whole on screen; a second press turns it off.'
        : `On the ${at(profile)}, sideways and upright, a tap on the on-screen "Lines" button turns on a dashed line round a box of the game's own shape, whole on screen; a second tap turns it off.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      if (profile === 'computer') {
        await standInPad(page)
        await newGame(page)
        await linesByOnePress(page, 'a press of L', () => page.keyboard.press('KeyL'))
        await linesByOnePress(page, "a press of the pad's Y", () => padPress(page, 3))
        return
      }
      await newGame(page)
      const lines = page.locator('.automata-shell .touch .pad').filter({ has: page.getByText(/^(Lines|L)$/) })
      for (const way of turns(page)) {
        // oxlint-disable-next-line no-await-in-loop -- one way at a time
        await turn(page, way)
        // oxlint-disable-next-line no-await-in-loop
        await lines.waitFor({ state: 'visible', timeout: 10_000 })
        // oxlint-disable-next-line no-await-in-loop
        await linesByOnePress(page, `a tap on "Lines" held ${way.name}`, () => lines.tap())
      }
    },
  })),
  ...([
    ['en', 'English', 'Go on', ['New game', 'Settings']],
    ['es', 'Español', 'Seguir', ['Juego nuevo', 'Ajustes']],
  ] as const).map(
    ([code, language, goOn, names]): Case => ({
      id: `core/wide-world-menu-fits-in-212-box-${code}`,
      slice: 'core',
      check: `In ${code === 'en' ? 'English' : 'Spanish'}, in the example's 212 px box (640 by 360 with the top bar and the strip), the menu does not scroll and "${names[0]}" and "${names[1]}" are each whole in the game's box.`,
      kind: 'page',
      game: example,
      profile: 'phone',
      async run(page) {
        await page.setViewportSize({ width: 640, height: 360 })
        await reaches(page, 'pick-language')
        await press(page, page.getByText(language, { exact: true }).first())
        await press(page, button(page, goOn))
        await reaches(page, 'menu')
        await closeNotice(page)
        const gameBox = await boxOf(page.locator('[data-automata="box"]'), "game's box")
        if (Math.round(gameBox.height) > 220) throw new Error(`The game's box is ${gameBox.height} px high, not about 212: the case proves nothing.`)
        for (const name of names) {
          // oxlint-disable-next-line no-await-in-loop -- one button after the other
          const one = await boxOf(button(page, name), `"${name}"`)
          if (!whole(one, gameBox)) throw new Error(`"${name}" ${said(one)} is not whole in the game's box ${said(gameBox)}.`)
        }
        // The menu's own list must not scroll: a button scrolled to is still under the fade before the scroll.
        const over = await button(page, names[0]).evaluate((start) => {
          for (let part = start.parentElement; part; part = part.parentElement)
            if (part.scrollHeight > part.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(part).overflowY))
              return part.scrollHeight - part.clientHeight
          return 0
        })
        if (over > 0) throw new Error(`The menu's list scrolls: it is ${over} px taller than its room.`)
      },
    }),
  ),
  ...(['phone', 'tablet'] as ProfileName[]).map(
    (profile): Case => ({
      id: `core/wide-world-controls-apart-in-212-box-${profile}`,
      slice: 'core',
      check: `On the ${at(profile)}, in the example's 212 px box (640 by 360 with the top bar and the strip), the stick, "Jump" and "Lines" are each whole in the game's box and no two of them meet.`,
      kind: 'page',
      game: example,
      profile,
      async run(page) {
        await page.setViewportSize({ width: 640, height: 360 })
        await newGame(page)
        await ticks(page, 6)
        const gameBox = await boxOf(page.locator('[data-automata="box"]'), "game's box")
        if (Math.round(gameBox.height) > 220) throw new Error(`The game's box is ${gameBox.height} px high, not about 212: the case proves nothing.`)
        const pads = await page.locator('.automata-shell .touch .pad').all()
        if (pads.length < 3) throw new Error(`Only ${pads.length} on-screen controls show, not the stick, "Jump" and "Lines".`)
        const boxes = await Promise.all(pads.map((pad, index) => boxOf(pad, `control ${index + 1}`)))
        for (const [index, one] of boxes.entries()) {
          if (!whole(one, gameBox)) throw new Error(`Control ${index + 1} ${said(one)} is not whole in the game's box ${said(gameBox)}.`)
          for (const [other, two] of boxes.entries())
            if (other > index && meet(one, two)) throw new Error(`Controls ${index + 1} ${said(one)} and ${other + 1} ${said(two)} meet.`)
        }
      },
    }),
  ),
  ...forEachSize((profile) => ({
    id: `core/wide-world-same-replay-two-shapes-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, a walk to the flag wins; its replay, watched sideways and then upright, ends on the round's own state hash both times.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      const [sideways, upright] = turns(page)
      await page.setViewportSize(sideways)
      await newGame(page)
      await page.evaluate(`window.__automata.feedRuns(${JSON.stringify(toTheFlag)})`)
      await reaches(page, 'win', 30_000)
      await press(page, button(page, 'Watch the replay'))
      const ended: (boolean | null)[] = []
      for (const [index, way] of [sideways, upright].entries()) {
        // oxlint-disable-next-line no-await-in-loop -- one shape at a time, the same replay
        if (index > 0) await turn(page, way)
        // oxlint-disable-next-line no-await-in-loop
        if (index > 0) await press(page, page.locator('.replay-bar button.play'))
        // oxlint-disable-next-line no-await-in-loop
        await page.waitForFunction(
          () => {
            const now = (window as unknown as { __automata: Shell }).__automata.replay()
            return now !== null && now.tick < now.last
          },
          null,
          { timeout: 10_000 },
        )
        // oxlint-disable-next-line no-await-in-loop
        await page.waitForFunction(
          () => {
            const now = (window as unknown as { __automata: Shell }).__automata.replay()
            return now !== null && now.tick === now.last && now.same !== null
          },
          null,
          { timeout: 30_000 },
        )
        // oxlint-disable-next-line no-await-in-loop
        ended.push((await shell(page, (automata) => automata.replay()))?.same ?? null)
      }
      if (ended.join() !== 'true,true') throw new Error(`The replay ended on the round's own hash: ${ended.join(' sideways, ')} upright.`)
    },
  })),
]
