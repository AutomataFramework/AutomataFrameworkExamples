// Record and replay (step 8): a square steered through three gates to a flag. The game slows for its last 20 ticks,
// then the win card offers "Watch the replay": the round plays back with a dot on the line for each gate. Each case
// drives the built example as a person would (a finger held on the picture walks the square, fed through the test
// API so the round is the same every time; a tap or a click on a button) and reads what it shows. Spec: Framework
// `docs/superpowers/specs/2026-12-09-step-8-record-and-replay-design.md`, criterion 25.
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { closeNotice, looksApart } from '../../screen.ts'

type Thing = { position2D: { x: number; y: number }; walker?: unknown }
type Replay = { tick: number; first: number; last: number; speed: 'slow' | 'normal' | 'fast'; same: boolean | null }
type Inputs = { down: string[]; sticks: Record<string, [number, number]> }
type Shell = {
  screen(): string
  hash(): string
  speed(): number
  replay(): Replay | null
  hud(): { values: string[] }
  feedRuns(runs: [number, Inputs[]][]): void
  state(): { tick: number; game: { gates: number }; entities?: Thing[] }
}
type Box = { x: number; y: number; width: number; height: number }

const shell = <Result>(page: Page, read: (api: Shell) => Result): Promise<Result> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<Result>

const screenNow = (page: Page): Promise<string> => shell(page, (automata) => automata.screen())
const replayNow = (page: Page): Promise<Replay | null> => shell(page, (automata) => automata.replay())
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

/** Waits until the replay meets `wanted`, and says where it is if it never does. */
async function replayIs(page: Page, wanted: string, check: (now: Replay) => boolean, timeout = 20_000): Promise<void> {
  for (const started = Date.now(); Date.now() - started < timeout; ) {
    // oxlint-disable-next-line no-await-in-loop -- a look a few times a second
    const now = await replayNow(page)
    if (now && check(now)) return
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(50)
  }
  throw new Error(`The replay never ${wanted}: it is at ${JSON.stringify(await replayNow(page))}.`)
}

/** Presses `part` the way this profile does: a tap where there is touch, else a click. */
async function press(page: Page, part: ReturnType<Page['locator']>): Promise<void> {
  if (await touchScreen(page)) await part.tap()
  else await part.click()
}

/** Presses the button named `name`. */
const choose = (page: Page, name: string | RegExp): Promise<void> =>
  press(page, page.getByRole('button', { name, exact: typeof name === 'string' }).first())

/**
 * On the menu, past the questions before it ("Play upright anyway" on an upright screen, then "Go on" under "Pick your
 * language" on a first visit), with the no-graphics-card notice closed.
 */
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

/** From the menu into a new game. */
async function newGame(page: Page): Promise<void> {
  await toMenu(page)
  await choose(page, 'New game')
  await reaches(page, 'play')
}

const still: Inputs = { down: [], sticks: {} }
/** A finger held on a point of the picture: the square walks to it. */
const to = (x: number, y: number): Inputs => ({ down: ['pointer'], sticks: { pointer: [x, y] } })

/** The round every case plays: a wait, then a walk through each gate in turn and on to the flag. */
const round: [number, Inputs[]][] = [
  [30, [still]],
  [70, [to(184, 136)]],
  [75, [to(336, 240)]],
  [75, [to(472, 120)]],
  [120, [to(600, 252)]],
]

/** Plays the round from a new game to the win card, and gives the state's hash there. */
async function playRound(page: Page): Promise<string> {
  await newGame(page)
  await page.evaluate(`window.__automata.feedRuns(${JSON.stringify(round)})`)
  await reaches(page, 'win', 30_000)
  return shell(page, (automata) => automata.hash())
}

/** The HUD's gate count as a number ("2 / 3" is 2). */
const gatesShown = async (page: Page): Promise<number> =>
  Number.parseInt((await shell(page, (automata) => automata.hud().values[0])) ?? '', 10)

const boxOf = async (page: Page, selector: string): Promise<Box> => {
  const box = await page.locator(selector).first().boundingBox()
  if (!box) throw new Error(`${selector} is not on the page.`)
  return box
}

/** Opens the replay from the win card, and waits for its bar. */
async function watch(page: Page): Promise<void> {
  await choose(page, 'Watch the replay')
  await page.locator('.automata-shell .replay-bar').waitFor({ state: 'visible', timeout: 5000 })
}

/** Moves the replay to its start: two 5-second jumps back by keys, or a tap at the line's left end. */
async function toStart(page: Page): Promise<void> {
  if (await touchScreen(page)) {
    const line = await boxOf(page, '.automata-shell .replay-bar .line')
    await page.touchscreen.tap(line.x + 13, line.y + line.height / 2)
  } else {
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
  }
  await replayIs(page, 'went back to its start', (now) => now.tick <= now.first + 6)
}

