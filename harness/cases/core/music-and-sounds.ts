// Music and sounds (step 6, sound): a square walks between two rooms, the Garden and the Cave. Each room names its own
// music and background sound in `content/rooms.json`; the music fades from one room's track to the other's as the
// square crosses, and picks up where it left off on the way back. A star chimes. Each case drives the built example as
// a person would (keys to walk, a tap or a click on a button, a finger on the glass) and reads what plays from the
// shell's `sound()`. Spec: Framework `docs/superpowers/specs/2026-12-09-step-6-sound-design.md`, criterion 23.
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { pressToTry } from '../../ready.ts'
import manifest from '../../../examples/core/music-and-sounds/public/automata.json' with { type: 'json' }
import roomsFile from '../../../examples/core/music-and-sounds/public/content/rooms.json' with { type: 'json' }
import { closeNotice, looksApart } from '../../screen.ts'

type Point = { x: number; y: number }
type Thing = { position2D: Point; walker?: unknown; star?: unknown }
type Track = { id: string; level: number }
type SoundNow = { time: number; tracks: { music: Track[]; background: Track[] }; effects: number }
type Shell = {
  screen(): string
  state(): { tick: number; game: { stars: number; room: string }; entities?: Thing[] }
  sound(): SoundNow
  gain(bus: string): number
  played(): number
}
/** One sound started by the page: its length in seconds, where in it it started, and the audio clock then. */
type Started = { length: number; offset: number; at: number }

const size = 32
/**
 * Close enough to a goal: half of what one hold of two ticks walks at 3 px a tick. Within three times that, `walk`
 * holds one tick at a time, so the square lands within it and never rocks back and forth across a goal it cannot hit.
 */
const near = 3
const [, down] = manifest.size as [number, number]
/** Each room by name, from the example's own file: where it starts across and how wide it is. */
const rooms = Object.fromEntries(roomsFile.rooms.map((room) => [room.name, room]))
const cave = rooms['Cave'] ?? { x: 0, width: 0 }
const lengths = { garden: 16, cave: 12 }

const shell = <Result>(page: Page, read: (api: Shell) => Result): Promise<Result> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<Result>

const screenNow = (page: Page): Promise<string> => shell(page, (automata) => automata.screen())
const soundNow = (page: Page): Promise<SoundNow> => shell(page, (automata) => automata.sound())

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

/** Presses `part` the way this profile does: a tap where there is touch, else a click. */
async function press(page: Page, part: ReturnType<Page['locator']>): Promise<void> {
  if (await touchScreen(page)) await part.tap()
  else await part.click()
}

/** Presses the button named `name`. */
const choose = (page: Page, name: string | RegExp): Promise<void> =>
  press(page, page.getByRole('button', { name, exact: typeof name === 'string' }).first())

/** Waits until `count` more ticks have run. */
async function ticks(page: Page, count: number): Promise<void> {
  const from = await shell(page, (automata) => automata.state().tick)
  await page.waitForFunction(
    ([start, more]) => (window as unknown as { __automata: Shell }).__automata.state().tick >= start + more,
    [from, count] as const,
    { timeout: 10_000 },
  )
}

/** The square's top left corner, every star's middle, the stars counted and the room the store names. */
const seen = (page: Page) =>
  shell(page, (automata) => {
    const things = automata.state().entities ?? []
    return {
      square: things.find((thing) => 'walker' in thing)?.position2D ?? { x: -1, y: -1 },
      // A star is a 24 px picture drawn from its top left corner: its middle is 12 px in.
      stars: things.filter((thing) => 'star' in thing).map(({ position2D }) => ({ x: position2D.x + 12, y: position2D.y + 12 })),
      caught: automata.state().game.stars,
      room: automata.state().game.room,
    }
  })

/** On a phone held upright the shell asks to turn it; a person can say "Play upright anyway". */
async function toMenu(page: Page): Promise<void> {
  for (const started = Date.now(); Date.now() - started < 10_000; ) {
    // oxlint-disable-next-line no-await-in-loop -- a look a few times a second until the menu shows
    if ((await screenNow(page)) === 'menu') return
    const anyway = page.getByText('Play upright anyway', { exact: true })
    // oxlint-disable-next-line no-await-in-loop
    if (await anyway.isVisible()) await anyway.click()
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(50)
  }
  await reaches(page, 'menu')
}

/** From the menu into a new game: the press on "New game" is also what lets the page make sound. */
async function newGame(page: Page): Promise<void> {
  await toMenu(page)
  await choose(page, 'New game')
  await reaches(page, 'play')
}

