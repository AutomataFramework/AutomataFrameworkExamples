import assert from 'node:assert/strict'
import test from 'node:test'
import { createRun, advance, step, type Run } from './street.ts'

const ready = { mode: 'complete', shot: 'wide', events: [{ id: 'street-ready' }] }

test('only a settled cue starts the street and repeated frames cannot restart it', () => {
  const run = createRun(2)
  for (const invalid of [
    { ...ready, mode: 'directed' },
    { ...ready, shot: 'reaction' },
    { ...ready, events: [{ id: 'key-transfer' }] },
  ]) {
    advance(run, invalid)
    assert.equal(run.actors.length, 0)
  }
  advance(run, ready)
  assert.ok(run.actors.length >= 2 && run.actors.length <= 10)
  assert.equal(run.tick, 0)
  const resumed = structuredClone(run)
  for (let tick = 0; tick < 640; tick++) {
    step(run)
    advance(resumed, ready)
  }
  assert.deepEqual(resumed, run)
})

function start(seed: number, count?: number) {
  const run = createRun(seed, count)
  advance(run, ready)
  return run
}

test('every cast size respects the engagement cap, interacts and disperses', () => {
  const observed = new Set<string>()
  const damage = new Set<string>()
  for (let count = 2; count <= 10; count++) {
    for (let seed = 0; seed < 10; seed++) {
      const run = start(seed, count)
      assert.equal(run.actors.length, count)
      assert.equal(new Set(run.actors.map((actor) => actor.outfit)).size, count)
      const participated = new Set<number>()
      let peak = 0
      for (let tick = 0; tick < 7200 && !run.settled; tick++) {
        const before = run.actors.filter((actor) => actor.active)
        step(run)
        const during = new Set(before)
        for (const actor of run.actors) {
          if (actor.active) {
            during.add(actor)
            participated.add(actor.id)
          }
          observed.add(actor.action)
          assert.ok(Number.isFinite(actor.x + actor.z + actor.yaw))
          if (actor.action === 'jab') assert.ok(actor.active)
        }
        assert.ok(during.size <= 4)
        peak = Math.max(peak, during.size)
      }
      assert.equal(peak, Math.min(4, count))
      assert.equal(participated.size, count, 'did everyone join at least once?')
      assert.ok(run.impacts > 0, 'no exchange for ' + count + ' at seed ' + seed)
      assert.ok(run.settled && run.actors.every((actor) => actor.action === 'gone'))
      const final = structuredClone(run)
      advance(run, ready)
      assert.deepEqual(run, final)
      for (const event of run.changes) damage.add(event.part)
    }
  }
  for (const action of ['jab', 'slip', 'recoil', 'balance', 'fall', 'recover', 'wave']) {
    assert.ok(observed.has(action), action)
  }
  assert.ok(damage.has('support'))
})

test('logical state survives interruption and a render stall without reseeding or repeating changes', () => {
  function sample(batches: number[], seed: number) {
    let run: Run = start(seed, 10)
    for (const batch of batches) {
      for (let tick = 0; tick < batch; tick++) step(run)
      run = structuredClone(run)
    }
    assert.equal(new Set(run.changes.map((event) => event.id)).size, run.changes.length)
    return run
  }
  const continuous = sample([1200], 42)
  assert.deepEqual(sample([1, 237, 1, 48, 375, 538], 42), continuous)
  assert.notDeepEqual(sample([1200], 43).actors, continuous.actors)
})

test('casting and visual entropy never steer decisions after casting', () => {
  const run = start(59, 6)
  const other = structuredClone(run)
  other.styleSeed++
  for (let tick = 0; tick < 1800; tick++) {
    step(run)
    step(other)
  }
  assert.deepEqual(run.actors, other.actors)
  assert.deepEqual(run.changes, other.changes)
})

test('when the other side has dispersed no lone participant waits for a vacancy', () => {
  const run = start(1, 5)
  let alone = 0
  for (; !run.settled; step(run)) {
    const remaining = run.actors.filter((actor) => actor.action !== 'gone' && actor.action !== 'leave')
    if (!remaining.length || remaining.some((actor) => actor.side !== remaining[0]!.side)) alone = 0
    else alone++
    assert.ok(alone < 150, 'stalled for more than two seconds')
  }
})