/** Ticks a second while the replay plays, measured in the page over one second. */
const ticksPerSecond = (page: Page): Promise<number> =>
  page.evaluate(async () => {
    const api = (window as unknown as { __automata: Shell }).__automata
    const from = { tick: api.replay()?.tick ?? 0, at: performance.now() }
    await new Promise((done) => setTimeout(done, 1000))
    return ((api.replay()?.tick ?? 0) - from.tick) / ((performance.now() - from.at) / 1000)
  })

/** Ticks a second in play, measured in the page over 3 seconds. */
const playTicksPerSecond = (page: Page): Promise<number> =>
  page.evaluate(async () => {
    const api = (window as unknown as { __automata: Shell }).__automata
    const from = { tick: api.state().tick, at: performance.now() }
    await new Promise((done) => setTimeout(done, 3000))
    return (api.state().tick - from.tick) / ((performance.now() - from.at) / 1000)
  })

/** Opens a drop-down on a screen by its heading, the way this profile presses. */
async function openSection(page: Page, name: string): Promise<void> {
  const heading = page.locator('.automata-shell [data-fold]').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) })
  if ((await heading.getAttribute('data-fold')) === 'closed') await press(page, heading)
  await page.waitForFunction(
    (wanted) =>
      [...document.querySelectorAll('.automata-shell [data-fold]')].some(
        (one) => one.textContent?.trim() === wanted && one.getAttribute('data-fold') === 'open',
      ),
    name,
    { timeout: 5000 },
  )
}

const game = 'examples/core-record-and-replay'
const sizes: ProfileName[] = ['phone', 'tablet', 'computer']
const forEachSize = (make: (profile: ProfileName) => Case): Case[] => sizes.map(make)

