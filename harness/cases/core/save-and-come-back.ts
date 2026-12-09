// Save and come back (step 5, saves): a square that collects stars, and each star is a checkpoint where the game saves
// itself into the Autosave. From pause the player saves into a slot they pick, loads one, and deletes one. Each case
// drives the built example as a person would (keys to walk, a tap or a click on a button) and reads what it shows and
// what the browser keeps. Spec: Framework `docs/superpowers/specs/2026-12-08-step-5-saves-design.md`, criterion 14.
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { looksApart } from '../../screen.ts'

type Thing = { position2D: { x: number; y: number }; walker?: unknown; star?: unknown }
type Shell = {
  screen(): string
  hash(): string
  loaded: string | null
  state(): { tick: number; game: { stars: number }; entities?: Thing[] }
}

const shell = <Result>(page: Page, read: (api: Shell) => Result): Promise<Result> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<Result>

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

/** Presses the button named `name` the way this profile does: a tap where there is touch, else a click. */
async function choose(page: Page, name: string | RegExp): Promise<void> {
  const part = page.getByRole('button', { name, exact: typeof name === 'string' }).first()
  if (await touchScreen(page)) await part.tap()
  else await part.click()
}

/** A save's card on "Your saves" or "Save your game": the button whose words start with the save's name. */
const card = (page: Page, name: string) =>
  page.locator('.automata-shell .view button.item.save').filter({ hasText: new RegExp(`^\\s*${name}\\b`) })

/** Presses a save's card, as `choose` presses a button. */
async function pick(page: Page, name: string): Promise<void> {
  const part = card(page, name).first()
  if (await touchScreen(page)) await part.tap()
  else await part.click()
}

/** Waits until `count` more ticks have run. */
async function ticks(page: Page, count: number): Promise<void> {
  const from = await shell(page, (automata) => automata.state().tick)
  await page.waitForFunction(
    ([start, more]) => (window as unknown as { __automata: Shell }).__automata.state().tick >= start + more,
    [from, count] as const,
    { timeout: 10_000 },
  )
}

/** The square's place, the star's place, and the stars the store has counted. */
const seen = (page: Page) =>
  shell(page, (automata) => {
    const things = automata.state().entities ?? []
    const square = things.find((thing) => 'walker' in thing)?.position2D ?? { x: -1, y: -1 }
    const star = things.find((thing) => 'star' in thing)?.position2D ?? { x: -1, y: -1 }
    return { square, star, stars: automata.state().game.stars }
  })

/** Every save slot as the browser keeps it, as text (empty when the slot holds nothing). */
const kept = (page: Page): Promise<Record<string, string>> =>
  page.evaluate(() =>
    Object.fromEntries(
      ['auto', '1', '2', '3'].map((slot) => [slot, localStorage.getItem(`automata:save-and-come-back:save:${slot}`) ?? '']),
    ),
  )

/** On a phone held upright the shell asks to turn it; a person can say "Play upright anyway". */
async function upright(page: Page): Promise<void> {
  const anyway = page.getByText('Play upright anyway', { exact: true })
  if (await anyway.isVisible()) await anyway.click()
}

/** On the menu, answering "Play upright anyway" first if it is asked. */
async function toMenu(page: Page): Promise<void> {
  for (const started = Date.now(); Date.now() - started < 10_000; ) {
    // oxlint-disable-next-line no-await-in-loop -- a look a few times a second until the menu shows
    if ((await screenNow(page)) === 'menu') return
    // oxlint-disable-next-line no-await-in-loop
    await upright(page)
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(50)
  }
  await reaches(page, 'menu')
}

/** From the menu into a new game. */
async function newGame(page: Page): Promise<void> {
  await toMenu(page)
  await choose(page, 'New game')
  await reaches(page, 'play')
}

/** Walks the square onto the star with the arrow keys, a few ticks at a time, until the store counts one more star. */
async function catchStar(page: Page): Promise<void> {
  const before = (await seen(page)).stars
  for (let tries = 0; tries < 400; tries++) {
    // oxlint-disable-next-line no-await-in-loop -- one short walk, then a look at where the square is now
    const { square, star, stars } = await seen(page)
    if (stars > before) return
    const across = star.x - (square.x + 16)
    const down = star.y - (square.y + 16)
    const keys = [
      ...(Math.abs(across) > 4 ? [across > 0 ? 'ArrowRight' : 'ArrowLeft'] : []),
      ...(Math.abs(down) > 4 ? [down > 0 ? 'ArrowDown' : 'ArrowUp'] : []),
    ]
    // oxlint-disable-next-line no-await-in-loop
    for (const key of keys) await page.keyboard.down(key)
    // oxlint-disable-next-line no-await-in-loop
    await ticks(page, 2)
    // oxlint-disable-next-line no-await-in-loop
    for (const key of keys) await page.keyboard.up(key)
  }
  throw new Error(`The square never reached the star: the store still counts ${(await seen(page)).stars} stars.`)
}

