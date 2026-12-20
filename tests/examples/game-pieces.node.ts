import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  type Game, type Inputs, type State, createContext, createSaves, hashState, loadGame, newState, provide, recordPlay, release,
  replayPlay, restoreState, serialize, step, takeCheckpoint, takeFeedback, takeHints,
} from '@automataframework/core'
import { shellKinds } from '@automataframework/shell/kinds'
// Load the same games the browser starts. Only replace the DOM host.
const shell = import.meta.resolve('@automataframework/shell')
const helperPage = import.meta.resolve('../../examples/core/little-helpers/page.ts')
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true }
    if (url === helperPage) return { format: 'module', source: 'export function openPage() { return {} }', shortCircuit: true }
    if (url !== shell) return next(url, context)
    return { format: 'module', source: 'export function startGame() {}', shortCircuit: true }
  },
})
const { game: helpers } = await import('../../examples/core/little-helpers/main.ts')
const { sign } = await import('../../examples/core/little-helpers/game.ts')
const { game: town } = await import('../../examples/core/a-day-in-town/main.ts')
const { game: doors } = await import('../../examples/core/checkpoints-and-doors/main.ts')
const { game: way } = await import('../../examples/core/find-the-way/main.ts')
const { game: signs } = await import('../../examples/core/signs-and-fair-play/main.ts')
const { game: yard } = await import('../../examples/core/take-a-hit/main.ts')

function memorySlots(slug: string, version = 1) {
  const files = new Map<string, string>()
  return createSaves({
    get: key => files.get(key) ?? null,
    set: (key, value) => files.set(key, value),
    remove: key => { files.delete(key) },
  }, slug, () => 123, version)
}

const start = { players: 1, seed: 42 }
const input = (move = 0, ...down: string[]): Inputs => [{ down, sticks: { move: [move, 0] } }]
const walk = (ticks: number, direction = 0) => Array<Inputs>(ticks).fill(input(direction))
const press = (action: string) => input(0, action)

async function play(slug: string, run: () => void) {
  const folder = join(import.meta.dirname, '../../examples/core', slug, 'public')
  const own = createContext()
  const files = await loadGame(path => readFile(join(folder, path), 'utf8'), own, { kinds: shellKinds })
  assert(files.ok, JSON.stringify(files))
  try {
    provide(own, run)
  } finally {
    release(own)
  }
}

function journey<World>(slug: string, game: Game<World>, before: Inputs[], after: Inputs[], check: (end: State<World>) => void) {
  test(slug + ' replays every input to the same hash', () => play(slug, () => {
    const recording = recordPlay(game, start)
    const end = [...before, ...after].map(frame => recording.push(frame)).at(-1)!
    check(end)
    const expected = hashState(end)
    const replay = replayPlay(game, recording.finish())
    assert(replay.same)
    assert.equal(hashState(replay.state), expected)
  }))

  test(slug + ' loads a mid-play save and finishes with the uninterrupted hash', () => play(slug, () => {
    const run = (state: State<World>, frames: Inputs[]) => frames.reduce((at, frame) => step(game, at, frame), state)
    const middle = run(newState(game, start), before)
    const slots = memorySlots(slug)
    assert(slots.write('1', middle).ok)
    const expected = hashState(run(middle, after))
    const loaded = slots.read('1')
    assert(loaded.ok)
    const end = run(loaded.value as State<World>, after)
    check(end)
    assert.equal(hashState(end), expected)
  }))
}

journey('take-a-hit', yard, [press('big'), ...walk(18), press('small'), ...walk(40)],
  [press('small'), ...walk(179)], end => assert.equal(end.game.life.health.now, 1))

journey('checkpoints-and-doors', doors, [...walk(26, -1), press('use'), ...walk(63, 1), press('use'), ...walk(45)],
  [...walk(147), ...walk(108, 1), press('use'), ...walk(42), ...walk(130, 1)], end => {
    assert.equal(end.game.life.deaths, 1)
    assert.equal(end.game.levels.now, 'exit')
    assert.equal(end.outcome, 'win')
  })

journey('signs-and-fair-play', signs, walk(31, 1), [...walk(60, 1), ...walk(15), press('next'), press('use')], end => {
  assert.equal(end.game.gems, '3/3')
  assert.equal(end.game.opened, 1)
  assert(end.game.signs.seen['west'])
})

