import { execFileSync } from 'node:child_process'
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

function probe(host?: string) {
  const env: NodeJS.ProcessEnv = { ...process.env, PORT: '0' }
  if (host === undefined) delete env['HOST']
  else env['HOST'] = host
  return execFileSync('node', ['--input-type=module', '--eval', `
    import { tracingChannel } from 'node:diagnostics_channel'
    let bound
    tracingChannel('net.server.listen').asyncEnd.subscribe(({ server }) => { bound = server.address() })
    await import('./servers/rooms/main.ts')
    const response = await fetch('http://127.0.0.1:' + bound.port + '/health')
    console.log(bound.address, response.status)
    process.kill(process.pid, 'SIGTERM')
  `], { env, encoding: 'utf8', timeout: 4000 })
}

test('the container entry point serves health on all IPv4 interfaces by default', () => {
  expect(probe()).toContain('0.0.0.0 200')
})

test('the container entry point honors a loopback HOST and serves health there', () => {
  expect(probe('127.0.0.1')).toContain('127.0.0.1 200')
})
