// One room: who is here and where their square is. Colyseus sends each change of the state to every player in it
// (Observer). Rude messages are ignored or clamped, a flood is cut at 30 a second, and a player gone quiet is let go.
import { type Client, Room } from '@colyseus/core'
import { schema, t } from '@colyseus/schema'
import { IDLE_MS, MAX_MESSAGES_PER_SECOND, MAX_PLAYERS, spotFrom } from './protocol.ts'

// The schema's no-decorator form, so Node runs this file as it is.
const Square = schema({ x: t.number(), y: t.number() }, 'Square')
const Here = schema({ players: t.map(Square) }, 'Here')

type HereState = InstanceType<typeof Here>
type Seen = { last: number; windowStart: number; inWindow: number }

export function makeTestRoom(deps: { now: () => number; sweepMs: number; connected: { count: number; most: number } }) {
  return class TestRoom extends Room<{ state: HereState }> {
    override maxClients = MAX_PLAYERS
    readonly #seen = new Map<string, Seen>()

    override onCreate(): void {
      this.setState(new Here())
      this.onMessage('move', (client: Client, message: unknown) => {
        if (!this.#counts(client)) return
        const spot = spotFrom(message)
        const square = this.state.players.get(client.sessionId)
        if (spot === null || square === undefined) return
        square.x = spot.x
        square.y = spot.y
      })
      this.clock.setInterval(() => this.#letGoQuietOnes(), deps.sweepMs)
    }

    override onJoin(client: Client): void {
      if (deps.connected.count >= deps.connected.most) throw new Error('The server is full.')
      deps.connected.count++
      const at = deps.now()
      this.#seen.set(client.sessionId, { last: at, windowStart: at, inWindow: 0 })
      this.state.players.set(client.sessionId, new Square({ x: 152, y: 82 }))
    }

    override onLeave(client: Client): void {
      if (this.#seen.delete(client.sessionId)) deps.connected.count--
      this.state.players.delete(client.sessionId)
    }

    /** True when this message is within the player's 30 a second; it also marks the player as still here. */
    #counts(client: Client): boolean {
      const seen = this.#seen.get(client.sessionId)
      if (seen === undefined) return false
      const at = deps.now()
      seen.last = at
      if (at - seen.windowStart >= 1000) {
        seen.windowStart = at
        seen.inWindow = 0
      }
      seen.inWindow++
      return seen.inWindow <= MAX_MESSAGES_PER_SECOND
    }

    #letGoQuietOnes(): void {
      const at = deps.now()
      for (const client of this.clients)
        if (at - (this.#seen.get(client.sessionId)?.last ?? at) >= IDLE_MS) client.leave()
    }
  }
}
