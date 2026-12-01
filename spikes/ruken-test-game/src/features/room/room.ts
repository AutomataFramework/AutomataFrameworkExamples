// The link to the online room: a small State machine (finding, online, alone) that tells its subscribers when what it
// shows changes (Observer). It never retries by itself, so a forgotten tab does not keep waking the server.
import { SENDS_PER_SECOND, type Spot } from '../../../../../servers/test-room/protocol.ts'

export type RoomView = { status: 'finding' | 'online' | 'alone'; players: number; others: Spot[] }

/** A joined room, whatever the client library: the Adapter in `colyseus.ts` makes one from Colyseus's room. */
export type RoomHandle = {
  count(): number
  others(): Spot[]
  send(spot: Spot): void
  leave(): void
  onChange(fn: () => void): void
  onLeave(fn: () => void): void
}

const SEND_GAP_MS = 1000 / SENDS_PER_SECOND

export function createRoomLink(deps: {
  join(): Promise<RoomHandle>
  now(): number
  after(ms: number, fn: () => void): void
  joinTimeoutMs?: number
}) {
  const timeout = deps.joinTimeoutMs ?? 10_000
  const subscribers = new Set<(view: RoomView) => void>()
  let view: RoomView = { status: 'alone', players: 0, others: [] }
  let room: RoomHandle | null = null
  let attempt = 0
  let lastSent: Spot | null = null
  let lastSentAt = Number.NEGATIVE_INFINITY

  const show = (next: RoomView) => {
    view = next
    for (const fn of subscribers) fn(view)
  }
  const alone = () => {
    room = null
    show({ status: 'alone', players: 0, others: [] })
  }
  const online = (joined: RoomHandle) => show({ status: 'online', players: joined.count(), others: joined.others() })

  function start(): void {
    const mine = ++attempt
    lastSent = null
    show({ status: 'finding', players: 0, others: [] })
    deps.after(timeout, () => {
      if (mine === attempt && view.status === 'finding') {
        attempt++
        alone()
      }
    })
    deps.join().then(
      (joined) => {
        // A join that answers after the timeout, or after a newer start, is let go.
        if (mine !== attempt) return void joined.leave()
        room = joined
        joined.onChange(() => room === joined && online(joined))
        joined.onLeave(() => room === joined && alone())
        online(joined)
      },
      () => mine === attempt && (attempt++, alone()),
    )
  }

  return {
    start,
    retry: () => view.status === 'alone' && start(),
    /** Sends the square's place when it changed, at most 10 times a second (a Dirty Flag). */
    moveTo(spot: Spot): void {
      if (room === null) return
      const changed = lastSent === null || lastSent.x !== spot.x || lastSent.y !== spot.y
      if (!changed || deps.now() - lastSentAt < SEND_GAP_MS) return
      room.send(spot)
      lastSent = { ...spot }
      lastSentAt = deps.now()
    },
    view: () => view,
    subscribe(fn: (view: RoomView) => void): () => void {
      subscribers.add(fn)
      return () => subscribers.delete(fn)
    },
  }
}

export function roomLine(view: RoomView): string {
  if (view.status === 'finding') return 'Finding other players...'
  if (view.status === 'alone') return "Can't reach other players. Playing alone."
  return `You're online. ${view.players} ${view.players === 1 ? 'player' : 'players'} here.`
}
