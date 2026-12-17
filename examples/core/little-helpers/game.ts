import {
  type Game,
  type State,
  type Vector2D,
  add2D,
  clamp,
  distance2D,
  ease,
  heldTicks,
  hint,
  isDown,
  lerp2D,
  lose,
  nearestIndex2D,
  nextLit,
  popup,
  position2D,
  randomInteger,
  set,
  stateMachine,
  stick,
  ticksFromSeconds,
  timerAfter,
  timerDone,
  timerLeft,
  timerShare,
  trait,
  tween,
  wasPressed,
  win,
} from '@automataframework/core'

// The game's rules, in plain Node: no drawing and no screen (that is `picture.ts`), so a round plays the same, and a
// replay ends the same, everywhere. Each of core's helpers is used where a game would write it by hand.

/** The square's things it does, and the rest the HUD and the saves need. Kept in the store, so saves hold it all. */
export type Helpers = {
  /** The square's movement, a stack of states (State, Pushdown Automata): Opening and Hurt go on top. */
  moving: string[]
  /** What the square holds, a second stack beside the first (concurrent state machines). */
  holding: string[]
  /** Which hint `use` does now, counted over every action in reach, nearest thing first. */
  lit: number
  /** The things in reach last tick, by name: when it changes, the nearest thing's first action is lit again. */
  reach: string
  /** Ticks `use` has been held into opening the chest. */
  opened: number
  /** Which way the square faces: 1 right, -1 left. A dash goes that way. */
  facing: number
  /** Timers: each is the tick it ends on (Update Method). */
  dashEnds: number
  dashReady: number
  hurtEnds: number
  roundEnds: number
  /** What the HUD shows: the hearts, the dash bar (0 just used, 1 ready) and the ticks left (shown as 1:05). */
  hearts: number
  dashBar: number
  timeLeft: number
}

/** The part every screen shows whole (`size` in `automata.json`), and the top of the ground. */
export const picture = { width: 640, height: 360 }
export const ground = 280
export const squareSize = 32
/** Where the things stand, by their middles: the square starts left, the chest, the sign right by it, the spike. */
export const places = { start: 43, chest: 243, sign: 320, spike: 582 }
const spikeHalf = 15
/** Where the star may land: on the ground between the sign and the spike, both ends included. */
export const landing = { least: 380, most: 540 }

export const openTicks = ticksFromSeconds(1)
export const dashCooldown = ticksFromSeconds(2)
export const roundTicks = ticksFromSeconds(65)
const dashTicks = ticksFromSeconds(0.4)
const hurtTicks = ticksFromSeconds(0.8)
const knockTicks = ticksFromSeconds(0.3)
const riseTicks = ticksFromSeconds(0.5)
const flyTicks = ticksFromSeconds(0.6)
const [pace, dashPace, knockPace] = [3, 10, 2]
/** How near the square's middle must be to a thing to use it, and to the star to pick it up. */
export const reachDistance = 72
const pickUpDistance = 26
/** How far the star rises out of the chest, and where a thing's marker goes (above the things, all one height). */
const [riseHeight, markerHeight] = [78, 174]

// The things in the world are entities: the square, the chest, the sign, the spike and the star.
export const walker = trait('walker')
export const chest = trait('chest', { open: false as boolean })
/** The sign, with two actions: Read lights its board for good, Turn it turns it to face the other way. Both are kept
 * on the entity, so a save and a replay hold them. */
export const sign = trait('sign', { read: false as boolean, turned: false as boolean })
export const spike = trait('spike')
/** The star's flight: from where, how high it rises first, to where, and the ticks the rise and the flight end on. */
type Flight = { fromX: number; fromY: number; rise: number; toX: number; toY: number; risesUntil: number; landsAt: number }
export const star = trait('star', { fromX: 0, fromY: 0, rise: 0, toX: 0, toY: 0, risesUntil: 0, landsAt: 0 } as Flight)

type Play = State<Helpers>
/** What a state of either machine works on: the game, and that machine's own stack (a copy, written back after). */
type Subject = { state: Play; stack: string[] }

