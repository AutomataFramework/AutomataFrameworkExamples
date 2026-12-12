/** All simulation units are metres and 60 Hz ticks. The camera never enters this state. */
export type Action = 'arrive' | 'wait' | 'guard' | 'jab' | 'slip' | 'wave' | 'recoil' |
  'balance' | 'fall' | 'recover' | 'leave' | 'gone'

export interface Actor {
  id: number
  side: number
  outfit: number
  build: number
  hair: number
  pace: number
  x: number
  z: number
  yaw: number
  vx: number
  vz: number
  active: boolean
  focus: number
  until: number
  joined: number
  turns: number
  balance: number
  lane: number
  entry: number
  hand: 'l' | 'r'
  action: Action
  began: number
  length: number
}
export interface Impact {
  id: number
  tick: number
  x: number
  z: number
  yaw: number
  heavy: boolean
}
export interface Change {
  id: string
  part: 'support' | 'panel' | 'display'
  seed: number
  tick: number
}
export interface Run {
  count: number
  actors: Actor[]
  tick: number
  behaviorSeed: number
  styleSeed: number
  castSeed: number
  impacts: number
  bursts: Impact[]
  changes: Change[]
  settled: boolean
}

const bound = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const distance = (one: Actor, two: Actor) => Math.hypot(one.x - two.x, one.z - two.z)

const forwardGap = (actor: Actor, other: Actor) =>
  (other.x - actor.x) * Math.sin(actor.yaw) + (other.z - actor.z) * Math.cos(actor.yaw)
const behind = (actor: Actor, ally: Actor) =>
  actor.z > ally.z || (actor.z === ally.z && actor.id > ally.id)

// Stagger the three reserves around the hydrant and storefront. The first
// two rows on each side pass through these marks to enter the exchange.
const lanes = [-.16, 1.36, -.71, 1.52, .31]
const leftStand = [2.62, 2.62, 2.33, 3.2, 4.46]
const rightStand = [2.62, 2.62, 2.77, 3.77, 4.46]
const maxTravel = 5 / 60

export function mix(value: number) {
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d)
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b)
  return (value ^ (value >>> 16)) >>> 0
}

function random(run: Run) {
  run.behaviorSeed = (run.behaviorSeed + 0x9e3779b9) >>> 0
  return mix(run.behaviorSeed) / 4294967296
}

export function createRun(seed: number, count = 2 + mix(seed) % 9): Run {
  if (!Number.isInteger(count) || count < 2 || count > 10) throw RangeError('Expected 2 to 10 participants')
  return {
    actors: [], count, tick: 0, castSeed: mix(seed + 1), behaviorSeed: mix(seed + 2),
    styleSeed: mix(seed + 3), impacts: 0, bursts: [], changes: [], settled: false,
  }
}

function cast(run: Run) {
  let seed = run.castSeed
  const draw = () => mix(seed++) / 4294967296
  const outfits = Array.from({ length: 12 }, (_, index) => index)
  for (let id = 0; id < run.count; id++) {
    const side = id % 2 ? 1 : -1
    const row = Math.floor(id / 2)
    const entry = row * 41 + Math.max(1, Math.floor(draw() * 15))
    const lane = lanes[row]! + (draw() - .5) * .42
    run.actors.push({
      id, side, outfit: outfits.splice(Math.floor(draw() * outfits.length), 1)[0]!,
      build: Math.floor(draw() * 2), hair: Math.floor(draw() * 4), pace: .86 + draw() * .34,
      x: -5.4 + side * 7.1, z: lane, yaw: -side * Math.PI / 2, vx: 0, vz: 0,
      active: false, focus: -1, until: 0, joined: 0, turns: 0,
      balance: 1, lane, entry, hand: draw() < .5 ? 'l' : 'r',
      action: 'arrive', began: entry, length: 1,
    })
  }
}