test('the produce display tips once on contact and stays down through dispersal', () => {
  const run = start(7, 4)
  while (!run.settled) step(run)
  assert.equal(run.changes.filter((change) => change.part === 'display').length, 1)
})

test('newly cast participants wait for their first movement tick before appearing', () => {
  for (let seed = 0; seed < 16; seed++) {
    const run = start(seed, 10)
    assert.ok(run.actors.every((actor) => actor.entry > run.tick))
  }
})

test('two exchanges leave lateral space for evasions', () => {
  let samples = 0, compressed = 0
  for (let seed = 0; seed < 12; seed++) {
    const run = start(seed, 4)
    while (!run.settled) {
      step(run)
      const depths = run.actors.filter((actor) => actor.active).map((actor) => actor.z)
      if (depths.length < 4) continue
      samples++
      if (Math.max(...depths) - Math.min(...depths) < 1) compressed++
    }
  }
  assert.ok(samples > 1000 && compressed / samples < .1, compressed + ' crowded ticks of ' + samples)
})

test('substitutions and scenery contacts cannot teleport a participant', () => {
  for (let seed = 0; seed < 16; seed++) {
    const run = start(seed, 10)
    const previous = run.actors.map(({ x, z }) => ({ x, z }))
    while (!run.settled) {
      step(run)
      for (const actor of run.actors) {
        const prior = previous[actor.id]!
        const speed = 60 * Math.hypot(actor.x - prior.x, actor.z - prior.z)
        assert.ok(speed <= 5.001, 'root jump at seed ' + seed + ' tick ' + run.tick)
        prior.x = actor.x
        prior.z = actor.z
      }
    }
  }
})

test('four-way exchanges remain legible in a full street', () => {
  // Project shoulder centres in the fixed wide view. Count overlaps closer than
  // a torso width. Only the test sees the camera, never the simulation.
  const project = (actor: { x: number; z: number }) => {
    const x = actor.x + 2.94, z = actor.z + 6.58, y = 1.25 - 3.59
    const depth = (-.28 * x + .912 * z - .298 * y) / 8.19
    return { u: (-.956 * x - .293 * z) / depth, v: (-.087 * x + .285 * z + .955 * y) / depth, depth }
  }
  let samples = 0, overlaps = 0
  for (let seed = 0; seed < 16; seed++) {
    const run = start(seed, 10)
    while (!run.settled) {
      step(run)
      if (run.tick % 6 || run.actors.filter((a) => a.active).length < 4) continue
      const cast = run.actors.filter((a) => a.entry <= run.tick && a.action !== 'gone')
      const points = [...cast, { x: -3.55, z: 2.33 }, { x: -2.88, z: 2.97 }].map(project)
      cast.forEach((actor, index) => {
        if (!actor.active) return
        samples++
        const point = points[index]!
        if (points.some((p) => p.depth < point.depth && Math.abs(p.u - point.u) < .36 &&
          Math.abs(p.v - point.v) < 1.15)) overlaps++
      })
    }
  }
  assert.ok(samples > 1000 && overlaps / samples < .18, overlaps + ' obscured of ' + samples)
})

test('a participant stepping clear of a planted swing takes no impact', () => {
  function contact(offset: number) {
    const run = start(0, 2)
    run.tick = 200
    const [one, two] = run.actors
    Object.assign(one!, {
      active: true, x: -5.6, z: -.6, yaw: Math.PI / 2, action: 'jab',
      focus: 1, began: 191, length: 20, until: 600,
    })
    Object.assign(two!, {
      active: true, x: -5, z: -.6 + offset, yaw: -Math.PI / 2, action: 'guard',
      focus: 0, began: 191, length: 20, until: 600,
    })
    step(run)
    return run.impacts
  }
  assert.equal(contact(0), 1)
  assert.equal(contact(.36), 0)
})