journey('a-day-in-town', town, [...walk(41, 1), press('take'), press('use'), input(), press('use'), ...walk(5)],
  [...walk(26, 1), press('use'), ...walk(23, 1), press('use'), ...walk(2400)], end => {
    assert.equal(end.game.goal, 'finished')
    assert.equal(end.game.day, 2)
    const { qualities: flags } = end.game.memory
    assert(flags['unpaid'] && flags['goal.miller.closed'] && flags['goal.cat.done'])
  })

journey('find-the-way', way, [...walk(7), press('use'), ...walk(2)],
  [...walk(66), press('map'), ...walk(18), press('use'), ...walk(110)], end => {
    assert.equal(end.game.map, 'graph')
    assert.equal(end.game.searches, 4)
    assert.equal(end.game.walk.version, 2)
  })

// Exported from bec1cf4 with preview 279 after 12 ticks, with both sign actions set.
const legacy = await readFile(join(import.meta.dirname, 'little-helpers-v1.json'), 'utf8')
test('Little helpers restores the door, sign and round from an unversioned save', () => play('little-helpers', () => {
  let state = newState(helpers, start)
  for (const frame of walk(12, 1)) state = step(helpers, state, frame)
  state.world.query(sign).updateEach(([board]) => {
    board.read = true
    board.turned = true
  })
  const expected = structuredClone(serialize(state))
  assert.equal(helpers.version, 2)
  const slots = memorySlots('little-helpers', helpers.version)
  assert(slots.importInto('2', legacy).ok)
  const restored = slots.read('2')
  assert(restored.ok)
  assert.deepEqual(serialize(restored.value), expected)
}))

test('the second hit is safe and healing starts exactly three seconds after the first', () => play('take-a-hit', () => {
  let state = step(yard, newState(yard, start), press('big'))
  assert.deepEqual(takeFeedback().map(effect => effect.type), ['shake', 'flash', 'rumble'])
  state = step(yard, state, press('small'))
  assert.equal(state.game.life.health.now, 2)
  for (const frame of walk(178)) state = step(yard, state, frame)
  assert.equal(state.game.life.health.now, 2)
  assert.equal(step(yard, state, input()).game.life.health.now, 3)
}))

test('the lamp saves, each death takes 150 ticks and Retry carries the total back', () => play('checkpoints-and-doors', () => {
  let state = newState(doors, start)
  const run = (frames: Inputs[]) => { for (const frame of frames) state = step(doors, state, frame) }
  run(walk(26, -1))
  assert.equal(takeCheckpoint(), false)
  run([press('use')])
  assert(takeCheckpoint())
  const lamp = structuredClone(serialize(state))
  for (let death = 1; death <= 3; death++) {
    run([...walk(63, 1), press('use'), ...walk(149)])
    assert.equal(state.game.life.health.now, 0)
    run([input()])
    assert.equal(state.game.life.deaths, death)
    if (death < 3) {
      assert.equal(state.game.levels.change?.reason, 'respawn')
      assert(state.game.levels.change?.urgent)
      assert.equal(state.game.x, 382)
      run(walk(21))
      assert.equal(state.game.x, 130)
      assert.equal(takeCheckpoint(), false)
      run(walk(21))
      assert.equal(state.game.levels.change, null)
      assert(takeCheckpoint())
    }
  }
  assert.equal(state.outcome, 'lose')
  const lost = structuredClone(state.game)
  const saved = restoreState(lamp)
  assert(saved.ok)
  doors.retry!(saved.state, { ...state, game: lost })
  assert.equal(saved.state.game.life.deaths, 3)
  assert.equal(saved.state.game.x, 130)
}))

test('the courier keeps its step, then searches once for the shorter way', () => play('find-the-way', () => {
  let state = newState(way, start)
  for (const frame of walk(5)) state = step(way, state, frame)
  const offered = takeHints()
  assert.deepEqual(offered.map(hint => hint.thing), ['gate'])
  assert.deepEqual(offered[0]?.at, { x: 305, y: 195 - 14 - 18 })
  const { steps, position2D: { x, y } } = state.game
  state = step(way, state, press('use'))
  assert.equal(state.game.searches, 1)
  assert.equal(Math.hypot(state.game.position2D.x - x, state.game.position2D.y - y), 2)
  for (const frame of walk(10)) state = step(way, state, frame)
  assert.equal(state.game.searches, 2)
  assert(state.game.steps < steps)
  for (const frame of walk(10, -1)) state = step(way, state, frame)
  assert.deepEqual(takeHints(), [])
}))

