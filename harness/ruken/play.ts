// What every Ruken case shares: a browser, a room server on this machine, and the test game opened the way Ruken
// opens it (a play page on one site that frames the game from another, behind Ruken's headers), with every console
// error, page error, policy violation and stray request gathered into `problems`.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Browser, BrowserContext, Frame, Page } from 'playwright-core'
import { type ProfileName, profiles } from '../profiles.ts'
import { launch } from '../ready.ts'
import { type StandIn, startStandIn } from './stand-in.ts'

export const BUILT = join(import.meta.dirname, '..', '..', 'ruken', 'test-game')
/** The test game's public id on the stand-in: ten letters or digits, as Ruken's are. */
export const GAME = 'rukentest1'
export const PASSES = ['pass-one', 'pass-two'] as const

export type OnRuken = {
  context: BrowserContext
  page: Page
  frame: Frame
  standIn: StandIn
  /** Everything that went wrong so far, read fresh each time. */
  readonly problems: string[]
  close(): Promise<void>
}

/** Plays one case with its own browser, closed whatever happens. */
export async function withBrowser(play: (browser: Browser) => Promise<void>): Promise<void> {
  const browser = await launch()
  try {
    await play(browser)
  } finally {
    await browser.close()
  }
}

type RoomServer = { port: number; close(): Promise<void> }

/** Starts the room server here, imported only when a case runs, since `bun test` loads every case file. */
export async function startRoom(port = 0): Promise<RoomServer & { origin: string }> {
  const { startRoomServer } = await import('../../servers/test-room/room-server.ts')
  const room = await startRoomServer({ port })
  return { ...room, origin: `http://127.0.0.1:${room.port}` }
}

/** Plays one case with a room server of its own, closed whatever happens. */
export async function withRoom(play: (room: RoomServer & { origin: string }) => Promise<void>): Promise<void> {
  const room = await startRoom()
  try {
    await play(room)
  } finally {
    await room.close()
  }
}

/** A free port on this machine, for a case that starts its room server later. */
export async function freePort(): Promise<number> {
  const room = await startRoom()
  await room.close()
  return room.port
}

/** What every frame in one browser context has reported. */
const reported = new WeakMap<BrowserContext, string[]>()

/** Opens the test game on the stand-in in one profile and waits for its first frame. */
export async function openOnRuken(
  browser: Browser,
  profile: ProfileName,
  options: {
    room: string
    pass?: string
    game?: string
    folders?: Record<string, string>
    standIn?: StandIn
    /** A browser already holding this game's saves, as a person's own browser would: a second pass, a second game. */
    context?: BrowserContext
    before?: (context: BrowserContext) => Promise<void>
  },
): Promise<OnRuken> {
  if (!existsSync(join(BUILT, 'index.html'))) throw new Error('ruken/test-game is not there. Run pnpm build:ruken.')
  const game = options.game ?? GAME
  const pass = options.pass ?? PASSES[0]
  const room = options.room
  const standIn =
    options.standIn ??
    (await startStandIn({
      folders: options.folders ?? { [GAME]: BUILT },
      passes: PASSES,
      connect: ` ${room} ${room.replace(/^http/, 'ws')}`,
    }))
  const ownStandIn = options.standIn === undefined
  const ownContext = options.context === undefined
  const context = options.context ?? (await browser.newContext(profiles[profile]))
  const found = reported.get(context) ?? []
  let opened: Page | undefined
  const closeAll = async () => {
    await (ownContext ? context.close() : opened?.close())
    if (ownStandIn) await standIn.close()
  }
  try {
    if (ownContext) {
      reported.set(context, found)
      // Reported from inside every frame, the game's own included, though it is on another site.
      await context.exposeBinding('__problem', (_source, words: string) => void found.push(words))
      await context.addInitScript(() => {
        const report = (window as unknown as { __problem: (words: string) => void }).__problem
        document.addEventListener('securitypolicyviolation', (e) =>
          report(`The page's rules refused ${e.blockedURI || 'something'} (${e.violatedDirective}).`),
        )
      })
      await options.before?.(context)
    }
    const page = await context.newPage()
    opened = page
    page.on('console', (message) => {
      if (message.type() === 'error') found.push(`Console error: ${message.text()}`)
    })
    page.on('pageerror', (error) => found.push(`Page error: ${error.message}`))
    page.on('response', (response) => {
      if (response.status() >= 400) found.push(`${response.url()} answered ${response.status()}.`)
    })
    await page.goto(standIn.play(game, pass, `?room=${encodeURIComponent(room)}`))
    const frame = await (await page.waitForSelector('iframe')).contentFrame()
    if (frame === null) throw new Error('The play page has no game frame.')
    await frame.waitForFunction(() => (window as { __automata?: { ready?: boolean } }).__automata?.ready === true, null, {
      timeout: 30_000,
    })
    return {
      context,
      page,
      frame,
      standIn,
      get problems() {
        return [...found, ...standIn.strays.map((path) => `The game asked for ${path}, outside its own folder.`)]
      },
      close: closeAll,
    }
  } catch (error) {
    await closeAll()
    throw error
  }
}