export function advance(run: Run, frame: { mode: string; shot: string; events: { id: string }[] }) {
  if (run.actors.length) step(run)
  else if (frame.mode === 'complete' && frame.shot === 'wide' &&
    frame.events.some((event) => event.id === 'street-ready')) cast(run)
}

function act(run: Run, actor: Actor, action: Action, length: number) {
  actor.action = action
  actor.began = run.tick
  actor.length = Math.max(1, Math.round(length))
}

function chooseFocus(run: Run, actor: Actor) {
  // Follow the opponent on our side of the exchange when both teams have
  // two participants. A greedy nearest-neighbour choice can form a chase
  // loop where each person follows a different target without meeting.
  const ally = run.actors.find((peer) => peer.active && peer.side === actor.side && peer !== actor)
  const rivals = run.actors.filter((peer) => peer.active && peer.side !== actor.side)
  if (ally && rivals.length === 2) {
    const rear = behind(actor, ally)
    rivals.sort((one, two) => one.z - two.z || one.id - two.id)
    actor.focus = rivals[rear ? 1 : 0]!.id
    return
  }
  let best = Infinity
  let focus = -1
  for (const other of rivals) {
    const grounded = other.action === 'fall' || other.action === 'recover'
    const score = distance(actor, other) + (grounded ? 5 : 0)
    if (score < best) {
      best = score
      focus = other.id
    }
  }
  actor.focus = focus
}

function strike(run: Run, actor: Actor) {
  const other = run.actors[actor.focus]
  if (!other?.active || ['fall', 'recover', 'slip'].includes(other.action) || distance(actor, other) > .78) return
  const sideways = (other.x - actor.x) * Math.cos(actor.yaw) - (other.z - actor.z) * Math.sin(actor.yaw)
  if (forwardGap(actor, other) < .45 || Math.abs(sideways) > .26) return
  const result = random(run)
  other.balance -= .32 + .49 * result
  const heavy = other.balance < .1
  act(run, other, heavy ? 'fall' : result > .58 ? 'balance' : 'recoil', heavy ? 44 : result > .58 ? 30 : 18)
  other.focus = actor.id
  other.vx = Math.sin(actor.yaw) * (heavy ? 4.3 : 2.8)
  other.vz = Math.cos(actor.yaw) * (heavy ? 4.3 : 2.8)
  run.bursts.push({
    id: ++run.impacts, tick: run.tick, x: (actor.x + 2 * other.x) / 3,
    z: (actor.z + 2 * other.z) / 3, yaw: actor.yaw, heavy,
  })
  for (const onlooker of run.actors) {
    if (onlooker.action === 'wait' && distance(onlooker, other) < 2.8 && random(run) < .42) {
      act(run, onlooker, 'wave', 47)
    }
  }
}

function decide(run: Run, actor: Actor) {
  const elapsed = run.tick - actor.began
  if (actor.action === 'jab' && elapsed === Math.floor(actor.length / 2)) strike(run, actor)
  if (elapsed < actor.length) return
  if (actor.action === 'fall') return act(run, actor, 'recover', 51)
  if (actor.action === 'recover') actor.balance = .95
  const prior = actor.action
  const finished = run.actors.every((other) =>
    other.side === actor.side || other.action === 'gone' || other.action === 'leave')
  const substitute = run.tick - actor.joined > 360 && actor.turns > 0 &&
    run.actors.some((other) => other.side === actor.side && other.action === 'wait')
  if (finished || substitute || (run.tick > actor.until && (actor.turns > 0 || run.tick > actor.until + 120))) {
    actor.active = false
    actor.focus = -1
    return act(run, actor, 'leave', 1)
  }
  chooseFocus(run, actor)
  const other = run.actors[actor.focus]
  actor.hand = random(run) < .5 ? 'l' : 'r'
  if (other && !['fall', 'recover'].includes(other.action) && distance(actor, other) < .75 &&
    forwardGap(actor, other) > .42) {
    if (prior !== 'slip' && ((other.action === 'jab' && random(run) < .65) || random(run) < .18)) {
      return act(run, actor, 'slip', 23 / actor.pace)
    }
    if (prior !== 'jab' || random(run) < .24) {
      actor.turns++
      return act(run, actor, 'jab', (20 + 9 * random(run)) / actor.pace)
    }
  }
  act(run, actor, 'guard', 10 + 19 * random(run))
}

