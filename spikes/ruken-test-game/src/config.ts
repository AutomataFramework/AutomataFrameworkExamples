// Where the room server is. On Ruken the game's frame may reach only the hosts its maker listed, and this is the one.
export const ROOM_HOST = 'automata-examples-rooms.fly.dev'

const LOCAL = new Set(['localhost', '127.0.0.1'])

/** The room server's address. Only a game served from this machine may point it elsewhere, with `room=` (the tests). */
export function roomEndpoint(at: { hostname: string; search: string }): string {
  const asked = LOCAL.has(at.hostname) ? new URLSearchParams(at.search).get('room') : null
  return asked || `https://${ROOM_HOST}`
}
