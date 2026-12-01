// The Colyseus client behind `RoomHandle` (an Adapter), so the room link never sees Colyseus and its tests use a fake.
import { Client } from '@colyseus/sdk'
import { ROOM_NAME, type Spot, spotFrom } from '../../../../../servers/test-room/protocol.ts'
import type { RoomHandle } from './room.ts'

type Here = { players?: Map<string, unknown> }

export function colyseusJoin(endpoint: string): () => Promise<RoomHandle> {
  return async () => {
    const room = await new Client(endpoint).joinOrCreate<Here>(ROOM_NAME)
    // A dropped room counts as gone: the player sees "Try again" rather than a quiet wait.
    room.reconnection.enabled = false
    const players = () => room.state.players ?? new Map<string, unknown>()
    return {
      count: () => players().size,
      others: () =>
        [...players()].flatMap(([id, spot]): Spot[] => {
          const kept = id === room.sessionId ? null : spotFrom(spot)
          return kept === null ? [] : [kept]
        }),
      send: (spot) => room.send('move', spot),
      leave: () => void room.leave().catch(() => undefined),
      onChange: (fn) => void room.onStateChange(fn),
      onLeave: (fn) => {
        room.onLeave(fn)
        room.onDrop(fn)
      },
    }
  }
}