function avoid(actor: Actor, x: number, z: number, radius: number) {
  const dx = actor.x - x, dz = actor.z - z
  const length = Math.hypot(dx, dz)
  if (length >= radius) return
  actor.x = x + (length ? dx / length : 1) * radius
  actor.z = z + (length ? dz / length : 0) * radius
}

/** The post constrains travel until a stumble brings the canopy down. */
function constrain(run: Run, actor: Actor) {
  const stumbling = ['balance', 'recoil', 'fall', 'slip'].includes(actor.action)
  const nearPost = Math.hypot(actor.x + 7.8, actor.z - 2.46) < .59
  const nearPanel = actor.x < -5.5 && actor.x > -8 && actor.z > 3.36
  function change(part: Change['part']) {
    if (run.changes.some((event) => event.part === part)) return
    run.changes.push({ id: 'street-' + part, part, tick: run.tick, seed: mix(run.castSeed + run.tick) })
  }
  if (Math.hypot(actor.x + 5.4, actor.z - .24) < .58) change('display')
  if (stumbling && nearPost) change('support')
  if (stumbling && nearPanel) change('panel')
  if (run.changes.some((event) => event.part === 'support')) {
    if (actor.x > -8.22 && actor.x < -3.78) actor.z = Math.min(actor.z, 2.22)
  } else {
    avoid(actor, -7.8, 2.46, .39)
  }
  avoid(actor, -3.32, -.52, .52)
  avoid(actor, -3.55, 2.33, .71)
  avoid(actor, -2.88, 2.97, .64)
  if (actor.x < -8.24) actor.z = Math.min(actor.z, 2.49)
  actor.z = bound(actor.z, -1.32, 3.55)
  if (actor.active && actor.action !== 'guard') actor.x = bound(actor.x, -8.28, -2.13)
}

