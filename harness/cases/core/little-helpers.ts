// Little helpers (step 10a): a square whose movement is one state machine (Standing and Walking under On foot, with
// Dashing, Opening and Hurt pushed and popped) beside a second one (holding nothing, holding the star). Each case drives
// the built example as a person would: keys, a pad, or a finger on the on-screen stick, the Dash button, the hint
// buttons and a thing's ring. Every number is read from the page or the test API. Spec: Framework
// `docs/superpowers/specs/2026-12-16-step-10a-game-helpers-design.md`, criterion 23.
import { strict as assert } from 'node:assert'
import { join } from 'node:path'
import { type Box, boxOf, whole } from '../../layout.ts'
import type { CDPSession, Locator, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { pressToTry } from '../../ready.ts'
import { looksApart, newGame, press, reaches, startAt } from '../../screen.ts'

type Thing = { position2D: { x: number; y: number }; walker?: true; chest?: { open: boolean }; 'helper-sign'?: { read: boolean } }
type Helpers = { reach: string; moving: string[]; holding: string[]; lit: number; opened: number; hearts: number; timeLeft: number }
type Inputs = { down: string[]; sticks: Record<string, [number, number]> }
type Replay = { tick: number; last: number; same: boolean | null }
type Shell = {
  view(): { scale: number }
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
const game = (page: Page): Promise<Helpers> => shell(page, (automata) => automata.state().game)
const things = (page: Page): Promise<Thing[]> => shell(page, (automata) => automata.state().entities ?? [])
const button = (page: Page, name: string | RegExp): Locator =>
  page.getByRole('button', { name, exact: typeof name === 'string' }).first()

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
function finger(session: CDPSession): Way {
  const middle = async (part: Locator, name: string, across = 0.5) => {
    await part.waitFor({ state: 'visible', timeout: 10_000 })
    const box = await part.boundingBox()
    if (!box) throw new Error(`The ${name} is not on the page.`)
    return { x: box.x + box.width * across, y: box.y + box.height / 2 }
  }
  const touch = async (at: { x: number; y: number } | null): Promise<void> =>
    void (await session.send('Input.dispatchTouchEvent', at ? { type: 'touchStart', touchPoints: [at] } : { type: 'touchEnd', touchPoints: [] }))
  const tapOn = async (page: Page, part: Locator, name: string) => {
    const at = await middle(part, name)
    await tapBy(page, () => touch(at), () => touch(null))
  }
  return {
    name: 'a finger',
    walk: async (page, down) => touch(down ? await middle(page.locator('.automata-shell .touch button.pad.stick'), 'stick', 0.95) : null),
    dash: (page) => tapOn(page, page.locator('.automata-shell .touch .pad.button'), '"Dash" button'),
    // On a touch screen the other thing's ring chooses it: a tap on the chest's ring lights its "Open".
    toChest: (page) => tapOn(page, button(page, /^(Chest|Cofre)$/), "chest's ring"),
    use: async (page, down) => touch(down ? await middle(button(page, /^(Hold Open|Mantener Abrir)$/), '"Hold Open" button') : null),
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
  // Watch before pressing. A slow touch release can take longer than the dash itself.
  await Promise.all([onTop(page, 'dashing'), way.dash(page)])
  await onTop(page, 'standing')
  const { reach } = await game(page)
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
  assert.equal(await page.locator('.chip.count .picture.empty').count(), 1)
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

type Board = { name: string; profile: ProfileName; width: number; height: number; big?: boolean; spanish?: boolean }
const boards: Board[] = [
  { name: 'phone-upright-en-normal', profile: 'phone', width: 360, height: 640 },
  { name: 'phone-upright-bt2', profile: 'phone', width: 360, height: 640, big: true },
  { name: 'phone-sideways-touch', profile: 'phone', width: 640, height: 360 },
  { name: 'phone-sideways-keyboard-hold', profile: 'computer', width: 640, height: 360 },
  { name: 'tablet-upright', profile: 'tablet', width: 820, height: 1180 },
  { name: 'tablet-sideways', profile: 'tablet', width: 1024, height: 768 },
  { name: 'computer-keyboard', profile: 'computer', width: 1280, height: 720 },
  { name: 'spanish-upright', profile: 'phone', width: 360, height: 640, big: true, spanish: true },
  { name: 'spanish-keys', profile: 'computer', width: 640, height: 360, spanish: true },
  { name: 'spanish-keys-bigger', profile: 'computer', width: 640, height: 360, spanish: true, big: true },
]

function clear(one: Box, others: Box[], distance = 8): void {
  for (const other of others) {
    const gap = Math.max(one.x - other.x - other.width, other.x - one.x - one.width,
      one.y - other.y - other.height, other.y - one.y - one.height)
    assert(gap >= distance - 0.02, `Only ${gap}px between ${JSON.stringify(one)} and ${JSON.stringify(other)}`)
  }
}

async function layout(page: Page, board: Board): Promise<void> {
  const { width, height, spanish, big } = board
  const touch = board.profile !== 'computer'
  const part = (selector: string) => boxOf(page.locator(selector), selector)
  const [box, line, strip, hearts, dash, time, pause, markers, actions] = await Promise.all([
    part('[data-automata="box"]'), part('.now'), part('.automata-controls-banner'), part('.chip.count'),
    part('.chip.bar'), part('.chip.text'), part('.pausebtn'), shown(page, '.marker'), shown(page, '.action-hints .bar button'),
  ])
  const gameHeight = height - 52 - 29 - (width < 720 ? 96 : 64)
  assert.deepEqual(box, { x: 0, y: 52, width, height: gameHeight })
  assert.deepEqual(line, { x: 0, y: 52 + gameHeight, width, height: 29 })
  assert.equal(strip.y, line.y + line.height)
  assert.equal(strip.y + strip.height, height)
  assert(await page.locator('.now').evaluate((line) => line.scrollWidth <= line.clientWidth))
  assert.equal(await page.locator('.chip.count .picture').count(), 3)
  assert.equal(await page.locator('.chip.text').getAttribute('aria-label'), spanish ? 'Tiempo' : 'Time')
  assert.equal(await page.locator('.chip.bar').getAttribute('aria-label'), spanish ? 'Impulso' : 'Dash')
  if (width < 720) assert(Math.abs(time.height - (big ? 48.6 : 37.4)) < 0.1)
  clear(time, [hearts, dash, pause])
  if (gameHeight <= 260) assert.equal(hearts.y, dash.y)
  else assert.equal(hearts.x, dash.x)
  assert.equal(markers.length, 2)
  assert(actions.length > 0)
  const chips = [hearts, dash, time, pause]
  for (const item of [...chips, ...markers, ...actions]) assert(whole(item, box), JSON.stringify(item))
  for (const marker of markers) clear(marker, chips, 8)
  for (const action of actions) clear(action, chips)
  if (touch) {
    const [stick, button] = await Promise.all([part('.pad.stick'), part('.pad.button')])
    clear(stick, chips)
    for (const action of actions) clear(action, [button, stick], width < height ? 12 : 8)
    const hits = (await shown(page, '.marker-hit')).sort((left, right) => left.x - right.x)
    const [left, right] = hits
    assert(hits.length === 2 && left && right)
    for (const hit of hits) {
      assert(hit.width >= 44 && hit.height >= 44 && whole(hit, box))
      clear(hit, [...chips, button, stick], 0)
    }
    assert(left.x + left.width <= right.x)
    if (width <= 640) {
      const centres = markers.map((marker) => marker.x + marker.width / 2)
      assert(left.x + 22 < Math.min(...centres) && right.x + 22 > Math.max(...centres))
    }
  } else {
    const hold = await part('.hold-size.hop')
    assert(whole(hold, box))
    const view = await shell(page, (api) => api.view())
    const drawn = (x: number, y: number, width: number, height: number) => ({
      x: box.x + box.width / 2 + (x - 320) * view.scale,
      y: box.y + box.height / 2 + (y - 180) * view.scale,
      width: width * view.scale, height: height * view.scale,
    })
    clear(hold, [...chips, ...markers, ...actions, drawn(216.5, 226, 53, 54), drawn(299, 230, 46, 50)])
    if (gameHeight === 183) assert(await page.locator('.leader line').isVisible())
  }
}

async function playBoard(page: Page, board: Board): Promise<void> {
  const { width, height, spanish, big } = board
  await page.setViewportSize({ width, height })
  await page.evaluate((settings) => localStorage.setItem('automata:little-helpers:settings', JSON.stringify(settings)),
    { language: spanish ? 'es' : 'en', languagePicked: true, gpuNoted: true, textSize: spanish && big ? 2 : 0 })
  await page.reload()
  await pressToTry(page)
  await startAt(page, 'menu')
  if (big && !spanish) {
    await press(page, button(page, 'Settings'))
    await reaches(page, 'settings')
    const more = button(page, 'Bigger text: More')
    await more.tap()
    await more.tap()
    await button(page, /^‹ Back$/).tap()
    await reaches(page, 'menu')
  }
  await press(page, button(page, spanish ? 'Juego nuevo' : 'New game'))
  await reaches(page, 'play')
  const touch = board.profile !== 'computer'
  const session = touch ? await page.context().newCDPSession(page) : undefined
  const way = session ? finger(session) : keys
  await way.dash(page)
  await until(page, 'Dash reaching the sign', 'game.reach === "sign,chest" && game.moving.at(-1) === "standing"')
  const meter = page.getByRole('meter')
  const charge = Number(await meter.getAttribute('aria-valuenow'))
  assert(charge > 0 && charge < 1)
  await way.toChest(page)
  await until(page, 'Open lit', 'game.lit === 2')
  await page.locator('.act.lit .ringed').waitFor({ timeout: 5000 })
  await layout(page, board)
  await way.use(page, true)
  await until(page, 'ring filling', 'game.opened >= 22 && game.opened < 60')
  assert.equal(await page.locator('.now').innerText(), spanish ? 'Haciendo ahora: De pie › Abriendo' : 'Doing now: Standing › Opening')
  assert(await page.locator('.now').evaluate((line) => line.scrollWidth <= line.clientWidth && line.clientHeight === 29))
  const remaining = Number(await page.locator('.ringed circle[stroke-dashoffset]').getAttribute('stroke-dashoffset'))
  assert(remaining > 0 && remaining < 88)
  const directory = process.env['LITTLE_HELPERS_SHOTS']
  if (directory && !spanish && board.name !== 'tablet-sideways')
    await page.screenshot({ path: join(directory, board.name + '.png'), scale: 'css' })
  await until(page, 'the chest opening', 'game.opened === 60 && game.reach === "sign"')
  await way.use(page, false)
  assert((await things(page)).some((thing) => thing.chest?.open))
  if (directory && board.name === 'tablet-sideways') {
    await ticks(page, 75)
    await page.screenshot({ path: join(directory, board.name + '.png'), scale: 'css' })
  }
  // Release Use for a full input frame before asking the sign for a new press.
  await ticks(page, 6)
  const read = button(page, spanish ? 'Leer' : 'Read')
  await read.waitFor({ timeout: 5000 })
  if (touch) await read.tap()
  else await tapBy(page, () => keys.use(page, true), () => keys.use(page, false))
  const message = page.locator('.popup .lbl').filter({ hasText: spanish ? 'Lleva la estrella' : 'Take the star' })
  await message.waitFor({ state: 'attached', timeout: 5000 })
  assert((await things(page)).some((thing) => thing['helper-sign']?.read))
  if (height === 360) {
    await ticks(page, 320)
    assert.equal(await message.count(), 1)
    assert(await page.locator('.action-hints').isVisible())
    assert(!(await message.isVisible()))
    await way.walk(page, true)
    await message.waitFor({ timeout: 5000 })
    await way.walk(page, false)
    assert(!(await page.locator('.action-hints').isVisible()))
  }
  await session?.detach()
}

const sizes: ProfileName[] = ['phone', 'tablet', 'computer']
const forEachSize = (make: (profile: ProfileName) => Case): Case[] => sizes.map(make)
const at = (profile: ProfileName) => (profile === 'phone' ? 'small phone' : profile)

export const cases: Case[] = [
  {
    id: 'core/little-helpers-door',
    slice: 'core',
    check: 'Catch the star, carry it back to the door and use Leave to win before time runs out.',
    kind: 'page',
    game: example,
    profile: 'computer',
    async run(page) {
      await newGame(page)
      await keys.dash(page)
      await onTop(page, 'standing')
      await keys.toChest(page)
      await keys.use(page, true)
      await until(page, 'the star launching', 'game.opened === 60')
      await keys.use(page, false)
      await ticks(page, 75)
      await keys.walk(page, true)
      await until(page, 'catching the star', 'game.holding.at(-1) === "holding"')
      await keys.walk(page, false)
      await page.keyboard.down('ArrowLeft')
      await button(page, 'Leave').waitFor({ timeout: 5000 })
      await page.keyboard.up('ArrowLeft')
      assert.equal((await game(page)).reach, 'door')
      await page.keyboard.press('KeyE')
      await reaches(page, 'win')
      assert((await game(page)).timeLeft > 0)
    },
  },
  ...forEachSize((profile) => ({
    id: `core/little-helpers-seen-apart-${profile}`,
    slice: 'core',
    check: `On the ${at(profile)}, a new game shows three hearts, the dash bar and "Time 1:05" counting down; holding right, the square walks, seen 0.5 s and 3.5 s apart.`,
    kind: 'page',
    game: example,
    profile,
    async run(page) {
      await newGame(page)
      // The play screen can mount with just the label before the first frame supplies its value.
      const display = page.locator('.automata-shell .hud')
      await display.getByText(/\d+:\d{2}/).waitFor({ timeout: 5000 })
      const hud = (await display.innerText()).replace(/\s+/g, ' ')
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
        await newGame(page)
        const session = await page.context().newCDPSession(page)
        await everyState(page, finger(session))
        await session.detach()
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
      await until(page, 'Opening two thirds of the way', 'game.opened >= 40')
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
      // Opening carried on from the save: a fresh Opening needs 60 ticks of Use, this one fewer.
      const opened = await shell(page, (automata) => automata.state().tick)
      await keys.use(page, false)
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
  ...boards.map((board): Case => ({
    id: `core/little-helpers-${board.name}`,
    kind: 'page',
    slice: 'core',
    game: example,
    profile: board.profile,
    check: `At ${board.width} × ${board.height} check the HUD and hints, hold Open and read the sign (${board.name}).`,
    run: (page) => playBoard(page, board),
  })),
]
