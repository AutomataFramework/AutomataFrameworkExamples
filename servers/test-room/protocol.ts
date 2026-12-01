// What the room server and the game agree on. No imports, so the game's build takes it as it is.
export const ROOM_NAME = 'test'
/** Players in one room; a ninth starts a second room. */
export const MAX_PLAYERS = 8
/** Players on the whole server, so a public server stays small. */
export const MAX_CONNECTED = 64
/** Messages one player may send in a second; the rest are dropped. */
export const MAX_MESSAGES_PER_SECOND = 30
/** A player who sends nothing for this long is let go, so a forgotten tab lets the machine stop. */
export const IDLE_MS = 600_000
/** How often the game sends its square's place, at most. */
export const SENDS_PER_SECOND = 10
export const FIELD = { width: 320, height: 180, square: 16 }

export type Spot = { x: number; y: number }

const clamp = (value: number, most: number): number => Math.min(most, Math.max(0, value))

/** A spot from anything a player sent: null unless `x` and `y` are finite numbers, else kept inside the field. */
export function spotFrom(value: unknown): Spot | null {
  if (typeof value !== 'object' || value === null) return null
  const { x, y } = value as Record<string, unknown>
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return null
  return { x: clamp(x, FIELD.width - FIELD.square), y: clamp(y, FIELD.height - FIELD.square) }
}
