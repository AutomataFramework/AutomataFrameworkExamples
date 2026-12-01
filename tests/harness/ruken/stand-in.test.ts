import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { type StandIn, connectSources, gameHeaders, startStandIn } from '../../../harness/ruken/stand-in.ts'

const folder = mkdtempSync(join(tmpdir(), 'stand-in-'))
mkdirSync(join(folder, 'files'))
writeFileSync(join(folder, 'index.html'), '<p>game</p>')
writeFileSync(join(folder, 'files', 'main.js'), 'console.log(1)')

const GAME = 'aaaaaaaaaa'
const OTHER = 'bbbbbbbbbb'
let standIn: StandIn
const get = (path: string, init?: RequestInit) => fetch(`${standIn.games}${path}`, { redirect: 'manual', ...init })

beforeAll(async () => {
  standIn = await startStandIn({ folders: { [GAME]: folder, [OTHER]: folder }, passes: ['p1', 'p2'], connect: connectSources(['a.example']) })
})
afterAll(() => standIn.close())

describe("Ruken's stand-in", () => {
  test('connect sources are written as Ruken writes them', () => {
    expect(connectSources(['a.example'])).toBe(' https://a.example wss://a.example')
    expect(connectSources([])).toBe('')
  })

  test("a game file carries Ruken's headers, equal by value", async () => {
    const response = await get(`/g-${GAME}/p1/files/main.js`)
    expect(response.status).toBe(200)
    expect(await response.text()).toBe('console.log(1)')
    const expected = gameHeaders(standIn.site, ' https://a.example wss://a.example', 3600)
    expect(expected).toEqual({
      'content-security-policy': `frame-ancestors ${standIn.site}; connect-src 'self' blob: data: https://a.example wss://a.example`,
      'cross-origin-resource-policy': 'same-origin',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'x-robots-tag': 'noindex',
      'cache-control': 'private, max-age=3600',
    })
    for (const [name, value] of Object.entries(expected)) expect(response.headers.get(name)).toBe(value)
    expect(response.headers.get('content-type')).toBe('text/javascript')
  })

  test('a folder answers with its index.html, and a second pass serves the same files', async () => {
    expect(await (await get(`/g-${GAME}/p1/`)).text()).toBe('<p>game</p>')
    expect(await (await get(`/g-${GAME}/p2/`)).text()).toBe('<p>game</p>')
  })

  test("Ruken's refusals", async () => {
    expect((await get(`/g-${GAME}/p1/`, { headers: { 'service-worker': 'script' } })).status).toBe(403)
    expect((await get(`/g-${GAME}/nope/`)).status).toBe(403)
    expect((await get(`/g-zzzzzzzzzz/p1/`)).status).toBe(403)
    expect((await get('/elsewhere/p1/')).status).toBe(404)
    expect((await get(`/g-${GAME}/p1/gone.js`)).status).toBe(404)
    expect((await get(`/g-${GAME}/p1/a%5Cb.js`)).status).toBe(400)
    expect((await get(`/g-${GAME}/p1/a%2F..%2Fb.js`)).status).toBe(400)
    const moved = await get(`/g-${GAME}/p1`)
    expect(moved.status).toBe(308)
    expect(moved.headers.get('location')).toBe(`/g-${GAME}/p1/`)
    expect((await get(`/g-${GAME}/p1/`, { method: 'POST' })).status).toBe(405)
    expect((await get(`/g-${GAME}/p1/`, { method: 'HEAD' })).status).toBe(200)
  })

  test('a request outside a valid game path lands in strays', async () => {
    await get('/main.js')
    expect(standIn.strays).toContain('/main.js')
  })

  test("the site's page frames the game with the search passed on", async () => {
    const page = await (await fetch(standIn.play(GAME, 'p1', '?room=x'))).text()
    expect(page).toContain(`<iframe allow="gamepad" src="${standIn.games}/g-${GAME}/p1/?room=x"`)
    expect(new URL(standIn.site).host).not.toBe(new URL(standIn.games).host)
  })
})
