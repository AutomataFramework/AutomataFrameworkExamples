import { describe, expect, test } from 'bun:test'
import type { Spot } from '../../../servers/test-room/protocol.ts'
import { type RoomHandle, type RoomView, createRoomLink, roomLine } from '../../../spikes/ruken-test-game/src/features/room/room.ts'

/** A room that answers as a test says, and a clock the test moves by hand. */
function setup(join: () => Promise<RoomHandle>) {
  let clock = 0
  const timers: { at: number; fn: () => void }[] = []
  const link = createRoomLink({
    join,
    now: () => clock,
    after: (ms, fn) => void timers.push({ at: clock + ms, fn }),
    joinTimeoutMs: 1000,
  })
  const views: RoomView[] = []
  link.subscribe((view) => views.push(view))
  const advance = (ms: number) => {
    clock += ms
    for (const timer of timers.splice(0).filter((one) => (one.at <= clock ? (one.fn(), false) : true))) timers.push(timer)
  }
  return { link, views, advance }
}

function fakeRoom() {
  const sent: Spot[] = []
  let changed = () => {}
  let left = () => {}
  const room: RoomHandle & { sent: Spot[]; change(): void; drop(): void; players: number } = {
    sent,
    players: 1,
    count: () => room.players,
    others: () => [],
    send: (spot) => void sent.push(spot),
    leave: () => {},
    onChange: (fn) => void (changed = fn),
    onLeave: (fn) => void (left = fn),
    change: () => changed(),
    drop: () => left(),
  }
  return room
}

const settle = () => new Promise((done) => setTimeout(done, 0))

describe('the room link', () => {
  test('finding, then online once joined, with the count kept live', async () => {
    const room = fakeRoom()
    const { link, views } = setup(() => Promise.resolve(room))
    link.start()
    expect(link.view().status).toBe('finding')
    await settle()
    expect(link.view()).toMatchObject({ status: 'online', players: 1 })
    room.players = 2
    room.change()
    expect(views.at(-1)).toMatchObject({ status: 'online', players: 2 })
  })

  test('a join that fails, or takes too long, leaves the player alone', async () => {
    const failed = setup(() => Promise.reject(new Error('no')))
    failed.link.start()
    await settle()
    expect(failed.link.view().status).toBe('alone')

    const slow = setup(() => new Promise(() => {}))
    slow.link.start()
    slow.advance(999)
    expect(slow.link.view().status).toBe('finding')
    slow.advance(1)
    expect(slow.link.view().status).toBe('alone')
  })

  test('a room that goes away leaves the player alone, and try again works from alone only', async () => {
    const room = fakeRoom()
    let joins = 0
    const { link } = setup(() => (joins++, Promise.resolve(room)))
    link.start()
    await settle()
    link.retry()
    expect(joins).toBe(1)
    room.drop()
    expect(link.view().status).toBe('alone')
    link.retry()
    await settle()
    expect(joins).toBe(2)
    expect(link.view().status).toBe('online')
  })

  test('a late join after the timeout is let go, not shown', async () => {
    const room = fakeRoom()
    let left = 0
    room.leave = () => void left++
    let answer: (room: RoomHandle) => void = () => {}
    const { link, advance } = setup(() => new Promise((done) => (answer = done)))
    link.start()
    advance(1000)
    answer(room)
    await settle()
    expect(link.view().status).toBe('alone')
    expect(left).toBe(1)
  })

  test('a spot is sent only when it changed, and at most once each 100 ms', async () => {
    const room = fakeRoom()
    const { link, advance } = setup(() => Promise.resolve(room))
    link.moveTo({ x: 1, y: 1 })
    link.start()
    await settle()
    link.moveTo({ x: 1, y: 1 })
    expect(room.sent).toEqual([{ x: 1, y: 1 }])
    link.moveTo({ x: 1, y: 1 })
    advance(200)
    link.moveTo({ x: 1, y: 1 })
    expect(room.sent).toHaveLength(1)
    link.moveTo({ x: 2, y: 1 })
    expect(room.sent).toHaveLength(2)
    advance(50)
    link.moveTo({ x: 3, y: 1 })
    expect(room.sent).toHaveLength(2)
    advance(50)
    link.moveTo({ x: 3, y: 1 })
    expect(room.sent.at(-1)).toEqual({ x: 3, y: 1 })
  })

  test("the top line's words", () => {
    expect(roomLine({ status: 'finding', players: 0, others: [] })).toBe('Finding other players...')
    expect(roomLine({ status: 'online', players: 1, others: [] })).toBe("You're online. 1 player here.")
    expect(roomLine({ status: 'online', players: 2, others: [] })).toBe("You're online. 2 players here.")
    expect(roomLine({ status: 'alone', players: 0, others: [] })).toBe("Can't reach other players. Playing alone.")
  })
})
