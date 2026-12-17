// The Little helpers example (step 10a): a square whose movement is one state machine (Standing and Walking under a
// parent that shares Dash; Opening and Hurt pushed on top and popped back) beside a second one (holding nothing,
// holding the star). The rules run in plain Node, so every state, the chest, the sign, the dash, the hearts, the
// countdown, a save while Opening and a replay are checked here; the browser cases are
// `harness/cases/core/little-helpers.ts`. Spec: Framework
// `docs/superpowers/specs/2026-12-16-step-10a-game-helpers-design.md`, criterion 23.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import {
  type Inputs,
  type State,
  createContext,
  hashState,
  loadGame,
  newState,
  position2D,
  recordPlay,
  replayPlay,
  restoreState,
  serialize,
  step,
  takeHints,
  takePopups,
  ticksFromSeconds,
} from '@automataframework/core'
import { shellKinds } from '@automataframework/shell/kinds'
import {
  type Helpers,
  dashCooldown,
  makeRound,
  landing,
  openTicks,
  places,
  roundTicks,
  sign,
  squareSize,
  star,
  walker,
} from '../../examples/core/little-helpers/game.ts'

const game = makeRound((y) => y)
const example = join(import.meta.dirname, '..', '..', 'examples', 'core', 'little-helpers')
const text = (path: string): string => readFileSync(join(example, 'public', path), 'utf8')
const file = <Shape>(path: string): Shape => JSON.parse(text(path)) as Shape

type Press = { down?: string[]; move?: number }
const inputs = ({ down = [], move = 0 }: Press = {}): Inputs => [{ down, sticks: { move: [move, 0] } }]
const start = () => newState(game, { players: 1, seed: 7 })
/** Steps `count` ticks with the same inputs; drains the hints and pop-ups each asks for, keeping the last tick's. */
function run(state: State<Helpers>, count: number, press: Press = {}) {
  let hints = takeHints()
  let popups: string[] = []
  for (let tick = 0; tick < count && state.outcome === null; tick += 1) {
    state = step(game, state, inputs(press))
    hints = takeHints()
    popups = [...popups, ...takePopups()]
  }
  return { state, hints, popups }
}
const signOf = (state: State<Helpers>) => state.world.queryFirst(sign)?.get(sign)
/** One tap: down a tick, up a tick (as the shell's own tap is). */
const tap = (state: State<Helpers>, name: string) => run(run(state, 1, { down: [name] }).state, 1).state
const squareX = (state: State<Helpers>): number => state.world.queryFirst(walker, position2D)?.get(position2D)?.x ?? -1
const starOf = (state: State<Helpers>) => state.world.queryFirst(star, position2D)?.get(position2D)
/** Walks until the square's middle is at `x` (within a step), then stands one tick. */
function walkTo(state: State<Helpers>, x: number) {
  for (let tick = 0; tick < 600 && Math.abs(squareX(state) + squareSize / 2 - x) > 2; tick += 1)
    state = run(state, 1, { move: squareX(state) + squareSize / 2 < x ? 1 : -1 }).state
  return run(state, 1).state
}
/** Holds `use` long enough to open the chest, from standing by it. */
const openChest = (state: State<Helpers>) => run(run(state, 1, { down: ['use'] }).state, openTicks + 2, { down: ['use'] }).state

