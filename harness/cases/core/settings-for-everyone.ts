// Settings for everyone (step 4, accessibility and settings): a square that walks, runs and jumps, on a game whose
// files switch on what the shell offers for hands and eyes. A splash that holds for 2 s and moves on by itself at 4 s;
// ready-made control layouts; a second key for an action; colour palettes and dyslexia-friendly letters; on-screen
// buttons that fade when left alone. Each case drives the built example as a person would and reads what it shows.
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { looksApart } from '../../screen.ts'

type Player = {
  position2D: { x: number; y: number }
  jumper: { fallSpeed: number; onGround: boolean }
  shape2D: { color: string }
}
type Shell = {
  screen(): string
  state(): { tick: number; game: { jumps: number }; entities?: Player[] }
}

const shell = <T>(page: Page, read: (api: Shell) => T): Promise<T> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<T>

const screenNow = (page: Page): Promise<string> => shell(page, (automata) => automata.screen())

/** Waits until the shell shows the flow state `name`, and says which it shows if it never does. */
async function reaches(page: Page, name: string, timeout = 10_000): Promise<void> {
  try {
    await page.waitForFunction((want) => (window as unknown as { __automata: Shell }).__automata.screen() === want, name, {
      timeout,
    })
  } catch {
    throw new Error(`The screen "${name}" never showed; the shell shows "${await screenNow(page)}".`)
  }
}

const touchScreen = (page: Page): Promise<boolean> => page.evaluate(() => navigator.maxTouchPoints > 0)

/** Presses the part named `name` the way this profile does: a tap where there is touch, else a click. */
async function choose(page: Page, name: string | RegExp, role: 'button' | 'radio' | 'switch' = 'button'): Promise<void> {
  const part = page.getByRole(role, { name, exact: typeof name === 'string' }).first()
  if (await touchScreen(page)) await part.tap()
  else await part.click()
}

/** Waits until `count` more ticks have run, so what was pressed has been read. */
async function ticks(page: Page, count: number): Promise<void> {
  const from = await shell(page, (automata) => automata.state().tick)
  await page.waitForFunction(
    ([start, more]) => (window as unknown as { __automata: Shell }).__automata.state().tick >= start + more,
    [from, count] as const,
    { timeout: 10_000 },
  )
}

/** The square: where it is, how fast it falls, whether it stands, and how many jumps the store has counted. */
const player = (page: Page) =>
  shell(page, (automata) => {
    const one = (automata.state().entities ?? []).find((thing) => 'jumper' in thing)
    return {
      x: one?.position2D.x ?? 0,
      y: one?.position2D.y ?? 0,
      fallSpeed: one?.jumper.fallSpeed ?? 0,
      onGround: one?.jumper.onGround ?? true,
      jumps: automata.state().game.jumps,
    }
  })

/** On a phone held upright the shell asks to turn it; a person can say "Play upright anyway". */
async function upright(page: Page): Promise<void> {
  const anyway = page.getByText('Play upright anyway', { exact: true })
  if (await anyway.isVisible()) await anyway.click()
}

/** Past the splash, as a person would once it lets them: a key, or a tap where there is touch. */
async function pastSplash(page: Page): Promise<void> {
  const skipWords = page.locator('.automata-shell .splash .skip')
  for (const started = Date.now(); Date.now() - started < 10_000; ) {
    // oxlint-disable-next-line no-await-in-loop -- a look a few times a second until the menu shows
    const now = await screenNow(page)
    if (now === 'menu') return
    // oxlint-disable-next-line no-await-in-loop
    await upright(page)
    // oxlint-disable-next-line no-await-in-loop
    if (now === 'splash' && (await skipWords.isVisible())) {
      // oxlint-disable-next-line no-await-in-loop
      if (await touchScreen(page)) await page.locator('.automata-shell .splash').tap()
      // oxlint-disable-next-line no-await-in-loop
      else await page.keyboard.press('Space')
    }
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(50)
  }
  await reaches(page, 'menu')
}

/**
 * On a page just loaded: presses "Click to try" (or "Tap to try"), answers "Play upright anyway" if it is asked, and
 * returns the time the splash first showed.
 */
