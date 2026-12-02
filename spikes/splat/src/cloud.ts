// A splat cloud: every splat's numbers side by side in flat arrays (Data Locality), made once and shared by whatever
// draws it (Flyweight). Bone 0 is the world; a character's splats name the bone that carries them.

export type Vec3 = readonly [number, number, number]

export type Cloud = {
  count: number
  /** x, y, z per splat, y up. */
  center: Float32Array
  /** The 3D covariance's six numbers per splat: xx, xy, xz, yy, yz, zz. */
  cov: Float32Array
  /** 0xRRGGBB per splat. */
  color: Uint32Array
  alpha: Float32Array
  bone: Uint8Array
}

/** The covariance of a gaussian whose orthonormal axes a, b, c have the sizes (sigmas) sa, sb, sc. */
export function covariance(a: Vec3, b: Vec3, c: Vec3, sa: number, sb: number, sc: number): Float32Array {
  const out = new Float32Array(6)
  for (const [axis, size] of [[a, sa], [b, sb], [c, sc]] as const) {
    const s = size * size
    out[0]! += s * axis[0] * axis[0]
    out[1]! += s * axis[0] * axis[1]
    out[2]! += s * axis[0] * axis[2]
    out[3]! += s * axis[1] * axis[1]
    out[4]! += s * axis[1] * axis[2]
    out[5]! += s * axis[2] * axis[2]
  }
  return out
}

/** Collects splats one at a time, then packs them into a cloud. */
export class CloudBuilder {
  private readonly splats: { center: Vec3; cov: Float32Array; color: number; alpha: number; bone: number }[] = []

  add(center: Vec3, cov: Float32Array, color: number, alpha = 1, bone = 0): void {
    this.splats.push({ center, cov, color, alpha, bone })
  }

  build(): Cloud {
    const count = this.splats.length
    const cloud: Cloud = {
      count,
      center: new Float32Array(count * 3),
      cov: new Float32Array(count * 6),
      color: new Uint32Array(count),
      alpha: new Float32Array(count),
      bone: new Uint8Array(count),
    }
    for (const [i, s] of this.splats.entries()) {
      cloud.center.set(s.center, i * 3)
      cloud.cov.set(s.cov, i * 6)
      cloud.color[i] = s.color
      cloud.alpha[i] = s.alpha
      cloud.bone[i] = s.bone
    }
    return cloud
  }
}

/** Two clouds as one, the first's splats first. */
export function joinClouds(a: Cloud, b: Cloud): Cloud {
  const join = <T extends Float32Array | Uint32Array | Uint8Array>(x: T, y: T, make: (n: number) => T): T => {
    const out = make(x.length + y.length)
    out.set(x)
    out.set(y, x.length)
    return out
  }
  return {
    count: a.count + b.count,
    center: join(a.center, b.center, (n) => new Float32Array(n)),
    cov: join(a.cov, b.cov, (n) => new Float32Array(n)),
    color: join(a.color, b.color, (n) => new Uint32Array(n)),
    alpha: join(a.alpha, b.alpha, (n) => new Float32Array(n)),
    bone: join(a.bone, b.bone, (n) => new Uint8Array(n)),
  }
}

/** A colour scaled by a light amount from 0 to 1, each channel rounded. */
export function shade(color: number, amount: number): number {
  const channel = (shift: number): number => Math.min(255, Math.round(((color >> shift) & 255) * amount))
  return (channel(16) << 16) | (channel(8) << 8) | channel(0)
}

/** The fixed light every splat is shaded by once, as it is made: from above, a little to one side. */
const LIGHT: Vec3 = (() => {
  const [x, y, z] = [0.4, 1, 0.3]
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length] as const
})()

/** How lit a surface facing `normal` is: some light everywhere, the rest from the light. */
export const lightOn = (normal: Vec3): number =>
  0.5 + 0.5 * Math.max(0, normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2])