test('holding the pointer in town leaves walking to the movement stick', () =>
  play('a-day-in-town', () => {
    let state = newState(town, start)
    const pointer = { down: ['pointer'], sticks: { pointer: [600, 0] as [number, number] } }
    for (let tick = 0; tick < 10; tick++) state = step(town, state, [pointer])
    assert.equal(state.game.x, 192)
    state = step(town, state, [{ ...pointer, sticks: { ...pointer.sticks, move: [-1, 0] } }])
    assert.equal(state.game.x, 188)
  }))

test('the west sign speaks once, the east sign on each visit, and a turn holds the last offer briefly', () =>
  play('signs-and-fair-play', () => {
    let state = newState(signs, start)
    function visit(x: number) {
      state = step(signs, state, input(Math.max(-1, Math.min(1, (x - state.game.x) / 4))))
      return takeFeedback().filter(effect => effect.type === 'sign').map(effect => effect.words)
    }
    assert.deepEqual(visit(198), ['firstSign'])
    for (let index = 0; index < 6; index++) visit(222)
    for (let index = 0; index < 6; index++) assert.deepEqual(visit(198), [])
    for (let lap = 0; lap < 2; lap++) {
      const words: string[] = []
      for (let tick = 0; tick < 95; tick++) words.push(...visit(562))
      assert.deepEqual(words, ['secondSign'])
      if (lap === 0) {
        for (let tick = 0; tick < 46; tick++) visit(380)
      }
    }
    for (const frame of walk(15)) state = step(signs, state, frame)
    assert.equal(state.game.target.id, 2)
    // At one pixel per unit the marker centre sits 18px above the edge of the dotted ring.
    const aboveRing = 232 - 33 - 18
    assert.deepEqual(takeHints()[0]?.at, { x: 595, y: aboveRing })
    visit(558)
    assert.equal(state.game.target.id, 1)
    assert.deepEqual(takeHints()[0]?.at, { x: 533, y: aboveRing })
    visit(562)
    assert.equal(state.game.target.id, 1)
    for (const frame of walk(12)) state = step(signs, state, frame)
    assert.equal(state.game.target.id, 2)
  }))

test('the miller branch reaches the festival without feeding the cat and the baker sleeps at night', () =>
  play('a-day-in-town', () => {
    let state = newState(town, start)
    const run = (frames: Inputs[]) => { for (const frame of frames) state = step(town, state, frame) }
    run([...walk(41, 1), press('use')])
    assert.equal(state.game.activity, 'chat')
    assert.equal(takeHints().at(-1)?.label, 'bread')
    assert(state.game.confirmUntil > state.tick)
    run([input()])
    assert.equal(takeHints().at(-1)?.label, 'baker')
    run([...walk(66, -1), press('use')])
    assert.equal(takeHints().at(-1)?.label, 'miller')
    assert(state.game.memory.qualities['goal.baker.closed'])
    run([...walk(115, 1), press('use')])
    assert.equal(takeHints().at(-1)?.label, 'festival')
    assert(state.game.confirmUntil > state.tick)
    assert.equal(state.game.goal, 'finished')
    assert(!state.game.memory.qualities['goal.cat.done'])
    run(walk(1800))
    assert.equal(state.game.activity, 'sleep')
  }))

test('a closed graph gate sends the courier round the mill, an open one over the bridge', () =>
  play('find-the-way', () => {
    let state = step(way, newState(way, start), press('map'))
    assert.deepEqual(state.game.walk.places, [0, 3, 4, 5, 2])
    for (const frame of walk(70)) state = step(way, state, frame)
    assert.equal(state.game.searches, 1)
    state = step(way, state, press('use'))
    while (state.tick < 186) state = step(way, state, input())
    assert.equal(state.game.searches, 2)
    state = step(way, newState(way, start), input(0, 'map', 'use'))
    assert.deepEqual(state.game.walk.places, [0, 1, 2])
    assert.equal(state.game.searches, 1)
  }))
