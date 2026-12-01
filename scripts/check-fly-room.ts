// Fails when the shared room server on Fly.io could cost more than it should: it must be one shared-cpu-1x machine
// with 256 MB that stops when nobody is connected, starts on the first connection, and keeps none running when idle.
// It reads Fly's Machines API (`GET https://api.machines.dev/v1/apps/<app>/machines`, field names from Fly's
// machines-resource page) with `FLY_API_TOKEN`, which it never prints.
//
// Usage: node scripts/check-fly-room.ts <app> [--wait-stopped <seconds>]
import { fileURLToPath } from 'node:url'

/** The part of a machine, as Fly's Machines API returns it, that this check reads. */
export type FlyMachine = {
  id: string
  state: string
  region: string
  config: {
    guest?: { cpu_kind?: string; cpus?: number; memory_mb?: number }
    services?: { autostop?: string | boolean; autostart?: boolean; min_machines_running?: number }[]
  }
}

/** Everything about the machines that costs more than one smallest machine stopped when idle. Pure. */
export function machineProblems(machines: readonly FlyMachine[]): string[] {
  if (machines.length !== 1) return [`The app has ${machines.length} machines. It should have 1.`]
  const problems: string[] = []
  for (const { id, config } of machines) {
    const guest = config.guest ?? {}
    if (guest.cpu_kind !== 'shared') problems.push(`${id} has a ${guest.cpu_kind ?? 'unknown'} CPU, not a shared one.`)
    if (guest.cpus !== 1) problems.push(`${id} has ${guest.cpus ?? 'an unknown number of'} CPUs, not 1.`)
    if (guest.memory_mb !== 256) problems.push(`${id} has ${guest.memory_mb ?? 'an unknown amount of'} MB of memory, not 256.`)
    const services = config.services ?? []
    if (services.length === 0) problems.push(`${id} has no service, so nothing starts or stops it.`)
    for (const service of services) {
      if (service.autostop !== 'stop' && service.autostop !== true) problems.push(`${id} does not stop when nobody is connected.`)
      if (service.autostart !== true) problems.push(`${id} does not start when someone connects.`)
      const least = service.min_machines_running ?? 0
      if (least > 0) problems.push(`${id} keeps ${least} machine${least === 1 ? '' : 's'} running even when idle.`)
    }
  }
  return problems
}

/** True when every machine is stopped, so the room costs nothing while nobody plays. */
export function allStopped(machines: readonly FlyMachine[]): boolean {
  return machines.every((m) => m.state === 'stopped')
}

/** A token from `fly tokens create` starts with "FlyV1 " and is sent as it is; any other goes after "Bearer". */
const authorization = (token: string): string => (token.startsWith('FlyV1 ') ? token : `Bearer ${token}`)

async function readMachines(app: string, token: string): Promise<FlyMachine[]> {
  const response = await fetch(`https://api.machines.dev/v1/apps/${encodeURIComponent(app)}/machines`, {
    headers: { authorization: authorization(token) },
  })
  if (!response.ok) throw new Error(`Fly answered ${response.status} for the machines of ${app}.`)
  return (await response.json()) as FlyMachine[]
}

const show = (machines: readonly FlyMachine[]) => {
  for (const m of machines) {
    const g = m.config.guest ?? {}
    console.log(`${m.id} in ${m.region}: ${m.state}, ${g.cpus ?? '?'} ${g.cpu_kind ?? '?'} CPU, ${g.memory_mb ?? '?'} MB`)
  }
}

async function main(args: string[]): Promise<number> {
  const [app] = args
  const token = process.env['FLY_API_TOKEN']
  if (app === undefined) throw new Error('Name the Fly app, for example: node scripts/check-fly-room.ts automata-examples-rooms')
  if (!token) throw new Error('FLY_API_TOKEN is not set.')
  const waitAt = args.indexOf('--wait-stopped')
  const waitSeconds = waitAt === -1 ? 0 : Number(args[waitAt + 1])
  let machines = await readMachines(app, token)
  show(machines)
  const problems = machineProblems(machines)
  if (problems.length > 0) {
    console.error(problems.map((p) => `  - ${p}`).join('\n'))
    return 1
  }
  if (waitAt === -1) return 0
  // Asks again every 15 seconds, within Fly's rate limits, until every machine is stopped or the time runs out.
  const until = Date.now() + waitSeconds * 1000
  while (!allStopped(machines)) {
    if (Date.now() >= until) {
      console.error(`Not every machine stopped within ${waitSeconds} seconds.`)
      return 1
    }
    // oxlint-disable-next-line no-await-in-loop -- one look every 15 seconds
    await new Promise((done) => setTimeout(done, 15_000))
    // oxlint-disable-next-line no-await-in-loop -- one look every 15 seconds
    machines = await readMachines(app, token)
    show(machines)
  }
  console.log('Every machine is stopped.')
  return 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2))
