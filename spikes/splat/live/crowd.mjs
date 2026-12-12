import { ActorPhysics, advanceFeet, performAction, shadow, skinCloud, solvePose, stepGroup } from '@portable-scene/player'
import { mix } from './street.ts'

/** @import { BakedActor, Cloud, FootState, MotionIntent, Pose, Rig } from '@portable-scene/player' */
/** @import { Actor, Run } from './street.ts' */
/** @import { Draw3d } from '@automataframework/splat/browser' */

// The wide shot uses fewer, wider samples. Keep face channels and every surviving binding.
/** @param {Cloud} cloud */
export function streetDetail(cloud) {
  const indices = []
  for (let index = 0; index < cloud.radii.length; index++) {
    const stride = cloud.regions[index] >= 8 ? 4 : 12
    if (mix(index) % stride === 0) indices.push(index)
  }
  const count = indices.length
  const positions = new Float32Array(3 * count)
  const normals = new Float32Array(3 * count)
  const radii = new Float32Array(count)
  const colors = new Uint8Array(4 * count)
  const joints = new Uint16Array(4 * count)
  const weights = new Float32Array(4 * count)
  const regions = new Uint8Array(count)
  indices.forEach((index, slot) => {
    const point = 3 * index, bind = 4 * index
    positions.set(cloud.positions.subarray(point, point + 3), slot * 3)
    normals.set(cloud.normals.subarray(point, point + 3), slot * 3)
    colors.set(cloud.colors.subarray(bind, bind + 4), slot * 4)
    joints.set(cloud.joints.subarray(bind, bind + 4), slot * 4)
    weights.set(cloud.weights.subarray(bind, bind + 4), slot * 4)
    regions[slot] = cloud.regions[index]
    radii[slot] = cloud.radii[index] * (regions[slot] >= 8 ? 1.4 : 2.8)
  })
  return { positions, normals, radii, colors, joints, weights, regions }
}

/** @param {BakedActor} source @param {Actor} actor @param {number[]} palette */
function dress(source, actor, palette) {
  const { cloud, rig } = source
  const positions = cloud.positions.slice()
  const colors = cloud.colors.slice()
  const shirts = actor.side < 0 ? [12, 18, 15, 56, 23, 61] : [41, 47, 31, 52, 32, 46]
  const hair = [49, 24, 1, 20][actor.hair]
  const shirt = shirts[actor.outfit % shirts.length]
  const accent = actor.side < 0 ? 28 : 43
  for (let index = 0; index < cloud.radii.length; index++) {
    const region = cloud.regions[index]
    if (region < 4 || region > 7) continue
    const height = positions[3 * index + 1] / rig.height
    if (region === 4) {
      positions[3 * index] *= .96 + actor.hair * .046
      positions[3 * index + 1] += Math.max(0, height - .91) * actor.hair * .15
    }
    const stripe = actor.side < 0 ? Math.abs(height - .704) < .025 : Math.abs(positions[3 * index]) < .043
    if (region === 5 && actor.side < 0) positions[3 * index] *= 1.1
    const color = palette[region === 4 ? hair : region === 5 ? stripe ? accent : shirt :
      region === 6 ? actor.outfit < 6 ? 44 : 35 : accent]
    colors[4 * index] = color >> 16
    colors[4 * index + 1] = color >> 8
    colors[4 * index + 2] = color
  }
  return { rig, cloud: { ...cloud, colors, positions } }
}

