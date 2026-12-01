// The room server as Fly runs it: `node main.ts`, on the port Fly gives.
import { startRoomServer } from './room-server.ts'

const { port } = await startRoomServer({ port: Number(process.env['PORT'] ?? 2567) })
console.log(`Room server ready on port ${port}.`)