export const cases: Case[] = [
  ...forEachSize((profile) => ({
    id: `core/record-and-replay-seen-apart-${profile}`,
    slice: 'core',
    check: `On the ${profile}, a new game plays: walking, the square moves, seen 0.5 s and 3.5 s apart, under the HUD's "Gates 0 / 3".`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      const square = () =>
        shell(page, (automata) => automata.state().entities?.find((thing) => 'walker' in thing)?.position2D ?? null)
      // Up, the one way from the start that passes no gate and still walks for over a second.
      await page.keyboard.down('ArrowUp')
      const [one, two] = await looksApart(page, square)
      await page.keyboard.up('ArrowUp')
      if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
      if (!one.seen || !two.seen) throw new Error('The world holds no square.')
      if (one.seen.y === two.seen.y) throw new Error(`The square stood at y ${one.seen.y} for 3 s while walking.`)
      if (one.shot.equals(two.shot)) throw new Error('The game looks just the same 3 s apart while the square walks.')
      const hud = (await page.locator('.automata-shell .hud').innerText()).replace(/\s+/g, ' ')
      if (!hud.includes('Gates 0 / 3')) throw new Error(`The HUD says "${hud}", not "Gates 0 / 3".`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/record-and-replay-watches-the-round-${profile}`,
    slice: 'core',
    check: `On the ${profile}, a round played to the flag shows the win card with "Watch the replay" first; the replay has three dots, its count goes 0, 1, 2, 3 as each dot is passed, it ends on the round's own hash, a jump back lowers the count, and closing lands on the win card with the round's hash.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      const hash = await playRound(page)
      const buttons = (await page.locator('.automata-shell .view button.item').allInnerTexts()).map((words) => words.trim())
      if (buttons.join(', ') !== 'Watch the replay, Play again, Main menu')
        throw new Error(`The win card's buttons are ${buttons.join(', ')}; "Watch the replay", "Play again", "Main menu".`)
      const main = (await page.locator('.automata-shell .view button.primary').first().innerText()).trim()
      if (main !== 'Watch the replay') throw new Error(`The win card's main button is "${main}", not "Watch the replay".`)

      // Every frame of the replay: the count the HUD shows and the dots already passed.
      await page.evaluate(() => {
        const api = (window as unknown as { __automata: Shell }).__automata
        const seen: { count: number; passed: number }[] = []
        Object.assign(window, { seen })
        const look = (): void => {
          const now = api.replay()
          if (now) {
            const count = Number.parseInt(api.hud().values[0] ?? '', 10)
            seen.push({ count, passed: document.querySelectorAll('.automata-shell .replay-bar .dot.passed').length })
            if (now.tick >= now.last) return
          }
          requestAnimationFrame(look)
        }
        requestAnimationFrame(look)
      })
      await watch(page)
      const dots = await page.locator('.automata-shell .replay-bar .dot').count()
      if (dots !== 3) throw new Error(`The replay's line has ${dots} dots, not 3, one for each gate.`)
      await replayIs(page, "ended on the round's own hash", (now) => now.tick === now.last && now.same === true)

      const seen = (await page.evaluate(() => (window as unknown as { seen: { count: number; passed: number }[] }).seen))
      const counts = seen.map((one) => one.count).filter((count, at, all) => count !== all[at - 1])
      if (counts.join(',') !== '0,1,2,3') throw new Error(`The replay's count went ${counts.join(', ')}, not 0, 1, 2, 3.`)
      // The HUD and the dots are drawn apart, so a frame on either side of a gate may differ by one; no more.
      const apart = seen.filter((one) => one.count !== one.passed)
      if (apart.length > 6 || apart.some((one) => Math.abs(one.count - one.passed) > 1))
        throw new Error(`On ${apart.length} of ${seen.length} frames the count and the dots passed disagree: the dots are not at the gates.`)

      await toStart(page)
      const back = await gatesShown(page)
      if (back >= 3) throw new Error(`After a jump back the count still reads ${back}.`)

      if (await touchScreen(page)) await press(page, page.locator('.automata-shell .hud button[aria-label="Close"]'))
      else await page.keyboard.press('Escape')
      await page.locator('.automata-shell .replay-bar').waitFor({ state: 'detached', timeout: 5000 })
      await reaches(page, 'win')
      const after = await shell(page, (automata) => automata.hash())
      if (after !== hash) throw new Error(`Closed, the game's hash is ${after}, not ${hash}, the round's end.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/record-and-replay-fast-ends-sooner-${profile}`,
    slice: 'core',
    check: `On the ${profile}, the replay at Fast runs about twice the ticks a second it runs at Normal (each read over a second), and so ends sooner.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await playRound(page)
      await watch(page)
      const normal = await ticksPerSecond(page)
      await toStart(page)
      await press(page, page.getByRole('radio', { name: 'Fast', exact: true }))
      await replayIs(page, 'went to Fast', (now) => now.speed === 'fast')
      if ((await replayNow(page))?.tick === (await replayNow(page))?.last) throw new Error('The replay ended before Fast was read.')
      const fast = await ticksPerSecond(page)
      if (fast < normal * 1.6 || fast > normal * 2.4)
        throw new Error(`At Fast the replay ran ${fast.toFixed(0)} ticks a second, at Normal ${normal.toFixed(0)}; Fast is twice Normal.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/record-and-replay-game-speed-half-${profile}`,
    slice: 'core',
    check: `On the ${profile}, Accessibility opens as four closed drop-downs; under Playing, Game speed set to 50% reads "50%", and in play the ticks in 3 s are half of those at 100%.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      const full = await playTicksPerSecond(page)
      await page.keyboard.press('Escape')
      await reaches(page, 'pause')
      await choose(page, 'Settings')
      await reaches(page, 'settings')
      await choose(page, 'Accessibility')
      await reaches(page, 'accessibility')
      const headings = await page.locator('.automata-shell [data-fold]').evaluateAll((all) =>
        all.map((one) => `${one.textContent?.trim()} ${one.getAttribute('data-fold')}`),
      )
      const wanted = ['Quick help closed', 'Seeing closed', 'Hearing and speech closed', 'Playing closed']
      if (headings.join(', ') !== wanted.join(', ')) throw new Error(`Accessibility shows ${headings.join(', ')}; ${wanted.join(', ')}.`)
      await openSection(page, 'Playing')
      const slider = page.getByRole('slider', { name: 'Game speed' })
      if (await touchScreen(page)) {
        const box = (await slider.boundingBox()) as Box
        await page.touchscreen.tap(box.x + 14, box.y + box.height / 2)
      } else {
        await slider.focus()
        for (let step = 0; step < 5; step += 1) await page.keyboard.press('ArrowLeft')
      }
      const shown = (await page.locator('.automata-shell .slider', { has: slider }).locator('.out').innerText()).trim()
      if (shown !== '50%') throw new Error(`Game speed reads "${shown}", not "50%".`)
      for (const screen of ['settings', 'pause']) {
        await choose(page, /^‹ Back$/)
        await reaches(page, screen)
      }
      await choose(page, 'Resume')
      await reaches(page, 'play')
      const speed = await shell(page, (automata) => automata.speed())
      if (speed !== 0.5) throw new Error(`The game runs at ${speed} of Normal, not 0.5.`)
      const half = await playTicksPerSecond(page)
      if (half < full * 0.4 || half > full * 0.6)
        throw new Error(`At 50% the game ran ${half.toFixed(0)} ticks a second, at 100% ${full.toFixed(0)}; 50% is half.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/record-and-replay-slow-moment-${profile}`,
    slice: 'core',
    check: `On the ${profile}, the game runs at half speed for about 20 ticks as the square reaches the flag; with Less motion on, it never slows.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      /** The ticks of a round that ran slower than Normal, read every frame in play. */
      const slowTicks = async (): Promise<number[]> => {
        await page.evaluate(() => {
          const api = (window as unknown as { __automata: Shell }).__automata
          const slow = new Set<number>()
          Object.assign(window, { slow })
          const look = (): void => {
            if (api.screen() === 'win') return
            if (api.screen() === 'play' && api.speed() < 1) slow.add(api.state().tick)
            requestAnimationFrame(look)
          }
          requestAnimationFrame(look)
        })
        await playRound(page)
        return page.evaluate(() => [...(window as unknown as { slow: Set<number> }).slow])
      }
      const normal = await slowTicks()
      if (normal.length < 15 || normal.length > 21)
        throw new Error(`${normal.length} ticks ran slower than Normal; the moment before the win is 20 ticks.`)

      await page.evaluate(() => {
        const key = 'automata:record-and-replay:settings'
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) ?? '{}'), motion: 1 }))
      })
      await page.reload()
      await page.waitForFunction(() => (window as { __automata?: { ready?: boolean } }).__automata?.ready === true)
      const cover = page.locator('.automata-press-to-start')
      if (await cover.isVisible()) await press(page, cover)
      const less = await slowTicks()
      if (less.length > 0) throw new Error(`With Less motion on, ${less.length} ticks still ran slower than Normal.`)
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/record-and-replay-bar-clear-of-picture-${profile}`,
    slice: 'core',
    check: `On the ${profile}, and in the example's 212 px box (a phone held sideways, 640 by 360), the replay's bar sits under the picture and inside the game, never over it.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await playRound(page)
      const views = [page.viewportSize(), { width: 640, height: 360 }]
      for (const view of views) {
        // oxlint-disable-next-line no-await-in-loop -- one size at a time
        if (view) await page.setViewportSize(view)
        // oxlint-disable-next-line no-await-in-loop
        await watch(page)
        // oxlint-disable-next-line no-await-in-loop
        await page.waitForTimeout(300)
        // oxlint-disable-next-line no-await-in-loop
        const [picture, bar, shellBox] = await Promise.all([
          boxOf(page, 'canvas'),
          boxOf(page, '.automata-shell .replay-bar'),
          boxOf(page, '.automata-shell'),
        ])
        const size = `${view?.width} by ${view?.height}`
        if (picture.y + picture.height > bar.y + 0.5)
          throw new Error(`At ${size} the bar's top (${bar.y}) is over the picture, whose bottom is ${picture.y + picture.height}.`)
        const inside =
          bar.x >= shellBox.x - 0.5 &&
          bar.x + bar.width <= shellBox.x + shellBox.width + 0.5 &&
          bar.y + bar.height <= shellBox.y + shellBox.height + 0.5
        if (!inside) throw new Error(`At ${size} the bar (${JSON.stringify(bar)}) is not inside the game (${JSON.stringify(shellBox)}).`)
        // oxlint-disable-next-line no-await-in-loop
        await page.keyboard.press('Escape')
        // oxlint-disable-next-line no-await-in-loop
        await page.locator('.automata-shell .replay-bar').waitFor({ state: 'detached', timeout: 5000 })
      }
    },
  })),
  ...forEachSize((profile) => ({
    id: `core/record-and-replay-flag-wins-where-drawn-${profile}`,
    slice: 'core',
    check: `On the ${profile}, with all three gates passed, the square standing under the flag's cloth and clear of its pole does not win; touching the pole does.`,
    kind: 'page',
    game,
    profile,
    async run(page) {
      await newGame(page)
      const start = await shell(page, (automata) => automata.state().tick)
      // Through the gates, then round below the flag and up into the space under its cloth, never touching it.
      const under: [number, Inputs[]][] = [
        ...round.slice(0, 4),
        [80, [to(500, 330)]],
        [50, [to(612, 330)]],
        [40, [to(612, 264)]],
        [60, [still]],
      ]
      const ticks = under.reduce((sum, [count]) => sum + count, 0)
      await page.evaluate(`window.__automata.feedRuns(${JSON.stringify(under)})`)
      await page.waitForFunction(
        (until) => {
          const api = (window as unknown as { __automata: Shell }).__automata
          return api.screen() !== 'play' || api.state().tick >= until
        },
        start + ticks,
        { timeout: 30_000 },
      )
      const gatesPassed = await shell(page, (automata) => automata.state().game.gates)
      if (gatesPassed !== 3) throw new Error(`Only ${gatesPassed} of 3 gates were passed on the way.`)
      const now = await screenNow(page)
      if (now !== 'play') throw new Error(`Standing under the cloth, clear of the pole, the shell shows "${now}", not "play".`)
      await page.evaluate(`window.__automata.feedRuns(${JSON.stringify([[60, [to(600, 252)]]])})`)
      await reaches(page, 'win', 30_000)
    },
  })),
]
