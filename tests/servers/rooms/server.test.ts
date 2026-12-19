import { expect, test } from 'bun:test'
import { startRoomServer } from '@automataframework/rooms'

test('the local rooms server answers the hosting health check', async () => {
  const server = await startRoomServer({ port: 0 })
  try {
    const response = await fetch(`http://127.0.0.1:${server.port}/health`)
    expect(response.status).toBe(200)
  } finally {
    await server.close()
  }
})
