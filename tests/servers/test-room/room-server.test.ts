import { createServer } from 'node:net'
import { afterEach, describe, expect, test } from 'bun:test'
import { Client, type Room } from '@colyseus/sdk'
import { IDLE_MS, MAX_CONNECTED, MAX_PLAYERS, ROOM_NAME } from '../../../servers/test-room/protocol.ts'
import { startRoomServer } from '../../../servers/test-room/room-server.ts'

type Started = Awaited<ReturnType<typeof startRoomServer>>
type Players = { players: Map<string, { x: number; y: number }> }

let server: Started | undefined
let rooms: Room[] = []
let clock = 1_000_000
const now = () => clock

afterEach(async () => {
  await Promise.all(rooms.map((room) => room.leave().catch(() => undefined)))
  rooms = []
  await server?.close()
  server = undefined
})

const start = async () => (server = await startRoomServer({ port: 0, now }))
const join = async (): Promise<Room<Players>> => {
  const room = await new Client(`http://127.0.0.1:${server!.port}`).joinOrCreate<Players>(ROOM_NAME)
  rooms.push(room)
  return room
}

/** Waits until `check` is true, or fails after the time given. */
async function until(check: () => boolean, ms = 3000): Promise<void> {
  const end = Date.now() + ms
  while (!check()) {
    if (Date.now() > end) throw new Error('timed out')
    await new Promise((done) => setTimeout(done, 10))
  }
}

const spotOf = (room: Room<Players>, id: string) => room.state.players?.get(id)

describe('the room server', () => {
  test('two players see each other, and a move by one reaches the other, clamped', async () => {
    await start()
    const [one, two] = [await join(), await join()]
    await until(() => one.state.players?.size === 2 && two.state.players?.size === 2)
    expect(spotOf(two, one.sessionId)).toMatchObject({ x: 152, y: 82 })
    one.send('move', { x: -40, y: 70 })
    await until(() => spotOf(two, one.sessionId)?.x === 0)
    expect(spotOf(two, one.sessionId)).toMatchObject({ x: 0, y: 70 })
  })

  test('a message that is not a spot changes nothing', async () => {
    await start()
    const [one, two] = [await join(), await join()]
    await until(() => two.state.players?.size === 2)
    one.send('move', { x: 'far', y: 1 })
    one.send('move', { x: 5, y: 6 })
    await until(() => spotOf(two, one.sessionId)?.x === 5)
    expect(spotOf(two, one.sessionId)).toMatchObject({ x: 5, y: 6 })
  })

  test('the 31st message inside one second is dropped, and the next second takes messages again', async () => {
    await start()
    const [one, two] = [await join(), await join()]
    await until(() => two.state.players?.size === 2)
    for (let i = 1; i <= 31; i++) one.send('move', { x: i, y: 0 })
    one.send('move', { x: 99, y: 0 })
    await until(() => spotOf(two, one.sessionId)?.x === 30)
    await new Promise((done) => setTimeout(done, 200))
    expect(spotOf(two, one.sessionId)?.x).toBe(30)
    clock += 1000
    one.send('move', { x: 99, y: 0 })
    await until(() => spotOf(two, one.sessionId)?.x === 99)
  })

  test('a ninth player lands in a second room', async () => {
    await start()
    const players = await Promise.all(Array.from({ length: MAX_PLAYERS + 1 }, () => join()))
    expect(new Set(players.map((room) => room.roomId)).size).toBe(2)
  })

  test(`the connection after ${MAX_CONNECTED} is refused`, async () => {
    await start()
    for (let i = 0; i < MAX_CONNECTED; i++) await join()
    await expect(join()).rejects.toThrow()
  }, 30_000)

  test('a player silent for the idle time is let go', async () => {
    await start()
    const [one, two] = [await join(), await join()]
    await until(() => two.state.players?.size === 2)
    clock += 1000
    two.send('move', { x: 1, y: 1 })
    await until(() => spotOf(one, two.sessionId)?.x === 1)
    clock += IDLE_MS - 500
    await until(() => one.state.players?.size === 1 || two.state.players?.size === 1, 5000)
    expect(two.state.players?.has(one.sessionId)).toBe(false)
  })

  test('/health answers ok, and matchmaking lets any site in', async () => {
    await start()
    const health = await fetch(`http://127.0.0.1:${server!.port}/health`)
    expect(health.status).toBe(200)
    expect(await health.text()).toBe('ok')
    const asked = await fetch(`http://127.0.0.1:${server!.port}/matchmake/joinOrCreate/${ROOM_NAME}`, {
      method: 'OPTIONS',
      headers: { origin: 'http://localhost:1', 'access-control-request-method': 'POST' },
    })
    expect(asked.headers.get('access-control-allow-origin')).toBe('http://localhost:1')
  })

  test('after close the port is free', async () => {
    const { port } = await start()
    await server!.close()
    server = undefined
    await new Promise<void>((done, fail) => {
      const probe = createServer().once('error', fail)
      probe.listen(port, '127.0.0.1', () => probe.close(() => done()))
    })
  })
})