function move(run: Run, actor: Actor) {
  const other = run.actors[actor.focus]
  const leaving = actor.action === 'leave'
  const waiting = actor.action === 'wait' || actor.action === 'wave'
  const row = Math.floor(actor.id / 2)
  const reserve = actor.side < 0 ? leftStand : rightStand
  let x = -5.4 + actor.side * (leaving ? 11 : reserve[row]!)
  let z = leaving ? -.7 : actor.lane
  let yaw = -actor.side * Math.PI / 2
  let speed = (waiting ? .72 : leaving ? 2.25 : 2.85) * actor.pace
  if (actor.active && other?.active) {
    const dx = other.x - actor.x, dz = other.z - actor.z
    const length = Math.hypot(dx, dz) || 1
    yaw = Math.atan2(dx, dz)
    const evade = actor.action === 'slip'
    const orbit = (actor.hand === 'l' ? 1 : -1) * (evade ? .88 : actor.action === 'guard' ? .16 : 0)
    const range = ['fall', 'recover'].includes(other.action) ? 1.45 : evade ? .96 : .65
    x = other.x - (dx * range + dz * orbit) / length
    z = other.z - (dz * range - dx * orbit) / length
    if (actor.action === 'guard') {
      // Keep each shoulder clear when circling, closing along the curb.
      const facing = dx < 0 ? -1 : 1
      const across = .68
      x += (other.x - facing * range - x) * across
      z += (other.z + facing * orbit - z) * across
      // Split into staggered exchanges between the curb and shopfront.
      const ally = run.actors.find((peer) => peer !== actor && peer.active && peer.side === actor.side)
      if (ally) {
        const rear = behind(actor, ally)
        const gap = Math.abs(actor.z - ally.z)
        const flank = rear ? -6.98 : -4.32
        const depth = rear ? 1.65 : -.25
        const offset = flank - (actor.x + other.x) / 2
        x += bound(offset * .39, -.49, .49)
        z += (depth - z) * .22 + (rear ? 1 : -1) * Math.max(0, 1.56 - gap) * .48
      }
      // A substitute may start outside the fight. Clamp the target so
      // the guard walks in rather than snapping the root to this bound.
      x = bound(x, -8.24, -2.18)
    }
    if (actor.action === 'jab') {
      // Plant the attacking foot. A successful contact cannot drag the
      // attacker behind the recipient or steer a missed swing mid-stride.
      speed = .25
    } else speed = (evade ? 2.98 : 2.22) * actor.pace
  } else if (leaving || actor.action === 'arrive') {
    yaw = Math.atan2(x - actor.x, z - actor.z)
  } else {
    yaw = Math.atan2(-5.4 - actor.x, .78 - actor.z)
  }
  const turn = yaw - actor.yaw
  if (!['fall', 'recover', 'jab'].includes(actor.action)) {
    actor.yaw += bound(Math.atan2(Math.sin(turn), Math.cos(turn)), -.14, .14)
  }
  if (['fall', 'recover', 'balance', 'recoil'].includes(actor.action)) {
    actor.vx *= .9
    actor.vz *= .9
  } else {
    const length = Math.hypot(x - actor.x, z - actor.z)
    const weight = Math.min(5, speed / (length || 1))
    actor.vx += bound((x - actor.x) * weight - actor.vx, -.29, .29)
    actor.vz += bound((z - actor.z) * weight - actor.vz, -.29, .29)
    if (actor.action === 'arrive' && length < .46) act(run, actor, 'wait', 1)
  }
  const oldX = actor.x, oldZ = actor.z
  actor.x += actor.vx / 60
  actor.z += actor.vz / 60
  for (const peer of run.actors) {
    if (peer === actor || peer.action === 'gone' || peer.entry > run.tick) continue
    if (distance(actor, peer) < .52) avoid(actor, peer.x, peer.z, .52)
  }
  constrain(run, actor)
  // Project overlapping constraints over successive steps. A canopy falling
  // or a new reservation must never warp an actor straight to the boundary.
  const travel = Math.hypot(actor.x - oldX, actor.z - oldZ)
  if (travel > maxTravel) {
    actor.x = oldX + (actor.x - oldX) * maxTravel / travel
    actor.z = oldZ + (actor.z - oldZ) * maxTravel / travel
  }
  actor.vx = (actor.x - oldX) * 60
  actor.vz = (actor.z - oldZ) * 60
  if (leaving && (Math.abs(actor.x + 5.4) > 8.5 || run.tick - actor.began > 450)) {
    act(run, actor, 'gone', 1)
  }
}

export function step(run: Run) {
  if (run.settled || !run.actors.length) return
  run.tick++
  run.bursts = run.bursts.filter((burst) => run.tick - burst.tick <= 37)
  // Reserve slots before resolving exits. Substitutes cannot overlap retirees even for one tick.
  for (const actor of run.actors) {
    if (actor.action !== 'wait' || run.tick < actor.entry + 45) continue
    if (run.actors.filter((other) => other.side === actor.side && other.active).length >= 2) continue
    actor.active = true
    actor.joined = run.tick
    actor.until = run.tick + 540 + Math.round(random(run) * 300)
    act(run, actor, 'guard', 1)
  }
  for (const actor of run.actors) {
    if (actor.action === 'gone' || actor.entry > run.tick) continue
    if (actor.active) {
      actor.balance = Math.min(1, actor.balance + .0018)
      decide(run, actor)
    } else if (actor.action === 'wave' && run.tick - actor.began >= actor.length) {
      act(run, actor, 'wait', 1)
    }
    if (run.tick >= 5400 && actor.action !== 'leave') {
      actor.active = false
      act(run, actor, 'leave', 1)
    }
    move(run, actor)
  }
  run.settled = run.actors.every((actor) => actor.action === 'gone')
}