/** The square's place (its top left corner), read only. */
const squareAt = (state: Play): Vector2D => state.world.queryFirst(walker, position2D)?.get(position2D) ?? { x: 0, y: 0 }
const middleOf = (at: Vector2D): Vector2D => ({ x: at.x + squareSize / 2, y: at.y + squareSize / 2 })
/** Keeps the square on screen as it moves. */
function moveSquare(state: Play, movement: Vector2D): void {
  state.world.query(position2D, walker).updateEach(([at]) => {
    add2D(at, movement, at)
    at.x = clamp(at.x, 0, picture.width - squareSize)
  })
}
/** The stick's push left or right: -1, 0 or 1, a small push on a pad's stick being none. */
const push = (): number => {
  const [x] = stick('move')
  return Math.abs(x) < 0.25 ? 0 : Math.sign(x)
}

/** Runs `change` on a copy of one machine's stack, and writes it back to the store. */
function withStack(state: Play, key: 'moving' | 'holding', change: (subject: Subject) => void): void {
  const subject = { state, stack: [...state.game[key]] }
  change(subject)
  state.store.setKey(key, subject.stack)
}

/**
 * How the square moves (State, Pushdown Automata, hierarchical). Standing and Walking share the parent `onFoot`, which
 * takes Dash for both. Dashing, Opening and Hurt are pushed on top: what was under them waits, and carries on when
 * they pop.
 */
export const moving = stateMachine<Subject>({
  onFoot: {
    handle: (event, { state, stack }) => {
      if (event !== 'dash' || !timerDone(state, state.game.dashReady)) return false
      moving.push(stack, 'dashing', { state, stack })
      return true
    },
  },
  standing: {
    parent: 'onFoot',
    update: (subject) => void (push() !== 0 && moving.replace(subject.stack, 'walking', subject)),
  },
  walking: {
    parent: 'onFoot',
    update: (subject) => {
      const way = push()
      if (way === 0) return moving.replace(subject.stack, 'standing', subject)
      subject.state.store.setKey('facing', way)
      moveSquare(subject.state, { x: way * pace, y: 0 })
    },
  },
  dashing: {
    enter: ({ state }) => {
      state.store.setKey('dashEnds', timerAfter(state, dashTicks))
      state.store.setKey('dashReady', timerAfter(state, dashCooldown))
    },
    update: (subject) => {
      const { state } = subject
      if (timerDone(state, state.game.dashEnds)) return void moving.pop(subject.stack, subject)
      moveSquare(state, { x: state.game.facing * dashPace, y: 0 })
    },
  },
  opening: {
    enter: ({ state }) => state.store.setKey('opened', 0),
    // Held, the ring fills; let go, it drains back, and Opening pops with the chest still shut.
    update: (subject) => {
      const { state } = subject
      const opened = clamp(state.game.opened + (isDown('use') ? 1 : -2), 0, openTicks)
      state.store.setKey('opened', opened)
      if (opened === openTicks) {
        openTheChest(state)
        moving.pop(subject.stack, subject)
      } else if (opened === 0) moving.pop(subject.stack, subject)
    },
  },
  hurt: {
    enter: ({ state }) => {
      state.store.setKey('hearts', state.game.hearts - 1)
      state.store.setKey('hurtEnds', timerAfter(state, hurtTicks))
      withStack(state, 'holding', (hands) => holding.handle(hands.stack, 'hurt', hands))
      if (state.game.hearts === 0) lose(state)
    },
    // Knocked back from the spike first, then still until it ends.
    update: (subject) => {
      const { state } = subject
      if (timerLeft(state, state.game.hurtEnds) > hurtTicks - knockTicks) moveSquare(state, { x: -knockPace, y: 0 })
      if (timerDone(state, state.game.hurtEnds)) moving.pop(subject.stack, subject)
    },
  },
})

