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
export const PASSES = ['pass-one', 'pass-two']

export type OnRuken = {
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
    before?: (context: BrowserContext) => Promise<void>
  },
): Promise<OnRuken> {
  if (!existsSync(join(BUILT, 'index.html'))) throw new Error('ruken/test-game is not there. Run pnpm build:ruken.')
  const game = options.game ?? GAME
  const pass = options.pass ?? PASSES[0]!
  const room = options.room
  const standIn =
    options.standIn ??
    (await startStandIn({
      folders: options.folders ?? { [GAME]: BUILT },
      passes: PASSES,
      connect: ` ${room} ${room.replace(/^http/, 'ws')}`,
    }))
  const ownStandIn = options.standIn === undefined
  const found: string[] = []
  const context = await browser.newContext(profiles[profile])
  try {
    // Reported from inside every frame, the game's own included, though it is on another site.
    await context.exposeBinding('__problem', (_source, words: string) => void found.push(words))
    await context.addInitScript(() => {
      const report = (window as unknown as { __problem: (words: string) => void }).__problem
      document.addEventListener('securitypolicyviolation', (e) =>
        report(`The page's rules refused ${e.blockedURI || 'something'} (${e.violatedDirective}).`),
      )
    })
    await options.before?.(context)
    const page = await context.newPage()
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
      page,
      frame,
      standIn,
      get problems() {
        return [...found, ...standIn.strays.map((path) => `The game asked for ${path}, outside its own folder.`)]
      },
      async close() {
        await context.close()
        if (ownStandIn) await standIn.close()
      },
    }
  } catch (error) {
    await context.close()
    if (ownStandIn) await standIn.close()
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
