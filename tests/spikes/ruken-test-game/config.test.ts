import { describe, expect, test } from 'bun:test'
import { ROOM_HOST, roomEndpoint } from '../../../spikes/ruken-test-game/src/config.ts'

describe('where the room server is', () => {
  test('on Ruken it is the Fly host', () => {
    expect(roomEndpoint({ hostname: 'g-abc.games.ruken.io', search: '' })).toBe(`https://${ROOM_HOST}`)
  })

  test('room= in the search wins on localhost and 127.0.0.1 only', () => {
    expect(roomEndpoint({ hostname: 'localhost', search: '?room=http%3A%2F%2F127.0.0.1%3A4000' })).toBe('http://127.0.0.1:4000')
    expect(roomEndpoint({ hostname: '127.0.0.1', search: '?room=http://127.0.0.1:5' })).toBe('http://127.0.0.1:5')
    expect(roomEndpoint({ hostname: 'example.com', search: '?room=http://evil.example' })).toBe(`https://${ROOM_HOST}`)
    expect(roomEndpoint({ hostname: 'localhost', search: '' })).toBe(`https://${ROOM_HOST}`)
  })
})