/** Holds the arrow keys towards `goal` (the square's top left), a few ticks at a time, until `done` says stop. */
async function walk(page: Page, goal: Point, done: (now: Awaited<ReturnType<typeof seen>>) => boolean): Promise<void> {
  for (let tries = 0; tries < 400; tries++) {
    // oxlint-disable-next-line no-await-in-loop -- one short walk, then a look at where the square is now
    const now = await seen(page)
    if (done(now)) return
    const across = goal.x - now.square.x
    const down = goal.y - now.square.y
    const keys = [
      ...(Math.abs(across) > near ? [across > 0 ? 'ArrowRight' : 'ArrowLeft'] : []),
      ...(Math.abs(down) > near ? [down > 0 ? 'ArrowDown' : 'ArrowUp'] : []),
    ]
    // oxlint-disable-next-line no-await-in-loop
    for (const key of keys) await page.keyboard.down(key)
    // Close to the goal, a one-tick hold, so the last steps are short and land within `near` of it.
    const close = Math.max(Math.abs(across), Math.abs(down)) <= 3 * near
    // oxlint-disable-next-line no-await-in-loop
    await ticks(page, close ? 1 : 2)
    // oxlint-disable-next-line no-await-in-loop
    for (const key of keys) await page.keyboard.up(key)
  }
  throw new Error(`The square never got there; it stands at ${JSON.stringify((await seen(page)).square)}.`)
}

/** Walks the square onto the nearest star, until the store counts one more. */
async function catchStar(page: Page): Promise<void> {
  const before = await seen(page)
  const nearest = before.stars.toSorted(
    (a, b) => Math.hypot(a.x - before.square.x, a.y - before.square.y) - Math.hypot(b.x - before.square.x, b.y - before.square.y),
  )[0]
  if (!nearest) throw new Error('There is no star to catch.')
  await walk(page, { x: nearest.x - size / 2, y: nearest.y - size / 2 }, (now) => now.caught > before.caught)
}

/**
 * Catches a star in the Garden (the left half). With none there, a star in the Cave is caught first: it moves on to a
 * new place, which may be in the Garden; the square walks back each time.
 */
async function catchStarInGarden(page: Page): Promise<void> {
  for (let tries = 0; tries < 10; tries++) {
    // oxlint-disable-next-line no-await-in-loop -- one star at a time
    const { stars, caught } = await seen(page)
    const inGarden = stars.filter((star) => star.x < cave.x - size)
    if (inGarden.length === 0) {
      // oxlint-disable-next-line no-await-in-loop
      await catchStar(page)
      // oxlint-disable-next-line no-await-in-loop
      await walkInto(page, 'Garden')
      continue
    }
    // oxlint-disable-next-line no-await-in-loop
    const { square } = await seen(page)
    const nearest = inGarden.toSorted((a, b) => Math.hypot(a.x - square.x, a.y - square.y) - Math.hypot(b.x - square.x, b.y - square.y))[0]
    if (!nearest) continue
    // oxlint-disable-next-line no-await-in-loop
    await walk(page, { x: nearest.x - size / 2, y: nearest.y - size / 2 }, (now) => now.caught > caught)
    // oxlint-disable-next-line no-await-in-loop
    if ((await seen(page)).room === 'Garden') return
  }
  throw new Error('No star was caught in the Garden in 10 tries.')
}

/** A row the square can walk along from where it stands to `toX` without touching a star, or null. */
function clearRow(square: Point, stars: Point[], toX: number): number | null {
  for (let y = 8; y <= down - size - 8; y += 8) {
    const inTheWay = stars.some(
      (star) =>
        star.x > Math.min(square.x, toX) - size && star.x < Math.max(square.x, toX) + 2 * size && Math.abs(star.y - (y + size / 2)) < 2 * size,
    )
    if (!inTheWay) return y
  }
  return null
}

/**
 * Walks into the room named `room`, along a row with no star in the way, so no star is caught on the way, to its middle;
 * with `justInside`, it stops as soon as the square is in it, so a case can catch the fade that starts there.
 */
