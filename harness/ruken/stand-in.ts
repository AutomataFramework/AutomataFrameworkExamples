// Ruken, stood in for: its gate serving a game's files and its play page framing them, as RukenApp does at cf2f399
// (`src/features/play/gate.ts` `serveGameFile`, `commonHeaders`). Two sites, as on Ruken: the play page on 127.0.0.1
// and the games on localhost, so the game sits in a cross-site frame. Games share one host with the game first in the
// path, as Ruken's `pathHost` does until its games domain exists, so they share one origin and one storage.
// Assumptions, named in the findings: no `permissions-policy` header (Ruken's text was not readable) and a frame with
// `allow="gamepad"`.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { type IncomingMessage, type Server, type ServerResponse, createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { types } from '../ready.ts'

const PASS_SECONDS = 3600
const GAME_PATH = /^\/g-([a-z0-9]{10})(?:\/([^/]*)(\/.*)?)?$/
const MAX_PATH_LENGTH = 512

export const connectSources = (hosts: string[]): string => hosts.map((host) => ` https://${host} wss://${host}`).join('')

export function gameHeaders(site: string, connect: string, secondsLeft: number): Record<string, string> {
  return {
    'content-security-policy': `frame-ancestors ${site}; connect-src 'self' blob: data:${connect}`,
    'cross-origin-resource-policy': 'same-origin',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'x-robots-tag': 'noindex',
    'cache-control': `private, max-age=${secondsLeft}`,
  }
}

/** A path Ruken can serve: no empty, `.` or `..` part and no backslash, as its `normalizePath` refuses them. */
export function normalizePath(path: string): string | null {
  if (path.length > MAX_PATH_LENGTH || path.includes('\\')) return null
  const parts = path.split('/')
  if (parts.some((part) => part === '' || part === '.' || part === '..')) return null
  return parts.join('/')
}

export type StandIn = {
  /** The play page's site, which frames the game. */
  site: string
  /** The games' site, a different one, as Ruken's games host is. */
  games: string
  play(game: string, pass: string, search?: string): string
  /** Every request the games host got outside a valid `/g-<game>/<pass>/`. */
  strays: string[]
  close(): Promise<void>
}

const listen = (server: Server, port: number, host: string): Promise<number> =>
  new Promise((done, fail) => {
    server.once('error', fail)
    server.listen(port, host, () => done((server.address() as AddressInfo).port))
  })

export async function startStandIn(options: {
  folders: Record<string, string>
  passes: readonly string[]
  connect: string
}): Promise<StandIn> {
  const strays: string[] = []
  let site = ''
  let games = ''

  const plain = (response: ServerResponse, status: number, extra: Record<string, string> = {}) =>
    void response.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...extra }).end()

  const serveGame = (request: IncomingMessage, response: ServerResponse) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return plain(response, 405, { allow: 'GET, HEAD' })
    const url = new URL(request.url ?? '/', games)
    const match = GAME_PATH.exec(url.pathname)
    const [, game, pass, rest] = match ?? []
    const folder = game === undefined ? undefined : options.folders[game]
    const valid = folder !== undefined && pass !== undefined && options.passes.includes(pass)
    if (!valid || rest === undefined) strays.push(url.pathname)
    if (match === null || game === undefined) return plain(response, 404)
    // A page asking to install a service worker is refused: on Ruken one could outlive the pass.
    if (request.headers['service-worker'] === 'script') return plain(response, 403)
    if (!valid) return plain(response, 403)
    if (rest === undefined) return plain(response, 308, { location: `/g-${game}/${pass}/` })
    let name: string | null
    try {
      name = rest === '/' ? 'index.html' : normalizePath(decodeURIComponent(rest.slice(1)))
    } catch {
      name = null
    }
    if (name === null) return plain(response, 400)
    let file = join(folder, name)
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file)) return plain(response, 404)
    response.writeHead(200, {
      ...gameHeaders(site, options.connect, PASS_SECONDS),
      'content-type': types[extname(file)] ?? 'application/octet-stream',
    })
    response.end(request.method === 'HEAD' ? undefined : readFileSync(file))
  }

  const page = (src: string) => `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Play</title><link rel="icon" href="data:," /></head>
  <body style="margin:0">
    <iframe allow="gamepad" src="${src}" title="Game" style="border:0;display:block;width:100vw;height:100vh"></iframe>
  </body>
</html>
`
  const sitePage = (request: IncomingMessage, response: ServerResponse) => {
    const url = new URL(request.url ?? '/', site)
    if (url.pathname !== '/play') return plain(response, 404)
    const src = `${games}/g-${url.searchParams.get('game')}/${url.searchParams.get('pass')}/${url.searchParams.get('search') ?? ''}`
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
    response.end(page(src))
  }

  const siteServer = createServer(sitePage)
  site = `http://127.0.0.1:${await listen(siteServer, 0, '127.0.0.1')}`
  // Chromium may try ::1 first for localhost, so the games host listens on both loopback addresses.
  const gamesServers = [createServer(serveGame)]
  const port = await listen(gamesServers[0]!, 0, '127.0.0.1')
  try {
    const six = createServer(serveGame)
    await listen(six, port, '::1')
    gamesServers.push(six)
  } catch {
    // A machine with no IPv6 loopback answers on 127.0.0.1 alone.
  }
  games = `http://localhost:${port}`

  return {
    site,
    games,
    play: (game, pass, search = '') =>
      `${site}/play?game=${encodeURIComponent(game)}&pass=${encodeURIComponent(pass)}&search=${encodeURIComponent(search)}`,
    strays,
    close: () =>
      Promise.all(
        [siteServer, ...gamesServers].map(
          (server) => new Promise<void>((done) => (server.closeAllConnections(), server.close(() => done()))),
        ),
      ).then(() => undefined),
  }
}
