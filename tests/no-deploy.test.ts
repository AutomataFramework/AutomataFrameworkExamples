import { readFileSync, readdirSync } from 'node:fs'
import { expect, test } from 'bun:test'

const text = (path: string) => readFileSync(path, 'utf8')

function deploysRooms(command: string, script = '', folder = ''): boolean {
  if (/^deploy:rooms\b/i.test(script)) return true
  if (folder === 'servers/rooms' && /\b(?:deploy|launch)\b/i.test(`${script} ${command}`)) return true
  return /\bdeploy:rooms\b/i.test(command) ||
    (/\bdeploy\b/i.test(command) && /servers[\\/]rooms\b|automata-online-rooms\b|\brooms-server\b/i.test(command))
}

test('the deployment guard distinguishes the two room servers', () => {
  for (const command of ['flyctl deploy -c servers/rooms/fly.toml', 'cd servers/rooms\nfly deploy',
    'fly deploy --app automata-online-rooms', 'pnpm deploy:rooms', 'pnpm --filter rooms-server deploy'])
    expect(deploysRooms(command)).toBe(true)
  expect(deploysRooms('node publish.js', 'deploy:rooms')).toBe(true)
  expect(deploysRooms('node publish.js', 'deploy', 'servers/rooms')).toBe(true)
  expect(deploysRooms('flyctl deploy', 'ship', 'servers/rooms')).toBe(true)
  expect(deploysRooms('fly launch', 'ship', 'servers/rooms')).toBe(true)
  expect(deploysRooms('wrangler deploy')).toBe(false)
  expect(deploysRooms('flyctl deploy --config servers/test-room/fly.toml')).toBe(false)
})

test('O14: neither workflows nor package scripts deploy the online room server', () => {
  const workflows = '.github/workflows'
  for (const file of readdirSync(workflows).filter((name) => /\.ya?ml$/.test(name))) {
    const commands = text(`${workflows}/${file}`).replace(/^\s*#.*$/gm, '')
    expect(deploysRooms(commands), file).toBe(false)
  }
  for (const file of new Bun.Glob('**/package.json').scanSync({ onlyFiles: true, dot: true })) {
    if (/(^|\/)(node_modules|dist|\.git)\//.test(file)) continue
    const scripts: Record<string, string> = JSON.parse(text(file)).scripts ?? {}
    for (const [name, command] of Object.entries(scripts))
      expect(deploysRooms(command, name, file.split('/').slice(0, -1).join('/')), `${file} ${name}`).toBe(false)
  }
})

test('O14: rooms can sleep at zero on one small stateless machine', () => {
  const config = Bun.TOML.parse(text('servers/rooms/fly.toml'))
  expect(config).toMatchObject({
    http_service: { min_machines_running: 0, auto_stop_machines: 'stop', auto_start_machines: true,
      checks: [{ path: '/health', method: 'GET' }] },
    vm: [{ size: 'shared-cpu-1x', memory: '256mb' }],
  })
  expect(config).not.toHaveProperty('mounts')
  const docker = text('servers/rooms/Dockerfile')
  expect(docker).toMatch(/^FROM node:24-slim@sha256:[a-f0-9]{64}$/m)
  expect(docker).toMatch(/^RUN .*pnpm install --frozen-lockfile --filter rooms-server --prod$/m)
  expect(docker).toMatch(/^USER node$/m)
})