async function walkInto(page: Page, room: 'Garden' | 'Cave', { justInside = false } = {}): Promise<void> {
  // The square's top left corner when it stands in the middle of the room.
  const toX = (rooms[room]?.x ?? 0) + (rooms[room]?.width ?? 0) / 2 - size / 2
  for (let tries = 0; tries < 5; tries++) {
    // oxlint-disable-next-line no-await-in-loop -- a star caught on the way moves; then the row is chosen again
    const { square, stars, caught } = await seen(page)
    const y = clearRow(square, stars, toX)
    if (y === null) throw new Error(`No row from ${square.x} to ${toX} is clear of stars: ${JSON.stringify(stars)}.`)
    // oxlint-disable-next-line no-await-in-loop
    await walk(page, { x: square.x, y }, (now) => Math.abs(now.square.y - y) <= near || now.caught > caught)
    // oxlint-disable-next-line no-await-in-loop
    if ((await seen(page)).caught > caught) continue
    // oxlint-disable-next-line no-await-in-loop
    await walk(page, { x: toX, y }, (now) => now.room === room && (justInside || Math.abs(now.square.x - toX) <= near))
    return
  }
  throw new Error(`The square never walked into the ${room}.`)
}

/** Waits until `bus` plays the one track `id` at its full level: its fade in is over and nothing else fades out. */
async function onlyTrack(page: Page, bus: 'music' | 'background', id: string): Promise<void> {
  try {
    await page.waitForFunction(
      ([b, wanted]) => {
        const tracks = (window as unknown as { __automata: Shell }).__automata.sound().tracks[b as 'music' | 'background']
        return tracks.length === 1 && tracks[0]?.id === wanted && (tracks[0]?.level ?? 0) >= 0.999
      },
      [bus, id] as const,
      { timeout: 15_000 },
    )
  } catch {
    throw new Error(`The ${bus} bus never played "${id}" alone; it plays ${JSON.stringify((await soundNow(page)).tracks[bus])}.`)
  }
}

/** The HUD's words, on one line. */
const hud = async (page: Page): Promise<string> =>
  (await page.locator('.automata-shell .hud').innerText()).replace(/\s+/g, ' ')

/** Waits until the HUD names `room` as the one whose music plays: a note sign, then the room ("♫ Garden"). */
async function hudNames(page: Page, room: string): Promise<void> {
  try {
    await page.locator('.automata-shell .hud').filter({ hasText: new RegExp(`♫\\s*${room}\\b`) }).waitFor({ timeout: 5000 })
  } catch {
    throw new Error(`The HUD says "${await hud(page)}", not "♫ ${room}".`)
  }
}

/** Every sound the page starts from now on, kept in `window.started` (the page is loaded again to take it in). */
async function listenForStarts(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const own = window as unknown as { started: Started[] }
    own.started = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0, length?: number) {
      own.started.push({ length: this.buffer?.duration ?? 0, offset, at: Math.max(when, this.context.currentTime) })
      return length === undefined ? start.call(this, when, offset) : start.call(this, when, offset, length)
    }
  })
  await page.reload()
  await pressToTry(page)
}

const startedSounds = (page: Page): Promise<Started[]> =>
  page.evaluate(() => (window as unknown as { started: Started[] }).started)

/** The Autosave as the browser keeps it: the room in its store, or why there is none. */
const autosaveRoom = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const kept = localStorage.getItem('automata:music-and-sounds:save:auto')
    if (!kept) return 'no Autosave'
    return (JSON.parse(kept) as { state?: { game?: { room?: string } } }).state?.game?.room ?? 'no room'
  })

/** A finger by its own number, as Chromium's touch driver sends it. */
async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  let at: Point = { x: 0, y: 0 }
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd') =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ ...at, id: 1 }] })
  return {
    press: (to: Point) => ((at = to), send('touchStart')),
    move: (to: Point) => ((at = to), send('touchMove')),
    lift: () => send('touchEnd'),
  }
}

/** The middle and size of the on-screen stick. */
const stickCircle = (page: Page) =>
  page.locator('.automata-shell button.pad.stick').evaluate((pad) => {
    const box = pad.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, radius: box.width / 2 }
  })

const game = 'examples/core-music-and-sounds'
const sizes: ProfileName[] = ['phone', 'tablet', 'computer']
const touchSizes: ProfileName[] = ['phone', 'tablet']

