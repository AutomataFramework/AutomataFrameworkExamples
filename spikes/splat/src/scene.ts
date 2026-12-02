// The spike's world: a blockout sector and the walking character as one splat cloud, a camera, and a fixed-step clock
// (Game Loop, Update Method). No drawing here; `draw.ts` turns the sorted splats into particles.
import { type Box, sampleBoxes } from './blockout.ts'
import { type Camera, lookAt } from './camera.ts'
import { BONE_COUNT, type Path, makeCharacter, pose } from './character.ts'
import { joinClouds } from './cloud.ts'
import { Projector, sortFarToNear } from './project.ts'

/** Seconds per fixed step. */
export const STEP = 1 / 60

const SLATE = 0x5b6b8c
const TEAL = 0x2f8f83
const PURPLE = 0x7d5ba6
const GREEN = 0x6f9a4a

const pillar = (x: number, z: number): Box => ({ min: [x - 0.4, 0, z - 0.4], max: [x + 0.4, 2.4, z + 0.4], color: PURPLE })

/** A 14 x 14 room: a floor, four low walls, four pillars and three steps. */
const SECTOR: readonly Box[] = [
  { min: [-7, -0.3, -7], max: [7, 0, 7], color: SLATE },
  { min: [-7, 0, 6.7], max: [7, 1.2, 7], color: TEAL },
  { min: [-7, 0, -7], max: [7, 1.2, -6.7], color: TEAL },
  { min: [-7, 0, -6.7], max: [-6.7, 1.2, 6.7], color: TEAL },
  { min: [6.7, 0, -6.7], max: [7, 1.2, 6.7], color: TEAL },
  pillar(-3.5, -3.5),
  pillar(3.5, -3.5),
  pillar(-3.5, 3.5),
  pillar(3.5, 3.5),
  { min: [-1.5, 0, 4.4], max: [1.5, 0.3, 6.7], color: GREEN },
  { min: [-1.5, 0.3, 5.2], max: [1.5, 0.6, 6.7], color: GREEN },
  { min: [-1.5, 0.6, 6], max: [1.5, 0.9, 6.7], color: GREEN },
]

const SPACING = 0.3
const LOOP: Path = { center: [0, 0, 0], radius: 2.2, lap: 12 }
const ON_THE_SPOT: Path = { center: [0, 0, 0], radius: 0, lap: 1 }
const ORBIT = { radius: 15, height: 11, lap: 40, target: [0, 0.6, 0] as const }

export type Hold = { held: boolean; stillLimbs: boolean }

export type Box2 = { x: number; y: number; width: number; height: number }

export class Scene {
  readonly projector: Projector
  readonly sectorCount: number
  readonly characterCount: number
  /** Visible splat indices, far to near; the first `shown` are current. */
  readonly order: Uint32Array
  shown = 0
  /** Fixed steps taken so far. */
  steps = 0
  private readonly keys: Float64Array
  private readonly bones = new Float32Array((BONE_COUNT + 1) * 12)
  private camera: Camera = lookAt([0, 0, -1], [0, 0, 0], 1, 1, 1)

  readonly hold: Hold

  constructor(hold: Hold) {
    this.hold = hold
    if (hold.stillLimbs && !hold.held) throw new Error('still-limbs needs hold.')
    const sector = sampleBoxes(SECTOR, SPACING)
    const character = makeCharacter()
    this.sectorCount = sector.count
    this.characterCount = character.count
    this.projector = new Projector(joinClouds(sector, character))
    this.order = new Uint32Array(this.projector.cloud.count)
    this.keys = new Float64Array(this.projector.cloud.count)
  }

  get time(): number {
    return this.steps * STEP
  }

  /** Moves the world on by `count` fixed steps. */
  update(count: number): void {
    this.steps += count
  }

  /** Projects and sorts every splat for a screen of this size, in CSS px. */
  frame(width: number, height: number): void {
    const time = this.time
    const walk = this.hold.stillLimbs ? 0 : time
    pose(walk, this.hold.held ? ON_THE_SPOT : LOOP, this.bones)
    // Seen from the side when held, so the swinging limbs show; else a slow orbit.
    const turn = this.hold.held ? 0 : (2 * Math.PI * time) / ORBIT.lap
    const eye = this.hold.held
      ? ([9, 3.5, 0] as const)
      : ([ORBIT.radius * Math.cos(turn), ORBIT.height, ORBIT.radius * Math.sin(turn)] as const)
    // Fit the room: about 20 units across at the orbit's distance fill the short side; closer when held.
    const focal = Math.min(width, height) * (this.hold.held ? 2.2 : 0.88)
    this.camera = lookAt(eye, this.hold.held ? [0, 1, 0] : ORBIT.target, focal, width, height, 0.1, 60)
    this.projector.project(this.camera, this.bones)
    const out = this.projector.out
    this.shown = sortFarToNear(out.depth, out.visible, this.projector.cloud.count, this.camera.near, this.camera.far, this.order, this.keys)
  }

  /** The character's box on the screen: its visible splats' centres, out to two sizes. */
  characterBox(): Box2 | null {
    const { x, y, major, visible } = this.projector.out
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
    for (let i = this.sectorCount; i < this.projector.cloud.count; i++) {
      if (visible[i] === 0) continue
      const reach = 2 * major[i]!
      left = Math.min(left, x[i]! - reach)
      right = Math.max(right, x[i]! + reach)
      top = Math.min(top, y[i]! - reach)
      bottom = Math.max(bottom, y[i]! + reach)
    }
    return left === Infinity ? null : { x: left, y: top, width: right - left, height: bottom - top }
  }
}
