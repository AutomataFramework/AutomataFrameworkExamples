// A simple character: a skeleton of seven bones, each carrying one ellipsoid whose surface is sampled into splats.
// The walk turns the limbs about their joints over time; the hips follow a loop. Splat centres stay in their bone's
// own space, and the projector moves them with the bone's world matrix each frame (skinning, one bone per splat).
import { type Cloud, CloudBuilder, type Vec3, covariance, lightOn, shade } from './cloud.ts'

export const BONE = { hips: 1, torso: 2, head: 3, leftArm: 4, rightArm: 5, leftLeg: 6, rightLeg: 7 } as const
export const BONE_COUNT = 7

/** Seconds for one full step cycle (left and right). */
export const WALK_PERIOD = 0.9

/** How far a limb swings either way, in radians. */
const SWING = 0.6

/** Where the hips sit above the floor: the legs' full length, so the feet touch it. */
const HIP_HEIGHT = 0.86

const ORANGE = 0xff7a1a
const LIGHT_ORANGE = 0xffa35c
const NAVY = 0x23305e

type Part = { bone: number; center: Vec3; radii: Vec3; color: number }

const PARTS: readonly Part[] = [
  { bone: BONE.hips, center: [0, 0.02, 0], radii: [0.22, 0.1, 0.14], color: NAVY },
  { bone: BONE.torso, center: [0, 0.38, 0], radii: [0.25, 0.34, 0.16], color: ORANGE },
  { bone: BONE.head, center: [0, 0.2, 0], radii: [0.18, 0.18, 0.18], color: LIGHT_ORANGE },
  { bone: BONE.leftArm, center: [0, -0.3, 0], radii: [0.08, 0.3, 0.08], color: ORANGE },
  { bone: BONE.rightArm, center: [0, -0.3, 0], radii: [0.08, 0.3, 0.08], color: ORANGE },
  { bone: BONE.leftLeg, center: [0, -0.43, 0], radii: [0.1, 0.43, 0.1], color: NAVY },
  { bone: BONE.rightLeg, center: [0, -0.43, 0], radii: [0.1, 0.43, 0.1], color: NAVY },
]

/** Splats per square unit of surface. */
const DENSITY = 900

const normalize = (v: Vec3): Vec3 => {
  const length = Math.hypot(v[0], v[1], v[2])
  return [v[0] / length, v[1] / length, v[2] / length]
}

/** Two directions square to `n` and to each other. */
function tangents(n: Vec3): [Vec3, Vec3] {
  const helper: Vec3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
  const a = normalize([helper[1] * n[2] - helper[2] * n[1], helper[2] * n[0] - helper[0] * n[2], helper[0] * n[1] - helper[1] * n[0]])
  return [a, [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]]
}

/** The character's splats, each in its bone's own space. */
export function makeCharacter(): Cloud {
  const builder = new CloudBuilder()
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (const part of PARTS) {
    const [rx, ry, rz] = part.radii
    // Close enough to an ellipsoid's area for spacing splats.
    const area = 4 * Math.PI * (((rx * ry) ** 1.6 + (rx * rz) ** 1.6 + (ry * rz) ** 1.6) / 3) ** (1 / 1.6)
    const count = Math.max(24, Math.round(area * DENSITY))
    const size = 0.6 * Math.sqrt(area / count)
    for (let k = 0; k < count; k++) {
      // Fibonacci points spread evenly over a sphere, then stretched to the ellipsoid.
      const y = 1 - (2 * (k + 0.5)) / count
      const ring = Math.sqrt(1 - y * y)
      const dir: Vec3 = [Math.cos(golden * k) * ring, y, Math.sin(golden * k) * ring]
      const normal = normalize([dir[0] / rx, dir[1] / ry, dir[2] / rz])
      const [t1, t2] = tangents(normal)
      const center: Vec3 = [part.center[0] + dir[0] * rx, part.center[1] + dir[1] * ry, part.center[2] + dir[2] * rz]
      builder.add(center, covariance(t1, t2, normal, size, size, size * 0.3), shade(part.color, lightOn(normal)), 1, part.bone)
    }
  }
  return builder.build()
}

/** Where the hips go: round `center` at `radius`, one lap in `lap` seconds. A radius of 0 walks on the spot. */
export type Path = { center: Vec3; radius: number; lap: number }

/** A 3 x 4 transform: row-major turn (9), then move (3), as the projector reads bones. */
type Transform = Float32Array

const turnX = (a: number): number[] => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)]
const turnY = (a: number): number[] => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)]

/** `parent` then a local joint at `at` turned by `turn`, written into `out` at bone `index`. */
function child(out: Float32Array, index: number, parent: number, at: Vec3, turn: number[]): void {
  const p = parent * 12
  const o = index * 12
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++)
      out[o + r * 3 + c] = out[p + r * 3]! * turn[c]! + out[p + r * 3 + 1]! * turn[3 + c]! + out[p + r * 3 + 2]! * turn[6 + c]!
    out[o + 9 + r] = out[p + r * 3]! * at[0] + out[p + r * 3 + 1]! * at[1] + out[p + r * 3 + 2]! * at[2] + out[p + 9 + r]!
  }
}

/** Writes every bone's world transform at `time` into `out` (bone 0, the world, first). */
export function pose(time: number, path: Path, out: Transform): void {
  out.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 0)
  const step = (2 * Math.PI * time) / WALK_PERIOD
  const swing = SWING * Math.sin(step)
  const lap = (2 * Math.PI * time) / path.lap
  const bob = 0.04 * Math.abs(Math.cos(step))
  const at: Vec3 =
    path.radius === 0
      ? [path.center[0], HIP_HEIGHT + bob, path.center[2]]
      : [path.center[0] + path.radius * Math.cos(lap), HIP_HEIGHT + bob, path.center[2] + path.radius * Math.sin(lap)]
  // Facing along the loop: its own +z turned onto the way it walks.
  child(out, BONE.hips, 0, at, turnY(path.radius === 0 ? 0 : -lap))
  child(out, BONE.torso, BONE.hips, [0, 0, 0], turnX(0.05))
  child(out, BONE.head, BONE.torso, [0, 0.75, 0], turnX(0.06 * Math.sin(step * 2)))
  child(out, BONE.leftArm, BONE.torso, [-0.33, 0.66, 0], turnX(-swing))
  child(out, BONE.rightArm, BONE.torso, [0.33, 0.66, 0], turnX(swing))
  child(out, BONE.leftLeg, BONE.hips, [-0.12, 0, 0], turnX(swing))
  child(out, BONE.rightLeg, BONE.hips, [0.12, 0, 0], turnX(-swing))
}