/** Fails with every problem gathered, when there is any. */
export function noProblems(on: OnRuken): void {
  if (on.problems.length > 0) throw new Error(`Something went wrong on the page:\n  ${on.problems.join('\n  ')}`)
}

/** Waits until the top line reads `words` exactly. */
export async function lineReads(frame: Frame, words: string, timeout = 15_000): Promise<void> {
  await frame.waitForFunction((want) => document.getElementById('room-line')?.textContent === want, words, { timeout })
}

/** The game's own state: the square's place and the number. */
export const play = (frame: Frame): Promise<{ x: number; y: number; count: number }> =>
  frame.evaluate(() => {
    const { game } = (window as unknown as { __automata: { state(): { game: { x: number; y: number; count: number } } } })
      .__automata.state()
    return { x: game.x, y: game.y, count: game.count }
  })

/** A pad the page can read, as Framework's shell tests stand one in: 17 buttons, 4 axes, `window.__pad`. */
export async function padStandIn(context: BrowserContext, connected = true): Promise<void> {
  await context.addInitScript((on) => {
    const pad = {
      id: 'stand-in pad',
      index: 0,
      connected: on,
      mapping: 'standard',
      timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    }
    Object.assign(window, { __pad: pad })
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad.connected ? pad : null, null, null, null] })
  }, connected)
}

/** Waits until the frame has drawn `count` more frames, so a pad's or a key's state has been read. */
export const frames = (frame: Frame, count = 3): Promise<void> =>
  frame.evaluate(
    (n) =>
      new Promise<void>((done) => {
        let left = n
        const next = (): void => (--left <= 0 ? done() : void requestAnimationFrame(next))
        requestAnimationFrame(next)
      }),
    count,
  )

/** Waits until the number on the screen reads `n`. */
export async function countReads(frame: Frame, n: number, timeout = 10_000): Promise<void> {
  await frame.waitForFunction((want) => document.getElementById('count')?.textContent === String(want), n, { timeout })
}

/** Presses the big button with the mouse `times` times, waiting for the number to follow each press. */
export async function addByClicks(frame: Frame, times: number): Promise<void> {
  for (let i = 0; i < times; i++) {
    const before = (await play(frame)).count
    // oxlint-disable-next-line no-await-in-loop -- each press waits for the one before
    await frame.click('#add')
    // oxlint-disable-next-line no-await-in-loop -- each press waits for the one before
    await countReads(frame, before + 1)
  }
}

/** Holds a key on the game until the square has moved along `axis`, then lets go; says where it ended. */
export async function holdUntilMoved(page: Page, frame: Frame, key: string, axis: 'x' | 'y', sign: 1 | -1) {
  const from = await play(frame)
  await page.keyboard.down(key)
  try {
    await frame.waitForFunction(
      ([start, which, way]) => {
        const game = (window as unknown as { __automata: { state(): { game: Record<string, number> } } }).__automata.state().game
        return ((game[which as string] ?? 0) - (start as number)) * (way as number) >= 10
      },
      [from[axis], axis, sign] as const,
      { timeout: 10_000 },
    )
  } finally {
    await page.keyboard.up(key)
  }
  await frames(frame)
  return { from, to: await play(frame) }
}
