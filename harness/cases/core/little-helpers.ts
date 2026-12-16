// Little helpers (step 10a): a square whose movement is one state machine (Standing and Walking under On foot, with
// Dashing, Opening and Hurt pushed and popped) beside a second one (holding nothing, holding the star). Each case drives
// the built example as a person would: keys, a pad, or a finger on the on-screen stick, the Dash button, the hint
// buttons and a thing's ring. Every number is read from the page or the test API. Spec: Framework
// `docs/superpowers/specs/2026-12-16-step-10a-game-helpers-design.md`, criterion 23.
import type { CDPSession, Locator, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { pressToTry } from '../../ready.ts'
import { closeNotice, looksApart } from '../../screen.ts'

type Box = { x: number; y: number; width: number; height: number }
type Thing = { position2D: { x: number; y: number }; walker?: true; chest?: { open: boolean }; sign?: { read: boolean } }
type Helpers = { moving: string[]; holding: string[]; lit: number; opened: number; hearts: number; timeLeft: number }
type Inputs = { down: string[]; sticks: Record<string, [number, number]> }
type Replay = { tick: number; last: number; same: boolean | null }
type Shell = {
  screen(): string
  hash(): string
  loaded: string | null
  feedRuns(runs: [number, Inputs[]][]): void
  replay(): Replay | null
  state(): { tick: number; game: Helpers; entities?: Thing[] }
}

const example = 'examples/core-little-helpers'
/** Where the spike stands and how wide its half is, in the game's pixels (`game.ts`). */
const spike = { x: 582, half: 15 }

const shell = <Result>(page: Page, read: (api: Shell) => Result): Promise<Result> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<Result>
const screenNow = (page: Page): Promise<string> => shell(page, (automata) => automata.screen())
const game = (page: Page): Promise<Helpers> => shell(page, (automata) => automata.state().game)
const things = (page: Page): Promise<Thing[]> => shell(page, (automata) => automata.state().entities ?? [])
const touchScreen = (page: Page): Promise<boolean> => page.evaluate(() => navigator.maxTouchPoints > 0)
const button = (page: Page, name: string | RegExp): Locator =>
  page.getByRole('button', { name, exact: typeof name === 'string' }).first()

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

/** Waits until `seen` holds of the game's own numbers, and says what they were if it never does. */
async function until(page: Page, what: string, seen: string, timeout = 10_000): Promise<void> {
  try {
    await page.waitForFunction(`(() => { const game = window.__automata.state().game; return ${seen} })()`, null, { timeout })
  } catch {
    throw new Error(`${what} never happened: the game is ${JSON.stringify(await game(page))}.`)
  }
}
/** Waits until the square's movement has `name` on top. */
const onTop = (page: Page, name: string, timeout?: number) =>
  until(page, `"${name}" on top of the movement`, `game.moving.at(-1) === ${JSON.stringify(name)}`, timeout)

/** Presses `part` the way this profile does: a finger's tap where there is touch, else a click. */
async function press(page: Page, part: Locator): Promise<void> {
  if (await touchScreen(page)) await part.tap()
  else await part.click()
}

/** From the first screen (past "Go on" under "Pick your language", "Play upright anyway" and the notice), the menu. */
async function toMenu(page: Page): Promise<void> {
  for (const started = Date.now(); Date.now() - started < 15_000; ) {
    // oxlint-disable-next-line no-await-in-loop -- a look a few times a second until the menu shows
    if ((await screenNow(page)) === 'menu') break
    for (const name of ['Go on', 'Play upright anyway']) {
      const answer = page.getByText(name, { exact: true }).first()
      // oxlint-disable-next-line no-await-in-loop
      if (await answer.isVisible()) await press(page, answer)
    }
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(100)
  }
  await reaches(page, 'menu')
  await closeNotice(page)
}
async function newGame(page: Page): Promise<void> {
  await toMenu(page)
  await press(page, button(page, 'New game'))
  await reaches(page, 'play')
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
const padButton = (page: Page, index: number, pressed: boolean) =>
  page.evaluate(
    ([at, down]) => {
      const pad = (window as unknown as { __pad: { buttons: { pressed: boolean; value: number }[] } }).__pad
      Object.assign(pad.buttons[at] ?? {}, { pressed: down, value: down ? 1 : 0 })
    },
    [index, pressed] as const,
  )
const padStick = (page: Page, across: number) =>
  page.evaluate((x) => void ((window as unknown as { __pad: { axes: number[] } }).__pad.axes[0] = x), across)

/** One way of playing: how it walks right, dashes, lights the chest's "Open" and holds Use. */
type Way = {
  name: string
  walk(page: Page, down: boolean): Promise<void>
  dash(page: Page): Promise<void>
  toChest(page: Page): Promise<void>
  use(page: Page, down: boolean): Promise<void>
}

/** Down for a few ticks, then up: one press as a person makes it. */
async function tapBy(page: Page, down: () => Promise<void>, up: () => Promise<void>): Promise<void> {
  await down()
  await ticks(page, 3)
  await up()
  await ticks(page, 3)
}

const keys: Way = {
  name: 'the keys',
  walk: (page, down) => (down ? page.keyboard.down('ArrowRight') : page.keyboard.up('ArrowRight')),
  dash: (page) => tapBy(page, () => page.keyboard.down('Space'), () => page.keyboard.up('Space')),
  // The sign is lit first, with two actions: Next twice rolls past "Read" and "Turn it" on to the chest.
  toChest: async (page) => {
    for (let count = 0; count < 2; count += 1)
      // oxlint-disable-next-line no-await-in-loop -- one tap after the other
      await tapBy(page, () => page.keyboard.down('Tab'), () => page.keyboard.up('Tab'))
  },
  use: (page, down) => (down ? page.keyboard.down('KeyE') : page.keyboard.up('KeyE')),
}

const pad: Way = {
  name: 'a pad',
  walk: (page, down) => padStick(page, down ? 1 : 0),
  dash: (page) => tapBy(page, () => padButton(page, 0, true), () => padButton(page, 0, false)),
  toChest: async (page) => {
    for (let count = 0; count < 2; count += 1)
      // oxlint-disable-next-line no-await-in-loop -- one tap after the other
      await tapBy(page, () => padButton(page, 5, true), () => padButton(page, 5, false))
  },
  use: (page, down) => padButton(page, 2, down),
}

/** A finger, through the browser's own touch events: on the stick's right edge, on Dash, on the chest's ring and on
 * "Hold Open". One finger at a time, as each step needs only one. */
function finger(cdp: () => Promise<CDPSession>): Way {
  const middle = async (part: Locator, name: string, across = 0.5) => {
    await part.waitFor({ state: 'visible', timeout: 10_000 })
    const box = await part.boundingBox()
    if (!box) throw new Error(`The ${name} is not on the page.`)
    return { x: box.x + box.width * across, y: box.y + box.height / 2 }
  }
  const touch = async (at: { x: number; y: number } | null): Promise<void> =>
    void (await (await cdp()).send('Input.dispatchTouchEvent', at ? { type: 'touchStart', touchPoints: [at] } : { type: 'touchEnd', touchPoints: [] }))
  const tapOn = async (page: Page, part: Locator, name: string) => {
    const at = await middle(part, name)
    await tapBy(page, () => touch(at), () => touch(null))
  }
  return {
    name: 'a finger',
    walk: async (page, down) => touch(down ? await middle(page.locator('.automata-shell .touch button.pad.stick'), 'stick', 0.95) : null),
    dash: (page) => tapOn(page, page.locator('.automata-shell .touch .pad').filter({ has: page.getByText(/^Dash$/) }), '"Dash" button'),
    // On a touch screen the other thing's ring chooses it: a tap on the chest's ring lights its "Open".
    toChest: (page) => tapOn(page, button(page, 'Chest'), "chest's ring"),
    use: async (page, down) => touch(down ? await middle(button(page, 'Hold Open'), '"Hold Open" button') : null),
  }
}

/**
 * Every state reached and left, one way of playing: a dash from Standing (Dashing, back to Standing) lands the square
 * between the sign and the chest; the chest is lit and Use held, then let go (Opening, popped with the chest shut);
 * held again until the chest opens; a walk right catches the star (Walking; holding) and meets the spike (Hurt pushed
 * on Walking: a heart lost and the star dropped), then the square stands again.
 */
async function everyState(page: Page, way: Way): Promise<void> {
  const by = ` by ${way.name}`
  await onTop(page, 'standing')
  if ((await game(page)).holding.join() !== 'empty') throw new Error('A new game starts holding something.')
  await way.dash(page)
  await onTop(page, 'dashing').catch(() => {
    throw new Error(`A press of Dash${by} never pushed Dashing.`)
  })
  await onTop(page, 'standing')
  const reach = await shell(page, (automata) => (automata.state().game as unknown as { reach: string }).reach)
  if (reach !== 'sign,chest') throw new Error(`After the dash the things in reach are "${reach}", not the sign and the chest.`)
  await way.toChest(page)
  await until(page, `Lighting the chest's "Open"${by}`, 'game.lit === 2')
  await way.use(page, true)
  await onTop(page, 'opening')
  const line = await page.locator('.helpers-page p.now').innerText()
  if (!line.endsWith('Standing › Opening')) throw new Error(`While opening the line under the game says "${line}".`)
  await ticks(page, 12)
  await way.use(page, false)
  await onTop(page, 'standing')
  if ((await things(page)).some((thing) => thing.chest?.open)) throw new Error(`Letting go of Use${by} early opened the chest.`)
  await way.use(page, true)
  await until(page, `Holding Use${by} opening the chest`, 'game.moving.at(-1) !== "opening" && game.opened === 60', 5000)
  await way.use(page, false)
  if (!(await things(page)).some((thing) => thing.chest?.open)) throw new Error(`Holding Use${by} for a second did not open the chest.`)
  await ticks(page, 75) // the star rises out of the chest and lands
  await way.walk(page, true)
  await onTop(page, 'walking')
  await until(page, `Walking${by} onto the star picking it up`, 'game.holding.at(-1) === "holding"', 15_000)
  await until(page, `Walking${by} into the spike`, 'game.moving.at(-1) === "hurt"', 15_000)
  await way.walk(page, false)
  const hurt = await game(page)
  if (hurt.moving.join() !== 'walking,hurt') throw new Error(`Hurt is not pushed on Walking: the stack is ${hurt.moving.join(', ')}.`)
  if (hurt.hearts !== 2 || hurt.holding.join() !== 'empty')
    throw new Error(`The spike left ${hurt.hearts} hearts and the hands ${hurt.holding.join()}, not 2 and empty.`)
  await onTop(page, 'standing')
  const square = (await things(page)).find((thing) => thing.walker)?.position2D.x ?? 0
  if (square + 32 > spike.x - spike.half) throw new Error(`After Hurt the square still stands on the spike at x ${square}.`)
}

/** A save's card on "Your saves" or "Save your game": the button whose words start with the save's name. */
const card = (page: Page, name: string) =>
  page.locator('.automata-shell .view button.item.save').filter({ hasText: new RegExp(`^\\s*${name}\\b`) })

/** About 6 s of play that loses: walking right into the spike again and again, three hearts. */
const intoTheSpike: [number, Inputs[]][] = [
  [20, [{ down: [], sticks: {} }]],
  [600, [{ down: [], sticks: { move: [1, 0] } }]],
]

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

/** The boxes on the page of every part matching `selector` that is drawn (a hidden one is not). */
const shown = (page: Page, selector: string): Promise<(Box & { name: string })[]> =>
  page.evaluate(
    (wanted) =>
      [...document.querySelectorAll<HTMLElement>(wanted)].flatMap((part) => {
        const box = part.getBoundingClientRect()
        const drawn = box.width > 0 && box.left > -5000 && getComputedStyle(part).visibility !== 'hidden'
        const name = (part.innerText || part.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()
        return drawn ? [{ x: box.left, y: box.top, width: box.width, height: box.height, name }] : []
      }),
    selector,
  )

/** The words of the 212 px box's cases: the menu's "New game" and the line's start. */
const languages = [
  ['en', 'New game', 'Doing now:'],
  ['es', 'Juego nuevo', 'Haciendo ahora:'],
] as const

/**
 * At Normal and at Bigger text 2 with the dyslexia-friendly letters, in English and Spanish, at `view`: with the sign
 * and the chest in reach and while Opening, the line under the game is whole, under the game and not cut; every hint
 * button and ring is whole in the game's box and clear of every HUD chip and every on-screen control. Known gaps the
 * shell owns are not checked here (Framework queue rows): the stick over the HUD's second top-left chip in the 212 px
 * box, the "Hold" chip meeting the hint bar while Opening, and the dash bar chip meeting Time upright at Bigger text 2.
 */
async function partsApart(page: Page, view: { width: number; height: number }): Promise<void> {
  for (const big of [false, true])
    for (const [code, newGameWord, lineStart] of languages) {
      const kept = { language: code, languagePicked: true, gpuNoted: true, flashSeen: true, ...(big ? { textSize: 2, readableFont: true } : {}) }
      const how = `${view.width} by ${view.height}, ${big ? 'Bigger text 2 with the letters' : 'Normal'}, ${code}`
      // oxlint-disable-next-line no-await-in-loop -- one setting after the other, each on a fresh page
      await page.evaluate((settings) => localStorage.setItem('automata:little-helpers:settings', JSON.stringify(settings)), kept)
      // oxlint-disable-next-line no-await-in-loop
      await page.setViewportSize(view)
      // oxlint-disable-next-line no-await-in-loop
      await page.reload()
      // oxlint-disable-next-line no-await-in-loop
      await pressToTry(page)
      // oxlint-disable-next-line no-await-in-loop
      await toMenu(page)
      // oxlint-disable-next-line no-await-in-loop
      await press(page, button(page, newGameWord))
      // oxlint-disable-next-line no-await-in-loop
      await reaches(page, 'play')
      // A dash lands the square between the sign and the chest; then the chest is lit and Use held: Opening.
      const moments: [string, [number, Inputs[]][]][] = [
        ['the sign and the chest in reach', [[1, [{ down: ['dash'], sticks: {} }]], [40, [{ down: [], sticks: {} }]]]],
        ['opening', [[1, [{ down: ['next'], sticks: {} }]], [2, [{ down: [], sticks: {} }]], [1, [{ down: ['next'], sticks: {} }]], [2, [{ down: [], sticks: {} }]], [40, [{ down: ['use'], sticks: {} }]]]],
      ]
      for (const [moment, runs] of moments) {
        // oxlint-disable-next-line no-await-in-loop -- one moment after the other
        await page.evaluate(`window.__automata.feedRuns(${JSON.stringify(runs)})`)
        // oxlint-disable-next-line no-await-in-loop
        await ticks(page, runs.reduce((sum, [count]) => sum + count, 0) - 8)
        // oxlint-disable-next-line no-await-in-loop
        const [gameBox, line, hints, chips, pads] = await Promise.all([
          boxOf(page.locator('[data-automata="box"]'), "game's box"),
          boxOf(page.locator('.helpers-page p.now'), 'line under the game'),
          shown(page, '.automata-shell .action-hints button'),
          shown(page, '.automata-shell .hud .chip'),
          shown(page, '.automata-shell .touch .pad'),
        ])
        const where = `At ${how}, ${moment}`
        // oxlint-disable-next-line no-await-in-loop
        const text = await page.locator('.helpers-page p.now').innerText()
        // oxlint-disable-next-line no-await-in-loop
        const cut = await page.locator('.helpers-page p.now').evaluate((one) => one.scrollWidth > one.clientWidth + 1)
        if (!text.startsWith(lineStart) || cut) throw new Error(`${where}, the line under the game reads "${text}"${cut ? ', cut' : ''}.`)
        if (line.y < gameBox.y + gameBox.height - 0.5 || line.y + line.height > view.height + 0.5)
          throw new Error(`${where}, the line ${said(line)} is not whole under the game's box ${said(gameBox)}.`)
        if (hints.length < 2) throw new Error(`${where}, only ${hints.length} hint parts show.`)
        for (const hint of hints) {
          if (!whole(hint, gameBox)) throw new Error(`${where}, the hint "${hint.name}" ${said(hint)} is not whole in the game's box ${said(gameBox)}.`)
          for (const other of [...chips, ...pads])
            if (meet(hint, other)) throw new Error(`${where}, the hint "${hint.name}" ${said(hint)} meets "${other.name}" ${said(other)}.`)
        }
      }
    }
}

const sizes: ProfileName[] = ['phone', 'tablet', 'computer']
const forEachSize = (make: (profile: ProfileName) => Case): Case[] => sizes.map(make)
const at = (profile: ProfileName) => (profile === 'phone' ? 'small phone' : profile)

export const cases: Case[] = [
  ...forEachSize((profile) => ({
    id: `core/little-helpers-seen-apart-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, a new game shows three hearts, the dash bar and "Time 1:05" counting down; holding right, the square walks, seen 0.5 s and 3.5 s apart.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await newGame(page)
      const hud = (await page.locator('.automata-shell .hud').innerText()).replace(/\s+/g, ' ')
      if (!/Time 1:0[45]/.test(hud)) throw new Error(`The HUD says "${hud}", not "Time 1:05".`)
      const hearts = await page.locator('.automata-shell .hud svg').count()
      if (hearts < 3) throw new Error(`The HUD draws ${hearts} pictures, not three hearts.`)
      await page.keyboard.down('ArrowRight')
      const read = async () => ({
        x: (await things(page)).find((thing) => thing.walker)?.position2D.x ?? -1,
        left: (await game(page)).timeLeft,
      })
      const [one, two] = await looksApart(page, read)
      await page.keyboard.up('ArrowRight')
      if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
      if (two.seen.x <= one.seen.x) throw new Error(`The square stood at x ${one.seen.x} for 3 s while walking right.`)
      if (one.seen.left - two.seen.left < 150) throw new Error(`The clock went from ${one.seen.left} to ${two.seen.left} ticks in 3 s.`)
      if (one.shot.equals(two.shot)) throw new Error('The game looks just the same 3 s apart while the square walks.')
    },
  })),
  {
    id: 'core/little-helpers-every-state-by-keys',
    slice: 'core',
    check: 'On the computer, by the keys: Dashing, Opening (let go early, then held), Walking with the star, and Hurt are each reached and left, and the line under the game reads "Standing › Opening" while opening.',
    kind: 'page',
    game: example,
    profile: 'computer',
    async run(page) {
      await newGame(page)
      await everyState(page, keys)
    },
  },
  {
    id: 'core/little-helpers-every-state-by-pad',
    slice: 'core',
    check: "On the computer, by a pad (stick, A, RB, X): every state is reached and left, as by the keys.",
    kind: 'page',
    game: example,
    profile: 'computer',
    async run(page) {
      await standInPad(page)
      await newGame(page)
      await everyState(page, pad)
    },
  },
  ...(['phone', 'tablet'] as ProfileName[]).map(
    (profile): Case => ({
      id: `core/little-helpers-every-state-by-touch-${profile}`,
      slice: 'core',
      check: `On the ${at(profile)}, by a finger (the stick, "Dash", the chest's ring, "Hold Open"): every state is reached and left, as by the keys.`,
      kind: 'page',
      game: example,
      profile,
      async run(page) {
        let session: CDPSession | undefined
        await newGame(page)
        await everyState(
          page,
          finger(async () => (session ??= await page.context().newCDPSession(page))),
        )
      },
    }),
  ),
  ...forEachSize((profile) => ({
    id: `core/little-helpers-save-while-opening-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, a save made from pause while Opening is on top, loaded after playing on, comes back with the same state hash (Opening on top), and Use pressed again carries that Opening on: the chest opens in fewer ticks than a fresh Opening takes.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await newGame(page)
      await keys.dash(page)
      await onTop(page, 'standing')
      await keys.toChest(page)
      await keys.use(page, true)
      await until(page, 'Opening half way', 'game.opened >= 30')
      await page.keyboard.press('Escape')
      await reaches(page, 'pause')
      await keys.use(page, false)
      const hash = await shell(page, (automata) => automata.hash())
      const saved = await game(page)
      if (saved.moving.join() !== 'standing,opening') throw new Error(`Paused while opening, the stack is ${saved.moving.join(', ')}.`)
      await press(page, button(page, 'Save'))
      await reaches(page, 'save')
      await press(page, card(page, 'Save 2').first())
      await card(page, 'Save 2').first().filter({ hasNotText: 'Empty' }).waitFor({ timeout: 5000 })
      await press(page, button(page, /^‹ Back$/))
      await reaches(page, 'pause')
      await press(page, button(page, 'Resume'))
      await reaches(page, 'play')
      await onTop(page, 'standing') // let go, the chest's ring drains and Opening pops
      await page.keyboard.press('Escape')
      await reaches(page, 'pause')
      await press(page, button(page, 'Load'))
      await reaches(page, 'saves')
      await press(page, card(page, 'Save 2').first())
      await page.getByRole('heading', { name: 'Load Save 2?' }).waitFor({ timeout: 5000 })
      await press(page, button(page, 'Load'))
      await reaches(page, 'play')
      // Use goes down again in play (a key held through the menus is not a press in play): the ring was draining.
      await keys.use(page, true)
      const loaded = await shell(page, (automata) => ({ hash: automata.loaded, tick: automata.state().tick }))
      if (loaded.hash !== hash) throw new Error(`The loaded game's hash is ${loaded.hash}, not ${hash}, the one saved while opening.`)
      await until(page, 'Use held after the load opening the chest', 'game.moving.at(-1) === "standing" && game.opened === 60', 5000)
      await keys.use(page, false)
      // Opening carried on from the save: a fresh Opening needs 60 ticks of Use, this one fewer.
      const opened = await shell(page, (automata) => automata.state().tick)
      if (opened - loaded.tick >= 55) throw new Error(`The chest took ${opened - loaded.tick} ticks after the load: Opening started again, it did not carry on from ${saved.opened}.`)
      if (!(await things(page)).some((thing) => thing.chest?.open)) throw new Error('After the load, holding Use did not open the chest.')
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/little-helpers-same-replay-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, a round lost on the spike (three hearts) is kept; "Watch the replay" plays it to its end on the round's own state hash.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await newGame(page)
      await page.evaluate(`window.__automata.feedRuns(${JSON.stringify(intoTheSpike)})`)
      await reaches(page, 'lose', 30_000)
      if ((await game(page)).hearts !== 0) throw new Error(`The round was lost with ${(await game(page)).hearts} hearts left.`)
      await press(page, button(page, 'Watch the replay'))
      await page.waitForFunction(
        () => {
          const now = (window as unknown as { __automata: Shell }).__automata.replay()
          return now !== null && now.tick === now.last && now.same !== null
        },
        null,
        { timeout: 30_000 },
      )
      const ended = await shell(page, (automata) => automata.replay())
      if (ended?.same !== true) throw new Error(`The replay ended ${ended?.same === false ? 'on another hash' : 'with no hash'}.`)
    },
  })),
  {
    id: 'core/little-helpers-parts-apart-in-212-box',
    slice: 'core',
    check:
      'On the small phone in the 212 px box (640 by 360), Normal and Bigger text 2 with the letters, English and Spanish, by the sign and the chest and while Opening: the line under the game is whole and not cut, and every hint button and ring is whole in the game\'s box, clear of the HUD\'s chips and the on-screen controls.',
    kind: 'page',
    game: example,
    profile: 'phone',
    async run(page) {
      await partsApart(page, { width: 640, height: 360 })
    },
  },
  {
    id: 'core/little-helpers-parts-apart-upright',
    slice: 'core',
    check:
      'On the small phone held upright (360 by 640), Normal and Bigger text 2 with the letters, English and Spanish, by the sign and the chest and while Opening: the line under the game is whole and not cut, and every hint button and ring is whole in the game\'s box, clear of the HUD\'s chips and the on-screen controls.',
    kind: 'page',
    game: example,
    profile: 'phone',
    async run(page) {
      await partsApart(page, { width: 360, height: 640 })
    },
  },
  {
    id: 'core/little-helpers-parts-apart-in-212-box-keys',
    slice: 'core',
    check:
      'On the computer in a 640 by 360 window, Normal and Bigger text 2 with the letters, English and Spanish, by the sign and the chest and while Opening: the line under the game is whole and not cut, and every hint and key picture is whole in the game\'s box, clear of the HUD\'s chips.',
    kind: 'page',
    game: example,
    profile: 'computer',
    async run(page) {
      await partsApart(page, { width: 640, height: 360 })
    },
  },
]