/** Walks right for `count` ticks, so the game is not where it was saved. */
async function walkOn(page: Page, count = 20): Promise<void> {
  await page.keyboard.down('ArrowRight')
  await ticks(page, count)
  await page.keyboard.up('ArrowRight')
}

/** Pauses with Escape, as a keyboard does; the pause screen shows. */
async function pause(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
  await reaches(page, 'pause')
}

/** Back one screen with the screen's own Back button ("‹ Back"). */
async function back(page: Page, to: string): Promise<void> {
  await choose(page, /^‹ Back$/)
  await reaches(page, to)
}

/** A card's picture, decoded in the page: its size and how many colours it holds (one colour is a blank picture). */
const pictureOf = (page: Page, name: string) =>
  card(page, name)
    .locator('img.picture')
    .evaluate(
      (image: HTMLImageElement) =>
        new Promise<{ width: number; height: number; colours: number }>((done) => {
          const read = () => {
            const canvas = document.createElement('canvas')
            canvas.width = image.naturalWidth
            canvas.height = image.naturalHeight
            const pen = canvas.getContext('2d') as CanvasRenderingContext2D
            pen.drawImage(image, 0, 0)
            const { data } = pen.getImageData(0, 0, canvas.width, canvas.height)
            const colours = new Set<string>()
            for (let at = 0; at < data.length; at += 4) colours.add(`${data[at]},${data[at + 1]},${data[at + 2]}`)
            done({ width: canvas.width, height: canvas.height, colours: colours.size })
          }
          if (image.complete) read()
          else image.addEventListener('load', read)
        }),
    )

/** Says what is wrong with a card that should show a real picture, the stars and a play time. */
async function cardShows(page: Page, name: string, stars: number): Promise<void> {
  const words = (await card(page, name).first().innerText()).replace(/\s+/g, ' ')
  if (!words.includes(`Stars ${stars}`)) throw new Error(`${name}'s card says "${words}", not "Stars ${stars}".`)
  if (!/(Under 1 min|\d+ min|\d+ h \d+ min) played/.test(words)) throw new Error(`${name}'s card says "${words}", with no play time.`)
  const picture = await pictureOf(page, name)
  if (picture.width !== 160 || picture.height !== 90)
    throw new Error(`${name}'s picture is ${picture.width} by ${picture.height}, not 160 by 90.`)
  if (picture.colours < 2) throw new Error(`${name}'s picture is one flat colour: it is blank.`)
}

const game = 'examples/core-save-and-come-back'
const sizes: ProfileName[] = ['phone', 'tablet', 'computer']