/** What the square holds: nothing, or the star, which rides on its head. A second machine with its own stack. */
export const holding = stateMachine<Subject>({
  empty: {
    update: (subject) => {
      const found = landedStar(subject.state)
      if (found && distance2D(found, middleOf(squareAt(subject.state))) < pickUpDistance) holding.replace(subject.stack, 'holding', subject)
    },
  },
  holding: {
    update: ({ state }) => {
      const head = squareAt(state)
      state.world.query(position2D, star).updateEach(([at]) => Object.assign(at, { x: head.x + squareSize / 2, y: head.y - 16 }))
    },
    // Hurt drops the star: it flies to a new place on the ground.
    handle: (event, subject) => {
      if (event !== 'hurt') return false
      const from = middleOf(squareAt(subject.state))
      launchStar(subject.state, { x: from.x, y: from.y - squareSize }, 0)
      holding.replace(subject.stack, 'empty', subject)
      return true
    },
  },
})

/** Sends the star from `from`, rising `rise` first, to a place on the ground the game's dice pick. */
function launchStar(state: Play, from: Vector2D, rise: number): void {
  const risesUntil = timerAfter(state, rise > 0 ? riseTicks : 0)
  const flight = { fromX: from.x, fromY: from.y, rise, toX: randomInteger(state, landing.least, landing.most), toY: ground - 15 }
  const one = state.world.queryFirst(star)
  const all = { ...flight, risesUntil, landsAt: risesUntil + flyTicks }
  if (one) one.set(star, all)
  else state.world.spawn(star(all), position2D(from))
}

function openTheChest(state: Play): void {
  state.world.query(chest).updateEach(([kept]) => void (kept.open = true))
  launchStar(state, { x: places.chest, y: ground - 44 }, riseHeight)
}

/** Where the star is on its flight: up out of the chest with a little overshoot (`outBack`), then over to the ground. */
export function starPlace(state: Play, flight: Flight): Vector2D {
  if (!timerDone(state, flight.risesUntil))
    return { x: flight.fromX, y: tween(flight.fromY, flight.fromY - flight.rise, timerShare(state, flight.risesUntil, riseTicks), 'outBack') }
  const top = { x: flight.fromX, y: flight.fromY - flight.rise }
  return lerp2D(top, { x: flight.toX, y: flight.toY }, ease('inOutQuad', timerShare(state, flight.landsAt, flyTicks)))
}

/** The star's place, once it has landed and lies on the ground. */
function landedStar(state: Play): Vector2D | undefined {
  const one = state.world.queryFirst(star, position2D)
  const flight = one?.get(star)
  return one && flight && timerDone(state, flight.landsAt) ? one.get(position2D) : undefined
}

/** Every tick: the star flies along its flight, unless it is held. */
function flyStar(state: Play): void {
  if (state.game.holding.at(-1) === 'holding') return
  state.world.query(star, position2D).updateEach(([flight, at]) => Object.assign(at, starPlace(state, flight)))
}

type Usable = { name: string; at: Vector2D; actions: string[]; box: Vector2D & { width: number; height: number } }

/** The things in reach of the square, nearest first, with what each offers now (an open chest offers nothing). */
function inReach(state: Play): Usable[] {
  const from = middleOf(squareAt(state))
  const things: Usable[] = []
  state.world.query(chest, position2D).readEach(([kept, at]) => {
    if (!kept.open) things.push({
      name: 'chest', at: { ...at }, actions: ['open'],
      box: { x: at.x - 26.5, y: at.y - 54, width: 53, height: 54 },
    })
  })
  state.world.query(position2D, sign).readEach(([at, board]) => {
    things.push({
      name: 'sign', at: { ...at }, actions: ['read', 'turn'],
      box: { x: at.x - (board.turned ? 25 : 21), y: at.y - 50, width: 46, height: 50 },
    })
  })
  const near = things.filter((thing) => Math.abs(thing.at.x - from.x) < reachDistance)
  const ordered: Usable[] = []
  while (near.length > 0) ordered.push(...near.splice(nearestIndex2D(from, near.map((thing) => ({ x: thing.at.x, y: from.y }))), 1))
  return ordered
}

