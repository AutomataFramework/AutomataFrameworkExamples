// Splatting: every splat's centre and 3D covariance go through its bone and the camera to a 2D gaussian on the screen
// (the EWA projection: Σ' = J W Σ Wᵀ Jᵀ, J the perspective's Jacobian at the centre). A 2D gaussian is a round one
// stretched along two axes and turned, so the result is a centre, two sizes and an angle.
import type { Camera } from './camera.ts'
import type { Cloud } from './cloud.ts'

/** Bone 0, the world: no turn, no move. Each bone is 12 numbers: a row-major 3 x 3 turn, then a move. */
export const IDENTITY = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0])

/** Blur added on the screen, in px², so a splat never gets thinner than a pixel and shimmers. */
const ANTI_ALIAS = 0.3

/** How many sizes out a splat still shows, for the screen-edge test. */
const REACH = 3

export type Screen = {
  x: Float32Array
  y: Float32Array
  /** Sizes (sigmas, in px) along the long and the short axis. */
  major: Float32Array
  minor: Float32Array
  /** The long axis's turn on the screen, in radians, y down. */
  angle: Float32Array
  depth: Float32Array
  visible: Uint8Array
}

export class Projector {
  readonly out: Screen
  /** Per bone: the camera's view times the bone's turn (9), then the bone's move seen from the eye (3). */
  private combined = new Float32Array(0)

  readonly cloud: Cloud

  constructor(cloud: Cloud) {
    this.cloud = cloud
    const n = cloud.count
    this.out = {
      x: new Float32Array(n),
      y: new Float32Array(n),
      major: new Float32Array(n),
      minor: new Float32Array(n),
      angle: new Float32Array(n),
      depth: new Float32Array(n),
      visible: new Uint8Array(n),
    }
  }

  /** Projects every splat through its bone (`bones`, 12 numbers each, bone 0 first) and `camera`. */
  project(camera: Camera, bones: Float32Array): void {
    this.combine(camera, bones)
    const { center, cov, bone } = this.cloud
    const { x: sx, y: sy, major, minor, angle, depth, visible } = this.out
    const m = this.combined
    const { focal: f, width, height, near } = camera
    const [cx, cy] = [width / 2, height / 2]
    for (let i = 0; i < this.cloud.count; i++) {
      const o = bone[i]! * 12
      const [a00, a01, a02, a10, a11, a12, a20, a21, a22] = [m[o]!, m[o + 1]!, m[o + 2]!, m[o + 3]!, m[o + 4]!, m[o + 5]!, m[o + 6]!, m[o + 7]!, m[o + 8]!]
      const [px, py, pz] = [center[i * 3]!, center[i * 3 + 1]!, center[i * 3 + 2]!]
      const x = a00 * px + a01 * py + a02 * pz + m[o + 9]!
      const y = a10 * px + a11 * py + a12 * pz + m[o + 10]!
      const z = a20 * px + a21 * py + a22 * pz + m[o + 11]!
      depth[i] = z
      if (z < near) {
        visible[i] = 0
        continue
      }
      // T = J·A (2 x 3): the screen's change for a small move of the splat in its own space.
      const iz = f / z
      const jx = -x * iz / z
      const jy = -y * iz / z
      const t00 = iz * a00 + jx * a20, t01 = iz * a01 + jx * a21, t02 = iz * a02 + jx * a22
      const t10 = iz * a10 + jy * a20, t11 = iz * a11 + jy * a21, t12 = iz * a12 + jy * a22
      const c = i * 6
      const [sxx, sxy, sxz, syy, syz, szz] = [cov[c]!, cov[c + 1]!, cov[c + 2]!, cov[c + 3]!, cov[c + 4]!, cov[c + 5]!]
      // Σ' = T Σ Tᵀ, its three numbers.
      const u0 = sxx * t00 + sxy * t01 + sxz * t02
      const u1 = sxy * t00 + syy * t01 + syz * t02
      const u2 = sxz * t00 + syz * t01 + szz * t02
      const a = t00 * u0 + t01 * u1 + t02 * u2 + ANTI_ALIAS
      const b = t10 * u0 + t11 * u1 + t12 * u2
      const v1 = sxy * t10 + syy * t11 + syz * t12
      const v0 = sxx * t10 + sxy * t11 + sxz * t12
      const v2 = sxz * t10 + syz * t11 + szz * t12
      const d = t10 * v0 + t11 * v1 + t12 * v2 + ANTI_ALIAS
      const mid = (a + d) / 2
      const spread = Math.hypot((a - d) / 2, b)
      const long = Math.sqrt(mid + spread)
      const short = Math.sqrt(Math.max(mid - spread, ANTI_ALIAS))
      const screenX = cx + x * iz
      const screenY = cy + y * iz
      sx[i] = screenX
      sy[i] = screenY
      major[i] = long
      minor[i] = short
      angle[i] = 0.5 * Math.atan2(2 * b, a - d)
      const reach = long * REACH
      visible[i] = screenX + reach > 0 && screenX - reach < width && screenY + reach > 0 && screenY - reach < height ? 1 : 0
    }
  }

  private combine(camera: Camera, bones: Float32Array): void {
    const count = bones.length / 12
    if (this.combined.length !== bones.length) this.combined = new Float32Array(bones.length)
    const v = camera.view
    const e = camera.eye
    for (let k = 0; k < count; k++) {
      const o = k * 12
      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 3; col++)
          this.combined[o + r * 3 + col] = v[r * 3]! * bones[o + col]! + v[r * 3 + 1]! * bones[o + 3 + col]! + v[r * 3 + 2]! * bones[o + 6 + col]!
        this.combined[o + 9 + r] =
          v[r * 3]! * (bones[o + 9]! - e[0]) + v[r * 3 + 1]! * (bones[o + 10]! - e[1]) + v[r * 3 + 2]! * (bones[o + 11]! - e[2])
      }
    }
  }
}

/** Depth is cut into this many steps for sorting; with up to 2^16 splats a key stays an exact whole number. */
const STEPS = 2 ** 20

/**
 * Writes the visible splats' indices into `order`, far to near, and returns how many there are. Equal depths keep
 * their index order, so a still scene draws the same way every frame. `keys` is scratch space as long as `order`.
 */
export function sortFarToNear(
  depth: Float32Array,
  visible: Uint8Array,
  count: number,
  near: number,
  far: number,
  order: Uint32Array,
  keys: Float64Array,
): number {
  if (count > 65_536) throw new Error(`A cloud of ${count} splats is over the 65,536 this sort can order.`)
  let shown = 0
  const scale = (STEPS - 1) / (far - near)
  for (let i = 0; i < count; i++) {
    if (visible[i] === 0) continue
    const step = Math.min(STEPS - 1, Math.max(0, Math.floor((depth[i]! - near) * scale)))
    keys[shown++] = (STEPS - 1 - step) * 65_536 + i
  }
  const sorted = keys.subarray(0, shown).sort()
  for (let k = 0; k < shown; k++) order[k] = sorted[k]! % 65_536
  return shown
}