export const cases: Case[] = [
  ...sizes.map(
    (profile): Case => ({
      id: `core/collects-stars-seen-apart-${profile}`,
      slice: 'core',
      check: `On the ${profile}, a new game plays: walking, the square moves, seen 0.5 s and 3.5 s apart, and the HUD counts a star caught.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await newGame(page)
        await page.keyboard.down('ArrowDown')
        const [one, two] = await looksApart(page, () => seen(page))
        await page.keyboard.up('ArrowDown')
        if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
        if (one.seen.square.y === two.seen.square.y) throw new Error(`The square stood at y ${one.seen.square.y} for 3 s while walking.`)
        if (one.shot.equals(two.shot)) throw new Error('The game looks just the same 3 s apart while the square walks.')
        await catchStar(page)
        const { stars } = await seen(page)
        if (stars < 1) throw new Error('The store counts no star after one was caught.')
        const hud = (await page.locator('.automata-shell').innerText()).replace(/\s+/g, ' ')
        if (!new RegExp(`Stars ${stars}\\b`).test(hud))
          throw new Error(`With ${stars} stars caught the HUD says "${hud.slice(0, 80)}", not "Stars ${stars}".`)
      },
    }),
  ),
  ...sizes.map(
    (profile): Case => ({
      id: `core/star-saves-then-comes-back-${profile}`,
      slice: 'core',
      check: `On the ${profile}, a star shows the saving sign and writes the Autosave, and pausing writes nothing; after a reload Continue shows the Autosave's card with a real picture, the stars and a play time, and picking it puts the square back where it was, with the state hash it was saved with.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await newGame(page)
        if ((await kept(page)).auto !== '') throw new Error('A new game wrote the Autosave before any star.')
        // The state's hash at the moment the Autosave is written: the write and the hash happen in the same step.
        await page.evaluate(() => {
          const write = Storage.prototype.setItem
          const page = window as unknown as { __automata: Shell; autosaveHash?: string }
          Storage.prototype.setItem = function (key: string, value: string) {
            write.call(this, key, value)
            if (key.endsWith(':save:auto')) page.autosaveHash = page.__automata.hash()
          }
        })
        await catchStar(page)
        await page.locator('.automata-shell .saving').waitFor({ state: 'visible', timeout: 300 })
        await page.waitForFunction(() => localStorage.getItem('automata:save-and-come-back:save:auto') !== null)
        const atStar = await kept(page)
        // Where the Autosave holds the square: a key let go a tick late may walk it on after the star.
        const file = JSON.parse(atStar.auto ?? '{}') as { state?: { entities?: Thing[] } }
        const savedSquare = file.state?.entities?.find((thing) => 'walker' in thing)?.position2D
        if (!savedSquare) throw new Error('The Autosave holds no square.')

        // Pausing is not a save: the browser keeps just what it kept at the star.
        await pause(page)
        await page.waitForTimeout(500)
        const paused = await kept(page)
        if (JSON.stringify(paused) !== JSON.stringify(atStar)) throw new Error('Pausing wrote a save; only a star should.')

        const savedHash = await page.evaluate(() => (window as unknown as { autosaveHash?: string }).autosaveHash)
        if (!savedHash) throw new Error('No hash was taken when the Autosave was written.')

        // Reload the page (from pause, so nothing is saved as it closes): Continue opens "Your saves", the Autosave first, with its picture, stars and play time.
        await page.reload()
        await page.waitForFunction(() => (window as { __automata?: { ready?: boolean } }).__automata?.ready === true)
        const cover = page.getByRole('button', { name: /^(Click|Tap) to try$/ })
        if (await cover.isVisible()) await choose(page, /^(Click|Tap) to try$/)
        await toMenu(page)
        await choose(page, 'Continue')
        await reaches(page, 'saves')
        const first = (await page.locator('.automata-shell .view button.item.save').first().innerText()).trim()
        if (!first.startsWith('Autosave')) throw new Error(`The first card on "Your saves" is "${first}", not the Autosave.`)
        await cardShows(page, 'Autosave', 1)

        await pick(page, 'Autosave')
        await reaches(page, 'play')
        const back = await seen(page)
        if (back.stars !== 1) throw new Error(`The loaded game counts ${back.stars} stars, not 1.`)
        if (back.square.x !== savedSquare.x || back.square.y !== savedSquare.y)
          throw new Error(
            `The square came back at ${back.square.x}, ${back.square.y}, not where it was saved (${savedSquare.x}, ${savedSquare.y}).`,
          )
        const loaded = await shell(page, (automata) => automata.loaded)
        if (loaded !== savedHash) throw new Error(`The loaded game's hash is ${loaded}, not ${savedHash}, the one the Autosave was written with.`)
      },
    }),
  ),
  ...sizes.map(
    (profile): Case => ({
      id: `core/saves-into-a-slot-and-loads-it-${profile}`,
      slice: 'core',
      check: `On the ${profile}, from pause, Save into Save 2 fills its card; after playing on, Load, Save 2 asks first because play is not saved, and "Load" puts the game back as it was saved, with the same state hash.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await newGame(page)
        await walkOn(page)
        await pause(page)
        const hash = await shell(page, (automata) => automata.hash())
        const there = (await seen(page)).square
        // Walking may have caught a star, which writes the Autosave: Save by hand must leave it as it is.
        const before = await kept(page)
        await choose(page, 'Save')
        await reaches(page, 'save')
        await pick(page, 'Save 2')
        await card(page, 'Save 2').first().filter({ hasNotText: 'Empty' }).waitFor({ timeout: 5000 })
        const slots = await kept(page)
        if (slots['2'] === '') throw new Error('Save 2 is not kept after saving into it.')
        const changed = ['auto', '1', '3'].filter((slot) => slots[slot] !== before[slot])
        if (changed.length > 0) throw new Error(`Saving into Save 2 changed other slots too: ${changed.join(', ')}.`)
        await back(page, 'pause')
        await choose(page, 'Resume')
        await reaches(page, 'play')
        await walkOn(page)
        if ((await seen(page)).square.x === there.x) throw new Error('The square did not walk on after the save.')

        await pause(page)
        await choose(page, 'Load')
        await reaches(page, 'saves')
        await pick(page, 'Save 2')
        await page.getByRole('heading', { name: 'Load Save 2?' }).waitFor({ timeout: 5000 })
        await choose(page, 'Load')
        await reaches(page, 'play')
        const loaded = await shell(page, (automata) => automata.loaded)
        if (loaded !== hash) throw new Error(`The loaded game's hash is ${loaded}, not ${hash}, the one saved.`)
        const now = (await seen(page)).square
        if (now.x !== there.x || now.y !== there.y)
          throw new Error(`The square is at ${now.x}, ${now.y} after Load, not ${there.x}, ${there.y} where it was saved.`)
      },
    }),
  ),
  ...sizes.map(
    (profile): Case => ({
      id: `core/two-saves-side-by-side-then-one-deleted-${profile}`,
      slice: 'core',
      check: `On the ${profile}, Save 2 is made, then saved over (it asks first; "Keep it" changes nothing, "Save over it" writes the new place); the Autosave and the newer Save 2 show side by side on "Your saves", the Autosave first, each with its own picture; deleting Save 2 asks first and its card then reads "Empty".`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await newGame(page)
        await catchStar(page)
        await walkOn(page)
        await pause(page)
        await choose(page, 'Save')
        await reaches(page, 'save')
        await pick(page, 'Save 2')
        await card(page, 'Save 2').first().filter({ hasNotText: 'Empty' }).waitFor({ timeout: 5000 })
        await back(page, 'pause')

        // Play on, then save over Save 2: it asks first, "Keep it" changes nothing, "Save over it" writes it anew.
        await choose(page, 'Resume')
        await reaches(page, 'play')
        await walkOn(page)
        await pause(page)
        // The last star wrote the Autosave, and Save 2 is written over now: both hold the stars counted here.
        const { stars, square } = await seen(page)
        const first = (await kept(page))['2']
        await choose(page, 'Save')
        await reaches(page, 'save')
        await pick(page, 'Save 2')
        await page.getByRole('heading', { name: 'Save over Save 2?' }).waitFor({ timeout: 5000 })
        await choose(page, 'Keep it')
        await page.getByRole('heading', { name: 'Save over Save 2?' }).waitFor({ state: 'hidden', timeout: 5000 })
        if ((await kept(page))['2'] !== first) throw new Error('"Keep it" changed what Save 2 holds.')
        await pick(page, 'Save 2')
        await page.getByRole('heading', { name: 'Save over Save 2?' }).waitFor({ timeout: 5000 })
        await choose(page, 'Save over it')
        await page.waitForFunction(
          (old) => localStorage.getItem('automata:save-and-come-back:save:2') !== old,
          first,
          { timeout: 5000 },
        )
        const over = JSON.parse((await kept(page))['2'] ?? '{}') as { state?: { entities?: Thing[] } }
        const savedOver = over.state?.entities?.find((thing) => 'walker' in thing)?.position2D
        if (savedOver?.x !== square.x || savedOver.y !== square.y)
          throw new Error(`Save 2 now holds the square at ${savedOver?.x}, ${savedOver?.y}, not ${square.x}, ${square.y} where it was saved over.`)
        await back(page, 'pause')
        await choose(page, 'Main menu')
        await reaches(page, 'menu')

        await choose(page, 'Continue')
        await reaches(page, 'saves')
        const names = await page.locator('.automata-shell .view button.item.save .lbl').allInnerTexts()
        if (names[0]?.trim() !== 'Autosave' || names[1]?.trim() !== 'Save 2')
          throw new Error(`"Your saves" lists ${names.join(', ')}; the Autosave first, then the newer Save 2.`)
        await cardShows(page, 'Autosave', stars)
        await cardShows(page, 'Save 2', stars)

        await choose(page, 'Delete Save 2')
        await page.getByRole('heading', { name: 'Delete Save 2?' }).waitFor({ timeout: 5000 })
        await choose(page, 'Delete')
        await card(page, 'Save 2').first().filter({ hasText: 'Empty' }).waitFor({ timeout: 5000 })
        const slots = await kept(page)
        if (slots['2'] !== '') throw new Error('Save 2 is still kept after "Delete".')
        if (slots.auto === '') throw new Error('Deleting Save 2 took the Autosave too.')
      },
    }),
  ),
]