/** Every tick: a hint for each action in reach; Next lights the next (Tap Next, hold Next); Use does the lit one. */
function useThings(state: Play, pictureY: (y: number) => number): void {
  const reach = inReach(state)
  const names = reach.map((thing) => thing.name).join()
  const lit = nextLit(
    names === state.game.reach ? state.game.lit : 0,
    reach.map((thing) => thing.actions.length),
    wasPressed('next'),
    heldTicks('next'),
  )
  const all = reach.flatMap((thing) => thing.actions.map((action) => ({ thing, action })))
  const opening = state.game.moving.at(-1) === 'opening'
  for (const [index, { thing, action }] of all.entries())
    hint({
      label: action,
      thing: thing.name,
      box: { ...thing.box, y: pictureY(thing.box.y) },
      at: { x: thing.at.x, y: pictureY(markerHeight) },
      lit: index === lit,
      ...(action === 'open' ? { hold: opening ? state.game.opened / openTicks : 0 } : {}),
    })
  state.store.setKey('lit', lit)
  state.store.setKey('reach', names)
  const chosen = all[lit]
  if (!chosen || !wasPressed('use')) return
  if (chosen.action === 'read') {
    state.world.query(sign).updateEach(([board]) => void (board.read = true))
    popup('signText')
  } else if (chosen.action === 'turn') state.world.query(sign).updateEach(([board]) => void (board.turned = !board.turned))
  else if (moving.isIn(state.game.moving, 'onFoot')) withStack(state, 'moving', (subject) => moving.push(subject.stack, 'opening', subject))
}

/** Every tick: the movement machine runs, after a press of Dash is offered to it (its parent takes it). */
function moveTheSquare(state: Play): void {
  withStack(state, 'moving', (subject) => {
    if (wasPressed('dash')) moving.handle(subject.stack, 'dash', subject)
    moving.update(subject.stack, subject)
  })
}

/** Every tick: touching the spike pushes Hurt on top of whatever the square was doing. */
function touchSpike(state: Play): void {
  const { x } = squareAt(state)
  const touching = x + squareSize > places.spike - spikeHalf + 4 && x < places.spike + spikeHalf - 4
  if (touching && state.game.moving.at(-1) !== 'hurt') withStack(state, 'moving', (subject) => moving.push(subject.stack, 'hurt', subject))
}

/** Every tick: the hands machine runs, and the star flies. */
function holdTheStar(state: Play): void {
  withStack(state, 'holding', (subject) => holding.update(subject.stack, subject))
  flyStar(state)
}

/** Every tick: the dash bar and the time left, for the HUD; when the time is up, holding the star wins. */
function countDown(state: Play): void {
  state.store.setKey('dashBar', timerShare(state, state.game.dashReady, dashCooldown))
  state.store.setKey('timeLeft', timerLeft(state, state.game.roundEnds))
  if (timerDone(state, state.game.roundEnds)) (state.game.holding.at(-1) === 'holding' ? win : lose)(state)
}

/** At the start of a new game: the things, and the round's clock. */
function spawn(state: Play): void {
  state.world.spawn(walker, position2D({ x: places.start - squareSize / 2, y: ground - squareSize }))
  state.world.spawn(chest, position2D({ x: places.chest, y: ground }))
  state.world.spawn(sign, position2D({ x: places.sign, y: ground }))
  state.world.spawn(spike, position2D({ x: places.spike, y: ground }))
  state.store.setKey('roundEnds', timerAfter(state, roundTicks))
  state.store.setKey('timeLeft', roundTicks)
}

/** The game without its picture (`main.ts` adds `picture.ts`), so its rules run in Node. */
export function makeRound(pictureY: (y: number) => number) {
  const nearby = (state: Play) => useThings(state, pictureY)
  return {
    init: () => ({
      moving: ['standing'],
      holding: ['empty'],
      lit: 0,
      reach: '',
      opened: 0,
      facing: 1,
      dashEnds: 0,
      dashReady: 0,
      hurtEnds: 0,
      roundEnds: roundTicks,
      hearts: 3,
      dashBar: 1,
      timeLeft: roundTicks,
    }),
    update: (state) => state,
    systems: {
      start: [set('spawn', [spawn])],
      update: [set('play', [moveTheSquare, nearby, touchSpike, holdTheStar, countDown])],
    },
  } satisfies Game<Helpers>
}
