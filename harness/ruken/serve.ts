// Starts the room server and Ruken's stand-in with the built test game, prints the play page's address, and runs
// until stopped (Ctrl+C), so a person or `verify` can play the game the way Ruken shows it.
import { BUILT, GAME, PASSES, startRoom } from './play.ts'
import { startStandIn } from './stand-in.ts'

const room = await startRoom(Number(process.env['ROOM_PORT'] ?? 2567))
const standIn = await startStandIn({
  folders: { [GAME]: BUILT },
  passes: PASSES,
  connect: ` ${room.origin} ${room.origin.replace(/^http/, 'ws')}`,
})
const search = `?room=${encodeURIComponent(room.origin)}`
console.log(`Room server: ${room.origin}`)
console.log(`Play: ${standIn.play(GAME, PASSES[0]!, search)}`)
console.log(`Second pass: ${standIn.play(GAME, PASSES[1]!, search)}`)
const stop = async () => {
  await standIn.close()
  await room.close()
  process.exit(0)
}
process.on('SIGINT', () => void stop())
process.on('SIGTERM', () => void stop())