async function toSplash(page: Page): Promise<number> {
  await page.waitForFunction(() => (window as { __automata?: { ready?: boolean } }).__automata?.ready === true)
  const cover = page.getByRole('button', { name: /^(Click|Tap) to try$/ })
  if (await cover.isVisible()) {
    if (await touchScreen(page)) await cover.tap()
    else await cover.click()
  }
  const anyway = page.getByText('Play upright anyway', { exact: true })
  for (const started = Date.now(); Date.now() - started < 10_000; ) {
    // oxlint-disable-next-line no-await-in-loop -- a look a few times a second until the splash or the question shows
    if ((await screenNow(page)) === 'splash') return Date.now()
    // oxlint-disable-next-line no-await-in-loop
    if (await anyway.isVisible()) await anyway.click()
    // oxlint-disable-next-line no-await-in-loop
    else await page.waitForTimeout(20)
  }
  throw new Error(`The splash never showed; the shell shows "${await screenNow(page)}".`)
}

/** From the menu into play. */
async function newGame(page: Page): Promise<void> {
  await pastSplash(page)
  await choose(page, 'New game')
  await reaches(page, 'play')
}

/** From the menu to the Controls screen, through Settings. */
async function toControls(page: Page): Promise<void> {
  await pastSplash(page)
  await choose(page, 'Settings')
  await reaches(page, 'settings')
  await choose(page, 'Controls')
  await reaches(page, 'controls')
}

/** From play to the Controls screen, through pause and Settings. */
async function toControlsFromPlay(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
  await reaches(page, 'pause')
  await choose(page, 'Settings')
  await reaches(page, 'settings')
  await choose(page, 'Controls')
  await reaches(page, 'controls')
}

/**
 * Opens one of the Controls screen's drop-downs ("Ready-made layouts", "Your keys") by its heading, when it is closed:
 * the screen opens with all closed on a first visit and the last one opened on a return (Framework step 8, criterion 20).
 */
async function openSection(page: Page, name: string): Promise<void> {
  const heading = page.locator('.automata-shell [data-fold]').filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) })
  if ((await heading.getAttribute('data-fold')) === 'closed') await heading.click()
  await page
    .locator('.automata-shell [data-fold="open"]')
    .filter({ hasText: new RegExp(`^\\s*${name}\\s*$`) })
    .waitFor({ timeout: 5000 })
}

/** From Controls back into play, through Settings and pause. */
async function resumeFromControls(page: Page): Promise<void> {
  await back(page, 'settings')
  await back(page, 'pause')
  await choose(page, 'Resume')
  await reaches(page, 'play')
}

/** Presses a key in play, waits for the square to land, and returns how many jumps it made. */
async function jumpsFrom(page: Page, key: string): Promise<number> {
  const before = await player(page)
  await page.keyboard.press(key)
  await ticks(page, 60)
  return (await player(page)).jumps - before.jumps
}

/** Back one screen with the screen's own Back button ("‹ Back"). */
async function back(page: Page, to: string): Promise<void> {
  await choose(page, /^‹ Back$/)
  await reaches(page, to)
}

const game = 'examples/core-settings-for-everyone'
const sizes: ProfileName[] = ['phone', 'tablet', 'computer']

/** The ticks until a falling square lands, worked out the way the game moves it: it falls 0.5 faster each tick. */
function ticksToLand(y: number, fallSpeed: number, ground: number): number {
  let [at, speed, count] = [y, fallSpeed, 0]
  while (at < ground && count < 200) {
    speed += 0.5
    at += speed
    count += 1
  }
  return count
}

/** Jumps, then presses Jump again a few ticks before the square lands: how many jumps the store counted after. */
async function jumpThenPressEarly(page: Page): Promise<number> {
  const ground = (await player(page)).y
  await page.keyboard.press('Space')
  await page.waitForFunction(
    () => {
      const one = (window as unknown as { __automata: Shell }).__automata.state().entities?.find((t) => 'jumper' in t)
      return one !== undefined && one.jumper.fallSpeed > 4
    },
    null,
    { timeout: 10_000 },
  )
  // Pressed while still in the air, between 3 and 8 ticks before it lands: only an early press can count.
  for (;;) {
    // oxlint-disable-next-line no-await-in-loop -- a read a tick, until the landing is near
    const now = await player(page)
    if (now.onGround) throw new Error('The square landed before Jump could be pressed early; the read came too late.')
    if (ticksToLand(now.y, now.fallSpeed, ground) <= 8) break
    // oxlint-disable-next-line no-await-in-loop
    await ticks(page, 1)
  }
  await page.keyboard.press('Space')
  const pressedInAir = !(await player(page)).onGround
  if (!pressedInAir) throw new Error('Jump was pressed after the square landed, so the case proves nothing.')
  await ticks(page, 30)
  return (await player(page)).jumps
}

