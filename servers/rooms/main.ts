import { startRoomServer } from '@automataframework/rooms'

const server = await startRoomServer({ port: Number(process.env['PORT'] ?? 2567) })
console.log(`Rooms ready on port ${server.port}`)
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close())
