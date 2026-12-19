import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  type Controls, type Game, type PlayerInput, createContext, createRollbackSession, hashState, inputDelayTicks,
  loadEpisode, loadGame, newState, provide, step,
} from '@automataframework/core'
import { shellKinds } from '@automataframework/shell/kinds'

const directory = process.argv[2]!
const publicPath = (path: string) => join(directory, 'public', path)
const read = (path: string) => readFile(publicPath(path), 'utf8')
const { id } = JSON.parse(await read('automata.json'))
const episode = id === 'one-more-episode' ? 'morning' : undefined
const players = ['play-online', 'play-together'].includes(id) ? 4 : 1

// Each process registers just one game's traits. Leave the actual systems and content intact.
const main = pathToFileURL(join(directory, 'main.ts'))
const shell = import.meta.resolve('@automataframework/shell')
const views = ['page.ts', 'pane.ts', 'demo.ts'].map((file) => new URL(file, main).href)
registerHooks({
  load(url, context, nextLoad) {
    let source: string
    if (url === shell) source = `
      export let game
      export function startGame(example) { game = example; return {} }
      export const playerColours = { get: () => ['#2673df'] }, softLook = {}
    `
    else if (views.includes(url)) source = `
      import { fail } from 'node:assert'
      export function openPage() { return { openPane() {} } }
      export function installDemo() {}
      export function openControls() { fail('Unexpected controls channel') }
      export function openControlsPane() { fail('Unexpected controls pane') }
    `
    else if (url.endsWith('.css')) source = ''
    else return nextLoad(url, context)
    return { format: 'module', source, shortCircuit: true }
  },
})
Object.defineProperties(globalThis, {
  location: { value: { search: '' } },
  localStorage: { value: { getItem: () => null } },
  document: { value: { documentElement: { lang: 'en' } } },
})
await import(main.href)
const { game }: { game: Game<unknown> } = await import(shell)

async function loaded() {
  const context = createContext()
  const result = await loadGame(read, context, { kinds: shellKinds })
  assert(result.ok, JSON.stringify(result))
  if (episode) assert((await loadEpisode(read, episode, context)).ok)
  return context
}

const reference = await loaded()
const context = await loaded()
let seed = 1789
const roll = (limit: number) => (seed = seed * 16807 % 2147483647) % limit
const start = { players, seed, ...(episode ? { episode } : {}) }
const controls = 'config/controls.json'
const actions: Controls['actions'] = existsSync(publicPath(controls)) ? JSON.parse(await read(controls)).actions : []
const buttons = actions.filter((action) => action.kind === 'button').map((action) => action.id)
const frames = Array.from({ length: 180 }, (_, tick) => Array.from({ length: players }, (): PlayerInput =>
  tick < inputDelayTicks ? { down: [], sticks: {} } : {
    down: buttons.filter(() => roll(4) === 0), sticks: { move: [roll(3) - 1, roll(3) - 1] },
  }))

// The reference never restores. Supply identical confirmed actions to every seat in the session.
const hashes = provide(reference, () => {
  let state = newState(game, start)
  const result = [hashState(state)]
  for (const inputs of frames) {
    state = step(game, state, structuredClone(inputs))
    assert.equal(state.tick, result.length)
    result.push(hashState(state))
  }
  return result
})
const session = createRollbackSession(game, start, { context, place: 0 })
function advance(from: number, to: number) {
  for (let place = 0; place < players; place++) {
    session.receive({ type: 'inputs', place, from, at: from, list: frames.slice(from, to).map((row) => row[place]!) })
  }
  session.catchUp(to)
  assert.equal(session.confirmed, to)
  assert.equal(hashState(session.state), hashes[to], `${id} tick ${to}`)
}

const snapshots = [session.capture()]
for (let tick = 0; tick < frames.length; tick++) {
  advance(tick, tick + 1)
  snapshots.push(session.capture())
}
for (let check = 0; check < 50; check++) {
  const tick = roll(frames.length - 10)
  session.restore(snapshots[tick]!, [])
  assert.equal(hashState(session.state), hashes[tick], `${id} restored tick ${tick}`)
  advance(tick, tick + 1 + roll(10))
}