describe('the Little helpers example', () => {
  test('its files load as the shell loads them', async () => {
    const result = await loadGame(async (path) => text(path), createContext(), { kinds: shellKinds })
    expect(result).toMatchObject({ ok: true })
  })

  test('a new game stands with empty hands, three hearts, a full dash bar and 1:05 to go', () => {
    const state = start()
    expect(state.game).toMatchObject({ moving: ['standing'], holding: ['empty'], hearts: 3, dashBar: 1 })
    expect(state.game.timeLeft).toBe(ticksFromSeconds(65))
    expect(roundTicks).toBe(3900)
  })

  test('the stick walks (Walking), letting go stands (Standing): both under the parent that shares Dash', () => {
    let state = run(start(), 10, { move: 1 }).state
    expect(state.game.moving).toEqual(['walking'])
    expect(squareX(state)).toBeGreaterThan(places.start)
    state = run(state, 2).state
    expect(state.game.moving).toEqual(['standing'])
    state = run(state, 30, { move: -1 }).state
    expect(squareX(state)).toBe(0) // held at the left edge
  })

  test('Dash is pushed on top from Standing or Walking, popped after 0.4 s, then waits out a 2 s cooldown', () => {
    let state = run(start(), 1, { down: ['dash'] }).state
    expect(state.game.moving).toEqual(['standing', 'dashing'])
    expect(state.game.dashBar).toBe(0)
    const from = squareX(state)
    state = run(state, ticksFromSeconds(0.4)).state
    expect(state.game.moving).toEqual(['standing'])
    expect(squareX(state) - from).toBeGreaterThan(150)
    // Pressed again during the cooldown: nothing happens.
    state = run(run(state, 1).state, 1, { down: ['dash'] }).state
    expect(state.game.moving).toEqual(['standing'])
    expect(state.game.dashBar).toBeGreaterThan(0)
    expect(state.game.dashBar).toBeLessThan(1)
    state = run(state, dashCooldown).state
    expect(state.game.dashBar).toBe(1)
    state = run(state, 1, { move: 1 }).state
    state = run(state, 1, { down: ['dash'], move: 1 }).state
    expect(state.game.moving).toEqual(['walking', 'dashing'])
  })

  test('by the chest one hint shows, Open with a ring; holding Use pushes Opening, letting go early pops it shut', () => {
    let state = walkTo(start(), places.chest - 50)
    let seen = run(state, 1)
    state = seen.state
    expect(seen.hints).toEqual([{ label: 'open', thing: 'chest', at: { x: places.chest, y: 174 }, box: { x: 216.5, y: 226, width: 53, height: 54 }, lit: true, hold: 0 }])
    seen = run(state, 20, { down: ['use'] })
    state = seen.state
    expect(state.game.moving).toEqual(['standing', 'opening'])
    expect(seen.hints[0]?.hold).toBeGreaterThan(0.2)
    state = run(state, openTicks).state // let go: the ring drains, Opening pops, the chest stays shut
    expect(state.game.moving).toEqual(['standing'])
    expect(state.game.opened).toBe(0)
    expect(starOf(state)).toBeUndefined()
  })

  test('held for a second the chest opens and a star pops out, landing where the dice put it', () => {
    let state = openChest(walkTo(start(), places.chest - 50))
    expect(state.game.moving).toEqual(['standing'])
    expect(run(state, 1).hints).toEqual([]) // an open chest offers nothing
    state = run(state, ticksFromSeconds(1.2)).state
    const landed = starOf(state)
    expect(landed?.x).toBeGreaterThanOrEqual(landing.least)
    expect(landed?.x).toBeLessThanOrEqual(landing.most)
  })

  test('walking into the landed star holds it (the second machine); the spike hurts, drops it and takes a heart', () => {
    let state = run(openChest(walkTo(start(), places.chest - 50)), ticksFromSeconds(1.2)).state
    state = walkTo(state, starOf(state)?.x ?? 0)
    expect(state.game.holding).toEqual(['holding'])
    // On to the spike: Hurt is pushed on top of Walking, a heart is lost, the star drops somewhere new.
    for (let tick = 0; tick < 400 && state.game.moving.at(-1) !== 'hurt'; tick += 1) state = run(state, 1, { move: 1 }).state
    expect(state.game.moving).toEqual(['walking', 'hurt'])
    expect(state.game.hearts).toBe(2)
    expect(state.game.holding).toEqual(['empty'])
    state = run(state, ticksFromSeconds(0.8) + 1).state
    expect(state.game.moving).toEqual(['standing'])
    const dropped = starOf(state)
    expect(dropped?.x).toBeGreaterThanOrEqual(landing.least)
    expect(dropped?.x).toBeLessThanOrEqual(landing.most)
  })

  test('with the chest and the sign both in reach, the sign is lit first; Next rolls Read, Turn it, then the chest', () => {
    const state = walkTo(start(), (places.chest + places.sign) / 2 + 4)
    const lits = [run(state, 1)]
    for (let press = 0; press < 3; press += 1) lits.push(run(tap(lits.at(-1)?.state ?? state, 'next'), 1))
    expect(lits[0]?.hints.map((one) => `${one.thing} ${one.label} ${one.lit}`)).toEqual([
      'sign read true',
      'sign turn false',
      'chest open false',
    ])
    expect(lits.map((seen) => seen.hints.findIndex((one) => one.lit))).toEqual([0, 1, 2, 0])
  })

  test('Read lights the sign for good and Turn it turns it, each kept on the sign; reading gives the way out', () => {
    let state = walkTo(start(), (places.chest + places.sign) / 2 + 4)
    expect(signOf(state)).toEqual({ read: false, turned: false })
    let seen = run(state, 1, { down: ['use'] })
    expect(signOf(seen.state)).toEqual({ read: true, turned: false })
    expect(seen.popups).toEqual(['signText'])
    state = tap(run(seen.state, 1).state, 'next')
    seen = run(state, 1, { down: ['use'] })
    expect(signOf(seen.state)).toEqual({ read: true, turned: true })
    expect(seen.popups).toEqual([])
    seen = run(run(seen.state, 1).state, 1, { down: ['use'] })
    expect(signOf(seen.state)).toEqual({ read: true, turned: false })
    const back = restoreState<Helpers>(JSON.parse(JSON.stringify(serialize(seen.state))))
    expect(back.ok && signOf(back.state)).toEqual({ read: true, turned: false })
  })

  test('three hurts lose; the time running out wins holding the star and loses without it', () => {
    let state = start()
    for (let tick = 0; tick < 3000 && state.outcome === null; tick += 1) state = run(state, 1, { move: 1 }).state
    expect(state.outcome).toBe('lose')
    expect(state.game.hearts).toBe(0)
    expect(run(start(), roundTicks + 1).state.outcome).toBe('lose')
    let holding = run(openChest(walkTo(start(), places.chest - 50)), ticksFromSeconds(1.2)).state
    holding = walkTo(holding, starOf(holding)?.x ?? 0)
    expect(holding.game.holding).toEqual(['holding'])
    holding = run(holding, roundTicks).state
    expect(holding.outcome).toBe('win')
    expect(holding.game.timeLeft).toBe(0)
  })

  test('a save while Opening is on top, loaded, carries on Opening and ends on the same hash as a play never saved', () => {
    const halfway = run(walkTo(start(), places.chest - 50), openTicks / 2, { down: ['use'] }).state
    expect(halfway.game.moving).toEqual(['standing', 'opening'])
    const saved = JSON.parse(JSON.stringify(serialize(halfway)))
    const finish = (state: State<Helpers>) => hashState(run(state, openTicks, { down: ['use'] }).state)
    const never = finish(halfway)
    const loaded = restoreState<Helpers>(saved)
    if (!loaded.ok) throw new Error(`The save did not load: ${loaded.missing}`)
    expect(loaded.state.game.moving).toEqual(['standing', 'opening'])
    expect(finish(loaded.state)).toBe(never)
  })

  test('a recorded round replays to the same end', () => {
    const recording = recordPlay(game, { players: 1, seed: 3 })
    const script: [number, Press][] = [[80, { move: 1 }], [70, { down: ['use'] }], [40, {}], [1, { down: ['dash'], move: 1 }], [200, { move: 1 }]]
    for (const [count, press] of script) for (let tick = 0; tick < count; tick += 1) recording.push(inputs(press))
    const play = recording.finish()
    expect(replayPlay(game, play).same).toBe(true)
  })

  test('its controls: move, dash, and use and next with no standing touch button (the bar is theirs)', () => {
    type Action = { id: string; kind: string; keys: string[]; pad: string[]; touch?: boolean }
    const actions = file<{ actions: Action[] }>('config/controls.json').actions
    expect(actions.map((action) => `${action.id} ${action.kind} ${action.touch ?? true}`)).toEqual([
      'move stick true',
      'dash button true',
      'use button false',
      'next button false',
    ])
    expect(actions.find((action) => action.id === 'use')).toMatchObject({ keys: ['KeyE'], pad: ['button:2'] })
    expect(actions.find((action) => action.id === 'next')).toMatchObject({ keys: ['Tab'], pad: ['button:5'] })
  })

  test('its HUD: three hearts and the dash bar top left, the time as 1:05 in the middle', () => {
    const hud = file<{ items: Record<string, unknown>[] }>('screens/hud.json').items
    expect(hud).toEqual([
      { type: 'count', icon: 'heart', of: 3, shows: 'game.hearts', label: 'hearts', where: 'top-left' },
      { type: 'bar', shows: 'game.dashBar', label: 'dash', where: 'top-left' },
      { type: 'text', as: 'time', shows: 'game.timeLeft', label: 'time', where: 'top' },
    ])
  })

  test('it speaks English and Spanish, with the same words in each', () => {
    const manifest = file<{ languages: string[] }>('automata.json')
    expect(manifest.languages).toEqual(['en', 'es'])
    expect(readdirSync(join(example, 'messages')).toSorted()).toEqual(['en.json', 'es.json'])
    const words = (code: string) => Object.keys(JSON.parse(readFileSync(join(example, 'messages', `${code}.json`), 'utf8'))).toSorted()
    expect(words('es')).toEqual(words('en'))
  })
})