/** @param {Rig} rig @param {Run} run @param {Actor} actor @param {FootState} feet */
function poseFor(rig, run, actor, feet) {
  const other = run.actors[actor.focus]
  const tick = run.tick
  const progress = Math.min(1, (tick - actor.began) / actor.length)
  const kind = actor.action
  const course = Math.hypot(actor.vx, actor.vz) > .08 ? Math.atan2(actor.vx, actor.vz) : actor.yaw
  /** @type {MotionIntent} */
  const intent = {
    feet, time: tick / 60, idle: .87, breath: Math.sin(.05 * tick + actor.id),
    shift: .22 * Math.sin(.088 * tick + actor.id), direction: course,
    lookAt: kind === 'leave' ? [actor.x + Math.sin(course), 1.43, actor.z + Math.cos(course)] :
      other ? [other.x, other.action === 'fall' || other.action === 'recover' ? .59 : 1.48, other.z] :
        [-5.4, 1.4, .58],
    face: { blink: Math.max(0, 1 - Math.abs((tick + actor.id * 33) % 198 - 100) / 5),
      brow: actor.active ? -.45 : .34, mouth: actor.action === 'wave' ? .61 : 0 },
  }
  if (kind === 'arrive' || kind === 'wait' || kind === 'leave' || kind === 'gone') return solvePose(rig, intent)
  if (kind === 'wave' || kind === 'fall' || kind === 'recover' || kind === 'balance') {
    return solvePose(rig, performAction(rig, intent, { kind, progress, side: actor.hand }))
  }

  // Keep the guard between beats. Previously every new gesture dropped both
  // hands to the rest pose for a frame, even between two consecutive jabs.
  const ready = Math.min(1, (tick - actor.joined) / 12)
  const stance = performAction(rig, intent, {
    kind: 'guard', progress: .5, strength: ready * (actor.side > 0 ? .84 : 1),
  })
  if (kind === 'guard') return solvePose(rig, stance)
  if (kind !== 'jab') {
    const response = performAction(rig, stance, { kind, progress, side: actor.hand })
    response.crouch = Math.max(stance.crouch ?? 0, response.crouch ?? 0)
    return solvePose(rig, response)
  }

  // Commit along the planted stance. A dodge or recoil must not pull the
  // attacking hand around a corner as the opponent moves past the shoulder.
  const sin = Math.sin(actor.yaw), cos = Math.cos(actor.yaw)
  const reach = rig.height * .32, offset = actor.hand === 'l' ? .053 : -.053
  const action = performAction(rig, stance, {
    kind, progress, side: actor.hand,
    target: [actor.x + reach * sin + offset * cos, 1.22, actor.z + reach * cos - offset * sin],
  })
  const extension = Math.sin(Math.PI * progress) ** 4
  action.lean = extension * .13
  action.crouch = stance.crouch ?? 0
  for (const side of /** @type {const} */ (['l', 'r'])) {
    const hand = action.hands?.[side]
    if (hand) {
      hand.grip = .9
      hand.weight = Math.max(hand.weight ?? 0, stance.hands?.[side]?.weight ?? 0)
    }
  }
  return solvePose(rig, action)
}

/** Raise translucent samples above the floor's overlapping splat centers.
 * @param {[number, number, number]} position */
export function footShadow(position) {
  const cloud = shadow(position)
  for (let index = 0; index < cloud.radii.length; index++) {
    const offset = index * 3
    cloud.positions[offset] -= .095
    cloud.positions[offset + 1] += .056
    cloud.positions[offset + 2] += .15
    cloud.colors[4 * index + 3] *= 2.65
  }
  return cloud
}

class Performer {
  /** @type {FootState | undefined} */ feet
  /** @type {Pose | undefined} */ pose
  /** @type {Pose | undefined} */ displayed
  /** @type {Cloud | undefined} */ output
  /** @param {BakedActor} model */
  constructor(model) {
    this.model = model
    this.physics = new ActorPhysics(model, { detail: 'crowd' })
  }

  /** @param {Actor} actor @param {Run} run */
  tick(actor, run) {
    const { rig } = this.model
    this.feet = advanceFeet(rig, { position: [actor.x, 0, actor.z], yaw: actor.yaw }, this.feet)
    // Only decimate stationary bystanders. Moving feet, shadows and root
    // positions must advance together on entries and departures.
    if (!actor.active && this.pose && this.feet.speed < .1 && (run.tick + actor.id) % 3) return
    this.pose = poseFor(rig, run, actor, this.feet)
    return { physics: this.physics, pose: this.pose, fixedRoot: true }
  }

  draw() {
    if (this.displayed !== this.pose && this.pose) {
      this.output = skinCloud(this.model.cloud, this.pose, this.output)
      this.physics.apply(this.output.positions)
      this.displayed = this.pose
    }
    return this.output
  }
}

export class Crowd {
  /** @type {Performer[]} */ cast = []
  /** @param {BakedActor[]} actors @param {number[]} palette
   * @param {BakedActor[] | undefined} extras @param {number} seed */
  constructor(actors, palette, extras, seed) {
    this.extras = extras?.map((model, index) => ({ model, rank: mix(seed + index) }))
      .sort((one, two) => one.rank - two.rank).map(({ model }) => model)
    this.actors = actors.map(({ rig, cloud }) => ({ rig, cloud: streetDetail(cloud) }))
    this.palette = palette
  }

  /** @param {Run} run */
  tick(run) {
    const batch = []
    for (const actor of run.actors) {
      if (actor.entry > run.tick || actor.action === 'gone') continue
      const performer = this.cast[actor.id] ??= new Performer(
        this.extras?.[actor.id] ?? dress(this.actors[actor.build], actor, this.palette))
      const entry = performer.tick(actor, run)
      if (entry) batch.push(entry)
    }
    if (batch.length) stepGroup(batch)
  }

  /** @param {Run} run @param {Draw3d[]} groups */
  draw(run, groups) {
    return run.actors.map((actor) => {
      if (actor.entry > run.tick || actor.action === 'gone') return -1
      const model = this.cast[actor.id].draw()
      if (!model) return -1
      groups.push(footShadow([actor.x, 0, actor.z]), model)
      return groups.length - 1
    })
  }
}
