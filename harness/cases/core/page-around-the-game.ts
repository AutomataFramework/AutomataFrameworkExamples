// The page around the game (step 1): an almost empty game inside the shell. A person picks a language first, reaches
// the menu, plays, pauses, opens the sound mixer, and `?debug` opens the debug window. Each case drives the built
// example the way a person would, with clicks and keys, and reads what the shell says it is showing.
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { pressToTry } from '../../ready.ts'
import { looksApart } from '../../screen.ts'

type Shell = {
  started: boolean
  screen(): string
  state(): { tick: number; game: { seconds: number }; entities: { position2D: { x: number; y: number } }[] }
  debug: null | { lines(): string[] }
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

/** Clicks the button or row whose words are exactly `words`. */
const press = (page: Page, words: string): Promise<void> => page.getByText(words, { exact: true }).first().click()

const game = 'examples/core-page-around-the-game'

export const cases: Case[] = [
  {
    id: 'core/language-first-then-menu',
    slice: 'core',
    check: 'The first thing asked is the language; picking Español shows the menu and the game\'s own HUD in Spanish.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await reaches(page, 'pick-language')
      await press(page, 'Español')
      await press(page, 'Seguir')
      await reaches(page, 'menu')
      for (const words of ['La página alrededor del juego', 'Juego nuevo'])
        if (!(await page.getByText(words, { exact: true }).isVisible()))
          throw new Error(`The menu is not in Spanish: "${words}" is not on the screen.`)
      // The game's own words are in Spanish too, not only the shell's.
      await press(page, 'Juego nuevo')
      await reaches(page, 'play')
      if (!(await page.getByText('Segundos jugados').first().isVisible()))
        throw new Error('The HUD is not in Spanish: "Segundos jugados" is not on the screen.')
    },
  },
  {
    id: 'core/plays-pauses-and-mixes-sound',
    slice: 'core',
    check: 'New game plays and the seconds count, seen twice 3 seconds apart; Escape pauses; Settings, Sound shows the mixer.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await reaches(page, 'pick-language')
      await press(page, 'Go on')
      await reaches(page, 'menu')
      await press(page, 'New game')
      await reaches(page, 'play')
      // The seconds live in the game's state; the dots are entities in its ECS world, which the state's JSON lists.
      const read = () =>
        shell(page, (automata) => ({
          seconds: automata.state().game.seconds,
          dots: automata.state().entities.map((dot) => `${Math.round(dot.position2D.x)},${Math.round(dot.position2D.y)}`),
          hud: document.body.innerText.includes('Seconds played'),
        }))
      const [one, two] = await looksApart(page, read)
      if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
      if (two.seen.seconds - one.seen.seconds < 2)
        throw new Error(`The seconds went from ${one.seen.seconds} to ${two.seen.seconds} in 3 seconds.`)
      if (!one.seen.hud || !two.seen.hud) throw new Error('The HUD does not say "Seconds played".')
      if (one.seen.dots.length !== 3) throw new Error(`The world holds ${one.seen.dots.length} dots, not 3.`)
      const still = one.seen.dots.filter((dot, index) => dot === two.seen.dots[index])
      if (still.length > 0) throw new Error(`These dots did not move in 3 seconds: ${still.join(' ')}.`)
      if (one.shot.equals(two.shot)) throw new Error('The two pictures are the same, 3 seconds apart: nothing moved.')
      await page.keyboard.press('Escape')
      await reaches(page, 'pause')
      const paused = await shell(page, (automata) => automata.state().tick)
      await page.waitForTimeout(500)
      if ((await shell(page, (automata) => automata.state().tick)) !== paused) throw new Error('The game kept running while paused.')
      await press(page, 'Settings')
      await reaches(page, 'settings')
      await press(page, 'Sound')
      await reaches(page, 'sound')
      for (const words of ['Everything', 'Music', 'Effects', 'Mute all sound'])
        if (!(await page.getByText(words, { exact: true }).isVisible())) throw new Error(`The mixer has no "${words}".`)
    },
  },
  {
    id: 'core/phone-asks-to-turn-sideways',
    slice: 'core',
    check: 'On a phone held upright, a game that does not grow (Music and sounds) first asks to turn sideways; "Play upright anyway" reaches the menu.',
    kind: 'page',
    // Step 10c: only a game that does not grow taller asks; this page's own game grows both ways, Music and sounds none.
    game: 'examples/core-music-and-sounds',
    profile: 'phone',
    async run(page) {
      // Turning sideways comes before every other question, while the loading screen is still under it.
      await press(page, 'Play upright anyway')
      await reaches(page, 'menu') // Music and sounds asks no language first
    },
  },
  {
    id: 'core/debug-window-opens',
    slice: 'core',
    check: 'With ?debug on the address, the debug window opens and lists what it watches; without it, there is none.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      // The debug window opens once the start-up questions are answered, so the language is picked first.
      await reaches(page, 'pick-language')
      await press(page, 'Go on')
      await reaches(page, 'menu')
      if ((await shell(page, (automata) => automata.debug)) !== null) throw new Error('The debug window is there without ?debug.')
      await page.goto(`${page.url().split('?')[0]}?debug`)
      await pressToTry(page)
      await page.waitForFunction(() => (window as unknown as { __automata: Shell }).__automata.debug !== null, null, {
        timeout: 15_000,
      })
      const lines = await shell(page, (automata) => automata.debug?.lines() ?? [])
      if (lines.length === 0) throw new Error('The debug window opened with nothing in it.')
    },
  },
]