export const cases: Case[] = [
  ...sizes.map(
    (profile): Case => ({
      id: `core/splash-holds-then-moves-on-${profile}`,
      slice: 'core',
      check: `On the ${profile}, the splash cannot be skipped and says nothing of skipping at first; after 2 s it says how and can be skipped; left alone it moves on to the menu by itself at 4 s.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        // The splash's clock starts when it shows, after "Click to try" and any question before it; time it from there.
        await page.reload()
        const opened = await toSplash(page)
        const skipWords = page.locator('.automata-shell .splash .skip')
        if (await skipWords.isVisible()) throw new Error(`The splash says how to skip ${Date.now() - opened} ms in, before 2 s.`)
        // A press at once does nothing.
        if (await touchScreen(page)) await page.locator('.automata-shell .splash').tap()
        else await page.keyboard.press('Space')
        await page.waitForTimeout(200)
        const early = Date.now() - opened
        if (early < 1800 && (await screenNow(page)) !== 'splash') throw new Error(`A press ${early} ms in skipped the splash.`)
        // Left alone, it moves on to the menu by itself, at 4 s and not before 3.5 s.
        await reaches(page, 'menu', 8000)
        const movedOn = Date.now() - opened
        if (movedOn < 3500) throw new Error(`The splash moved on ${movedOn} ms after the page opened, before 4 s.`)

        // Again, from a fresh page: after 2 s it says how, and a press skips it.
        await page.reload()
        const again = await toSplash(page)
        await skipWords.waitFor({ state: 'visible', timeout: 6000 })
        const said = Date.now() - again
        if (said < 1800) throw new Error(`The skip words showed ${said} ms in, before 2 s.`)
        if (await touchScreen(page)) await page.locator('.automata-shell .splash').tap()
        else await page.keyboard.press('Space')
        await reaches(page, 'menu', 1500)
        const skipped = Date.now() - again
        if (skipped > 3800) throw new Error(`The press did not skip: the menu came ${skipped} ms in, when it moves on by itself.`)
      },
    }),
  ),
  {
    id: 'core/uses-a-layout',
    slice: 'core',
    check: 'Controls flips to "Letter keys", shows its keys and "Use this layout" uses it: D walks right and K jumps; the choice holds after a reload. Back on Normal, K no longer jumps and Space does.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await toControls(page)
      await openSection(page, 'Ready-made layouts')
      const picker = page.locator('.automata-shell .layouts')
      await picker.getByText('Normal', { exact: true }).waitFor({ timeout: 10_000 })
      await picker.getByRole('button', { name: 'Next layout' }).click()
      await picker.getByText('Letter keys', { exact: true }).waitFor({ timeout: 10_000 })
      const preview = await picker.locator('.preview').innerText()
      if (!/\bK\b/.test(preview)) throw new Error(`The preview of "Letter keys" does not show K for Jump: "${preview}".`)
      await picker.getByRole('button', { name: 'Use this layout' }).click()
      const status = (await page.locator('.automata-shell .controls-status').innerText()).trim()
      if (status !== 'Now using Letter keys.') throw new Error(`The line under the controls says "${status}".`)
      await page.reload()
      await page.waitForFunction(() => (window as { __automata?: { ready?: boolean } }).__automata?.ready === true)
      const cover = page.getByRole('button', { name: /^(Click|Tap) to try$/ })
      if (await cover.isVisible()) await cover.click()
      await newGame(page)
      const before = await player(page)
      await page.keyboard.down('KeyD')
      await ticks(page, 20)
      await page.keyboard.up('KeyD')
      const walked = (await player(page)).x - before.x
      if (walked < 30) throw new Error(`D walked the square ${walked} px right after the reload, under 30.`)
      await page.keyboard.press('KeyK')
      await ticks(page, 5)
      const jumped = (await player(page)).jumps - before.jumps
      if (jumped !== 1) throw new Error(`K jumped ${jumped} times, not once.`)
      await ticks(page, 60)

      // And back: Normal again, and K no longer jumps while Space does.
      await toControlsFromPlay(page)
      await openSection(page, 'Ready-made layouts')
      await picker.getByRole('button', { name: 'Previous layout' }).click()
      await picker.getByText('Normal', { exact: true }).waitFor({ timeout: 10_000 })
      await picker.getByRole('button', { name: 'Use this layout' }).click()
      const backStatus = (await page.locator('.automata-shell .controls-status').innerText()).trim()
      if (backStatus !== 'Now using Normal.') throw new Error(`Back on Normal, the line says "${backStatus}".`)
      await resumeFromControls(page)
      const byK = await jumpsFrom(page, 'KeyK')
      if (byK !== 0) throw new Error(`Back on Normal, K still jumped ${byK} times.`)
      const bySpace = await jumpsFrom(page, 'Space')
      if (bySpace !== 1) throw new Error(`Back on Normal, Space jumped ${bySpace} times, not once.`)
    },
  },
  {
    id: 'core/adds-a-second-key',
    slice: 'core',
    check: 'Controls gives Jump a second key, X: the line says so, and in play both Space and X jump. "Put Jump back" says so, and then only Space jumps.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await toControls(page)
      await openSection(page, 'Your keys')
      await page.getByRole('button', { name: 'Jump: Add a key' }).click()
      await page.keyboard.press('KeyX')
      await page.getByRole('button', { name: 'Jump: X' }).waitFor({ timeout: 10_000 })
      const status = (await page.locator('.automata-shell .controls-status').innerText()).trim()
      if (status !== 'Jump is now on X.') throw new Error(`The line under the controls says "${status}".`)
      await back(page, 'settings')
      await back(page, 'menu')
      await choose(page, 'New game')
      await reaches(page, 'play')
      for (const key of ['Space', 'KeyX']) {
        // oxlint-disable-next-line no-await-in-loop -- one key, then the other, each after the square lands
        const made = await jumpsFrom(page, key)
        if (made !== 1) throw new Error(`${key} jumped ${made} times, not once.`)
      }

      // And taken away: "Put Jump back" leaves Space only.
      await toControlsFromPlay(page)
      await openSection(page, 'Your keys')
      await page.getByRole('button', { name: 'Put Jump back' }).click()
      const backStatus = (await page.locator('.automata-shell .controls-status').innerText()).trim()
      if (backStatus !== 'Jump is back to how it came.') throw new Error(`After "Put Jump back" the line says "${backStatus}".`)
      await resumeFromControls(page)
      const byX = await jumpsFrom(page, 'KeyX')
      if (byX !== 0) throw new Error(`After "Put Jump back", X still jumped ${byX} times.`)
      const bySpace = await jumpsFrom(page, 'Space')
      if (bySpace !== 1) throw new Error(`After "Put Jump back", Space jumped ${bySpace} times, not once.`)
    },
  },
  {
    id: 'core/easier-jumps-early-and-taps-run',
    slice: 'core',
    check: 'Under Normal a jump pressed a few ticks before landing is lost; under Easier it happens on landing, and one press of Shift keeps Run on.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await newGame(page)
      const normal = await jumpThenPressEarly(page)
      if (normal !== 1) throw new Error(`Under Normal the early press counted: ${normal} jumps, not 1.`)
      const walk = async (): Promise<number> => {
        const from = (await player(page)).x
        await page.keyboard.down('ArrowLeft')
        await ticks(page, 20)
        await page.keyboard.up('ArrowLeft')
        return from - (await player(page)).x
      }
      const walking = await walk()

      await page.keyboard.press('Escape')
      await reaches(page, 'pause')
      await choose(page, 'Settings')
      await reaches(page, 'settings')
      await choose(page, 'Controls')
      await reaches(page, 'controls')
      await openSection(page, 'Ready-made layouts')
      const picker = page.locator('.automata-shell .layouts')
      await picker.getByRole('button', { name: 'Previous layout' }).click()
      await picker.getByText('Easier', { exact: true }).waitFor({ timeout: 10_000 })
      await picker.getByRole('button', { name: 'Use this layout' }).click()
      await back(page, 'settings')
      await back(page, 'pause')
      await choose(page, 'Resume')
      await reaches(page, 'play')
      await ticks(page, 60)

      const easier = (await jumpThenPressEarly(page)) - normal
      if (easier !== 2) throw new Error(`Under Easier the early press did not count: ${easier} jumps, not 2.`)
      await page.keyboard.press('ShiftLeft')
      await ticks(page, 3)
      const running = await walk()
      if (running < walking * 1.5)
        throw new Error(`After one press of Shift the square walked ${running} px in 20 ticks, not faster than ${walking}.`)
    },
  },
  {
    id: 'core/palette-colours-the-square',
    slice: 'core',
    check: 'The square is yellow on Normal; with "Red is hard to see" picked from pause it is blue, and with "Blue is hard to see" orange, while the sky stays the same; back on Normal it is yellow again.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await newGame(page)
      const looks = async () => {
        await ticks(page, 2)
        const square = await shell(page, (automata) =>
          (automata.state().entities ?? []).find((thing) => 'jumper' in thing),
        )
        const box = await page.locator('canvas').boundingBox()
        const sky = await page.screenshot({ clip: { x: box?.x ?? 0, y: box?.y ?? 0, width: 8, height: 8 } })
        return { square: square?.shape2D.color ?? '', sky }
      }
      const pick = async (palette: string) => {
        await page.keyboard.press('Escape')
        await reaches(page, 'pause')
        await choose(page, 'Settings')
        await reaches(page, 'settings')
        await choose(page, 'Colours')
        await reaches(page, 'colours')
        await choose(page, palette, 'radio')
        await back(page, 'settings')
        await back(page, 'pause')
        await choose(page, 'Resume')
        await reaches(page, 'play')
      }
      const normal = await looks()
      if (normal.square !== '#ffec27') throw new Error(`On Normal the square is "${normal.square}", not the yellow #ffec27.`)
      for (const [palette, colour] of [
        ['Red is hard to see', '#56b4e9'],
        ['Blue is hard to see', '#ee7733'],
        ['Normal', '#ffec27'],
      ] as const) {
        // oxlint-disable-next-line no-await-in-loop -- one palette after another, as a person picks them
        await pick(palette)
        // oxlint-disable-next-line no-await-in-loop
        const now = await looks()
        if (now.square !== colour) throw new Error(`Under "${palette}" the square is "${now.square}", not ${colour}.`)
        if (!now.sky.equals(normal.sky)) throw new Error(`Under "${palette}" the sky changed too; only the square should.`)
      }
    },
  },
  ...sizes.map(
    (profile): Case => ({
      id: `core/colours-and-letters-change-the-menu-${profile}`,
      slice: 'core',
      check: `On the ${profile}, "Red is hard to see" under Colours and "Dyslexia-friendly letters" change the menu's colours and letters, seen 0.5 s and 3.5 s after it opens.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await pastSplash(page)
        const look = () =>
          page.evaluate(() => {
            const root = document.querySelector('.automata-shell') as Element
            const button = document.querySelector('.automata-shell .view button') as Element
            return {
              player: getComputedStyle(root).getPropertyValue('--player-1').trim(),
              font: getComputedStyle(button).fontFamily,
            }
          })
        const before = await look()
        const plain = await page.screenshot()
        await choose(page, 'Settings')
        await reaches(page, 'settings')
        await choose(page, 'Colours')
        await reaches(page, 'colours')
        await choose(page, 'Red is hard to see', 'radio')
        await back(page, 'settings')
        await choose(page, /^Dyslexia-friendly letters/, 'switch')
        await back(page, 'menu')
        await page.evaluate(() => document.fonts.ready)
        const [one, two] = await looksApart(page, look)
        if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
        for (const seen of [one, two]) {
          if (seen.seen.player !== '#56b4e9' || seen.seen.player === before.player)
            throw new Error(`The menu's player colour is "${seen.seen.player}" at ${seen.at} ms, not the palette's #56b4e9.`)
          if (!/OpenDyslexic/.test(seen.seen.font))
            throw new Error(`The menu's buttons are in "${seen.seen.font}" at ${seen.at} ms, not OpenDyslexic.`)
          if (seen.shot.equals(plain)) throw new Error(`The menu at ${seen.at} ms looks just as it did before the change.`)
        }
        if (/OpenDyslexic/.test(before.font)) throw new Error('The letters were OpenDyslexic before the switch was on.')
      },
    }),
  ),
  ...(['phone', 'tablet'] as const).map(
    (profile): Case => ({
      id: `core/on-screen-buttons-fade-${profile}`,
      slice: 'core',
      check: `On the ${profile}, in play the on-screen buttons are full 0.5 s after a touch, at 30% 3.5 s after it, and full again at the next touch.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await newGame(page)
        const strength = () =>
          page.locator('.automata-shell .touch').evaluate((box) => Number(getComputedStyle(box).opacity))
        await page.locator('canvas').tap()
        const [one, two] = await looksApart(page, strength)
        if (Math.abs(one.seen - 1) > 0.05) throw new Error(`The buttons show at ${one.seen} ${one.at} ms after a touch, not 1.`)
        if (Math.abs(two.seen - 0.3) > 0.05) throw new Error(`The buttons show at ${two.seen} ${two.at} ms after a touch, not 0.3.`)
        await page.locator('canvas').tap()
        await page.waitForFunction(
          () => Number(getComputedStyle(document.querySelector('.automata-shell .touch') as Element).opacity) > 0.95,
          null,
          { timeout: 2000 },
        )
      },
    }),
  ),
]
