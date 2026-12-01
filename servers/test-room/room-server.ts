// The room server: Colyseus rooms of up to 8 players, each player a square at a spot, and `/health` for Fly. It keeps
// no data and logs no player's address. Matchmaking lets any site in, because a game's site on Ruken is not known
// ahead.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createEndpoint, createRouter, defineRoom, defineServer } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import { MAX_CONNECTED, ROOM_NAME } from './protocol.ts'
import { makeTestRoom } from './room.ts'

/** How often the server looks for players gone quiet. */
const SWEEP_MS = 1000

export async function startRoomServer(options: { port: number; now?: () => number }): Promise<{
  port: number
  close(): Promise<void>
}> {
  const now = options.now ?? Date.now
  const http = createServer()
  const health = createEndpoint('/health', { method: 'GET' }, async () =>
    new Response('ok', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } }),
  )
  const server = defineServer({
    rooms: { [ROOM_NAME]: defineRoom(makeTestRoom({ now, sweepMs: SWEEP_MS, connected: { count: 0, most: MAX_CONNECTED } })) },
    routes: createRouter({ health }),
    transport: new WebSocketTransport({ server: http }),
    gracefullyShutdown: false,
    greet: false,
  })
  await server.listen(options.port, '0.0.0.0')
  return {
    port: (http.address() as AddressInfo).port,
    async close() {
      await server.gracefullyShutdown(false)
      if (http.listening) await new Promise<void>((done) => http.close(() => done()))
    },
  }
}
