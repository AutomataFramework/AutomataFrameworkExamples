// Open a window (step 2, the game loop and its state): the window opens and plays by itself. Three balls are entities
// in the game's world, moved by a system every tick; the seconds are in the store and shown on the HUD. Each case
// drives the built example the way a person would and reads what the shell says it is showing.
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { looksApart } from '../../screen.ts'

type Ball = { position2D: { x: number; y: number }; speed: { x: number; y: number } }
type Shell = {
  screen(): string
  state(): { tick: number; game: { seconds: number }; entities?: Ball[] }
  hud(): { values: string[] }
}

const shell = <T>(page: Page, read: (api: Shell) => T): Promise<T> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<T>

/** Waits until the shell shows the flow state `name`, and says which it shows if it never does. */
async function reaches(page: Page, name: string): Promise<void> {
  try {
    await page.waitForFunction((want) => (window as unknown as { __automata: Shell }).__automata.screen() === want, name, {
      timeout: 10_000,
    })
  } catch {
    throw new Error(`The screen "${name}" never showed; the shell shows "${await shell(page, (automata) => automata.screen())}".`)
  }
}

const game = 'examples/core-open-a-window'

/** Looks twice, 3 seconds apart, and checks the loop ran: the seconds counted, every ball moved and stayed inside. */
async function plays(page: Page): Promise<void> {
  const read = () =>
    shell(page, (automata) => ({
      seconds: automata.state().game.seconds,
      balls: (automata.state().entities ?? []).map((ball) => [ball.position2D.x, ball.position2D.y]),
      hud: automata.hud().values.join(' '),
    }))
  const [one, two] = await looksApart(page, read)
  if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
  if (two.seen.seconds - one.seen.seconds < 2)
    throw new Error(`The seconds went from ${one.seen.seconds} to ${two.seen.seconds} in 3 seconds.`)
  if (two.seen.hud !== String(two.seen.seconds))
    throw new Error(`The HUD shows "${two.seen.hud}", not the store's ${two.seen.seconds} seconds.`)
  if (one.seen.balls.length !== 3) throw new Error(`The world holds ${one.seen.balls.length} balls, not 3.`)
  const still = one.seen.balls.filter((ball, index) => ball.join() === two.seen.balls[index]?.join())
  if (still.length > 0) throw new Error(`${still.length} of the balls did not move in 3 seconds.`)
  const out = two.seen.balls.filter(([x = 0, y = 0]) => x < 0 || x > 320 || y < 0 || y > 180)
  if (out.length > 0) throw new Error(`A ball left the window: ${out.map((ball) => ball.join(',')).join(' ')}.`)
  if (one.shot.equals(two.shot)) throw new Error('The two pictures are the same, 3 seconds apart: nothing moved.')
}

type Framed = { ready: boolean; waiting: boolean; state(): { tick: number } }

export const cases: Case[] = [
  {
    id: 'core/window-waits-for-click-to-try',
    slice: 'core',
    check:
      'Opened fresh, the window shows its first frame dimmed under "Click to try", with the bar above (name, Full screen, Mute, See the code); nothing moves until the click, then it plays.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      // The harness pressed "Click to try" already; a fresh visit shows it again.
      await page.reload()
      await page.waitForFunction(() => (window as unknown as { __automata?: Framed }).__automata?.ready === true)
      const bar = page.getByRole('banner')
      for (const name of ['Full screen', 'Mute'])
        if (!(await bar.getByRole('button', { name }).isVisible())) throw new Error(`The bar has no "${name}" button.`)
      const code = await bar.getByRole('link', { name: 'See the code' }).getAttribute('href')
      if (!code?.endsWith('/examples/core/open-a-window')) throw new Error(`"See the code" goes to ${code}.`)
      if (!(await bar.getByText('Open a window', { exact: true }).isVisible())) throw new Error('The bar does not name the example.')
      const cover = page.getByRole('button', { name: 'Click to try' })
      if (!(await cover.isVisible())) throw new Error('There is no "Click to try" over the first frame.')
      const first = await shell(page, (automata) => automata.state().tick)
      await page.waitForTimeout(1000)
      const still = await shell(page, (automata) => automata.state().tick)
      if (still !== first) throw new Error(`The window played before the click (tick ${first}, then ${still}).`)
      await cover.click()
      await reaches(page, 'play')
      await plays(page)
    },
  },
  {
    id: 'core/window-plays-pauses-and-resumes',
    slice: 'core',
    check: 'The window plays by itself: seconds count and the balls move, seen 3 s apart; Escape stops the loop; Resume starts it.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await reaches(page, 'play')
      await plays(page)
      await page.keyboard.press('Escape')
      await reaches(page, 'pause')
      const paused = await shell(page, (automata) => automata.state().tick)
      await page.waitForTimeout(500)
      const later = await shell(page, (automata) => automata.state().tick)
      if (later !== paused) throw new Error(`The loop kept running while paused (tick ${paused}, then ${later}).`)
      await page.getByText('Resume', { exact: true }).click()
      await reaches(page, 'play')
      await page.waitForFunction((from) => (window as unknown as { __automata: Shell }).__automata.state().tick > from + 30, later, {
        timeout: 10_000,
      })
    },
  },
  {
    id: 'core/window-plays-on-a-phone',
    slice: 'core',
    check: 'On a phone held upright, the window opens without asking to turn (it grows both ways) and plays: seconds count and the balls move.',
    kind: 'page',
    game,
    profile: 'phone',
    async run(page) {
      await reaches(page, 'play')
      await plays(page)
      // Step 10c: only a game that does not grow taller asks to turn; this one grows both ways.
      if ((await page.getByText('Play upright anyway', { exact: true }).count()) > 0) throw new Error('The phone is asked to turn sideways.')
    },
  },
]