export const cases: Case[] = [
  ...sizes.map(
    (profile): Case => ({
      id: `core/music-and-sounds-seen-apart-${profile}`,
      slice: 'core',
      check: `On the ${profile}, a new game plays in the Garden: the walking square moves, seen 0.5 s and 3.5 s apart; the HUD says "♫ Garden"; a caught star chimes and the HUD counts it.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await newGame(page)
        await hudNames(page, 'Garden')
        await page.keyboard.down('ArrowDown')
        const [one, two] = await looksApart(page, () => seen(page))
        await page.keyboard.up('ArrowDown')
        if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
        if (one.seen.square.y === two.seen.square.y && one.seen.caught === two.seen.caught)
          throw new Error(`The square stood at y ${one.seen.square.y} for 3 s while walking, and no star was counted.`)
        if (one.shot.equals(two.shot)) throw new Error('The game looks just the same 3 s apart while the square walks.')
        const before = await shell(page, (automata) => automata.played())
        await catchStar(page)
        const chimed = (await shell(page, (automata) => automata.played())) - before
        if (chimed < 1) throw new Error('A star was caught, but no sound started: it did not chime.')
        const { caught } = await seen(page)
        if (!new RegExp(`Stars ${caught}\\b`).test(await hud(page)))
          throw new Error(`With ${caught} stars caught the HUD says "${await hud(page)}", not "Stars ${caught}".`)
      },
    }),
  ),
  ...sizes.map(
    (profile): Case => ({
      id: `core/music-fades-between-rooms-${profile}`,
      slice: 'core',
      check: `On the ${profile}, walking from the Garden into the Cave changes the HUD to "♫ Cave" and fades the Garden's music into the Cave's (both heard part way, at equal power), with the Cave's dripping under it; walking back, the Garden's music picks up where it left off.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await listenForStarts(page)
        await newGame(page)
        await onlyTrack(page, 'music', 'garden-music')
        await onlyTrack(page, 'background', 'birds')

        await walkInto(page, 'Cave', { justInside: true })
        await hudNames(page, 'Cave')
        const partWay = await page.waitForFunction(
          () => {
            const music = (window as unknown as { __automata: Shell }).__automata.sound().tracks.music
            const both = music.length === 2 && music.every((track) => track.level > 0.05 && track.level < 0.95)
            return both ? music : null
          },
          null,
          { timeout: 5000 },
        )
        const fading = (await partWay.jsonValue()) as Track[]
        const ids = fading.map((track) => track.id).toSorted()
        if (ids.join() !== 'cave-music,garden-music') throw new Error(`Part way the music bus plays ${ids.join(', ')}.`)
        const power = fading.reduce((sum, track) => sum + track.level ** 2, 0)
        if (power < 0.85 || power > 1.15)
          throw new Error(`Part way the two tracks' levels squared add to ${power.toFixed(2)}, not about 1: the fade dips or swells.`)
        await onlyTrack(page, 'music', 'cave-music')
        await onlyTrack(page, 'background', 'drips')

        await walkInto(page, 'Garden')
        await hudNames(page, 'Garden')
        await onlyTrack(page, 'music', 'garden-music')
        const starts = await startedSounds(page)
        const garden = starts.filter((one) => Math.abs(one.length - lengths.garden) < 0.01)
        const cave = starts.find((one) => Math.abs(one.length - lengths.cave) < 0.01)
        const [first, back] = [garden[0], garden.at(-1)]
        if (!first || !back || !cave || garden.length < 2)
          throw new Error(`The Garden's music started ${garden.length} times and the Cave's ${cave ? 'once' : 'never'}.`)
        const left = (cave.at - first.at) % lengths.garden
        if (Math.abs(back.offset - left) > 0.25)
          throw new Error(`Back in the Garden its music started ${back.offset.toFixed(2)} s in, not ${left.toFixed(2)} s, where it was left.`)
      },
    }),
  ),
  ...sizes.map(
    (profile): Case => ({
      id: `core/save-in-garden-loads-garden-music-${profile}`,
      slice: 'core',
      check: `On the ${profile}, a star caught in the Garden saves the game there; after a walk into the Cave, Main menu, Continue and the Autosave bring back the Garden and its music.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await newGame(page)
        await catchStarInGarden(page)
        await page.waitForFunction(() => localStorage.getItem('automata:music-and-sounds:save:auto') !== null)
        await walkInto(page, 'Cave')
        await onlyTrack(page, 'music', 'cave-music')
        const saved = await autosaveRoom(page)
        if (saved !== 'Garden') throw new Error(`The Autosave holds the room "${saved}", not "Garden".`)

        await page.keyboard.press('Escape')
        await reaches(page, 'pause')
        await choose(page, 'Main menu')
        // Played since the save, so leaving asks first.
        const leave = page.getByRole('dialog').getByRole('button').filter({ hasNotText: /keep|stay|no|cancel/i }).first()
        if (await page.getByRole('dialog').isVisible()) await press(page, leave)
        await reaches(page, 'menu')
        await choose(page, 'Continue')
        await reaches(page, 'saves')
        await press(page, page.locator('.automata-shell .view button.item.save').filter({ hasText: /^\s*Autosave\b/ }).first())
        await reaches(page, 'play')
        if ((await seen(page)).room !== 'Garden') throw new Error(`The loaded game is in the ${(await seen(page)).room}, not the Garden.`)
        await hudNames(page, 'Garden')
        await onlyTrack(page, 'music', 'garden-music')
        await onlyTrack(page, 'background', 'birds')
      },
    }),
  ),
  ...sizes.map(
    (profile): Case => ({
      id: `core/pause-keeps-music-and-sound-screen-mixes-${profile}`,
      slice: 'core',
      check: `On the ${profile}, pause keeps the Garden's music playing; Sound shows the four sliders and Mute; the Background sound slider turns its bus down; Mute silences everything.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await newGame(page)
        await onlyTrack(page, 'music', 'garden-music')
        await page.keyboard.press('Escape')
        await reaches(page, 'pause')
        // Two seconds on the audio clock, more than a fade takes, so a track that stops on pause would be gone.
        const clock = (await soundNow(page)).time
        await page.waitForFunction(
          (from) => (window as unknown as { __automata: Shell }).__automata.sound().time >= from + 2,
          clock,
          { timeout: 10_000 },
        )
        const paused = (await soundNow(page)).tracks.music
        if (paused.length !== 1 || paused[0]?.id !== 'garden-music')
          throw new Error(`Two seconds into pause the music bus plays ${JSON.stringify(paused)}, not the Garden's music.`)

        await choose(page, 'Sound')
        await reaches(page, 'sound')
        for (const name of ['Everything', 'Music', 'Effects', 'Background sound'])
          if (!(await page.getByRole('slider', { name }).isVisible())) throw new Error(`The Sound screen has no "${name}" slider.`)
        const background = page.getByRole('slider', { name: 'Background sound' })
        const before = await shell(page, (automata) => automata.gain('background'))
        if (await touchScreen(page)) {
          // A person closes a notice over the list (a machine with no graphics card gets one), then scrolls to the slider.
          await closeNotice(page)
          await background.scrollIntoViewIfNeeded()
          const box = await background.boundingBox()
          if (!box) throw new Error('The Background sound slider has no place on the page.')
          await page.touchscreen.tap(box.x + box.width * 0.15, box.y + box.height / 2)
        } else {
          await background.focus()
          // oxlint-disable-next-line no-await-in-loop -- one key press after another, each down and up
          for (let step = 0; step < 5; step++) await page.keyboard.press('ArrowLeft')
        }
        await page.waitForFunction(
          (was) => (window as unknown as { __automata: Shell }).__automata.gain('background') < was,
          before,
          { timeout: 5000 },
        ).catch(async () => {
          throw new Error(`The Background sound bus stayed at ${await shell(page, (automata) => automata.gain('background'))}.`)
        })
        if ((await shell(page, (automata) => automata.gain('music'))) <= 0) throw new Error('Turning down Background sound silenced the music.')

        await press(page, page.getByRole('switch', { name: 'Mute all sound' }))
        await page.waitForFunction(() => (window as unknown as { __automata: Shell }).__automata.gain('master') === 0, null, {
          timeout: 5000,
        }).catch(() => {
          throw new Error('After Mute the master bus is not silent.')
        })
      },
    }),
  ),
  ...touchSizes.map(
    (profile): Case => ({
      id: `core/stick-comes-to-the-thumb-${profile}`,
      slice: 'core',
      check: `On the ${profile}, a thumb put down on the game brings the on-screen stick to it, and pushing it left walks the square left.`,
      kind: 'page',
      game,
      profile,
      async run(page) {
        await newGame(page)
        const home = await stickCircle(page)
        const box = await page.locator('.automata-shell .touch').evaluate((touch) => touch.getBoundingClientRect().toJSON() as DOMRect)
        const thumb = { x: box.left + box.width * 0.3, y: box.top + box.height * 0.5 }
        if (Math.hypot(thumb.x - home.x, thumb.y - home.y) < home.radius * 2) throw new Error('The thumb lands on the stick at home.')
        const one = await finger(page)
        await one.press(thumb)
        await ticks(page, 2)
        const there = await stickCircle(page)
        if (Math.abs(there.x - thumb.x) > 2 || Math.abs(there.y - thumb.y) > 2)
          throw new Error(`Under the thumb at ${thumb.x}, ${thumb.y} the stick is at ${there.x}, ${there.y}.`)
        const from = (await seen(page)).square.x
        // Pushed left, away from where the thumb is: only the stick can move the square that way, never a pull to the thumb.
        await one.move({ x: thumb.x - home.radius, y: thumb.y })
        await ticks(page, 10)
        const to = (await seen(page)).square.x
        await one.lift()
        if (to >= from) throw new Error(`Pushing the stick left moved the square from x ${from} to ${to}.`)
      },
    }),
  ),
]
