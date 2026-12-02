// A level blockout (plain coloured boxes) becomes splats: each face is sampled on a grid into flat splats that lie
// on it, shaded once by the fixed light. Undersides are left out: nothing ever sees them.
import { type Cloud, CloudBuilder, type Vec3, covariance, lightOn, shade } from './cloud.ts'

export type Box = { min: Vec3; max: Vec3; color: number }

/** How flat a face splat is: its thickness along the normal, against its width along the face. */
const FLAT = 0.05

/** Each face as its fixed axis, the side it sits on (0 for min, 1 for max) and its two in-face axes. */
const FACES = [
  { axis: 0, side: 0, u: 1, v: 2 },
  { axis: 0, side: 1, u: 1, v: 2 },
  { axis: 1, side: 1, u: 0, v: 2 },
  { axis: 2, side: 0, u: 0, v: 1 },
  { axis: 2, side: 1, u: 0, v: 1 },
] as const

const unit = (axis: number, sign = 1): Vec3 => [axis === 0 ? sign : 0, axis === 1 ? sign : 0, axis === 2 ? sign : 0]

/** Every seen face of every box, as splats about `spacing` apart. */
export function sampleBoxes(boxes: readonly Box[], spacing: number): Cloud {
  const builder = new CloudBuilder()
  for (const box of boxes)
    for (const face of FACES) {
      const normal = unit(face.axis, face.side === 0 ? -1 : 1)
      const size = (axis: number): number => box.max[axis]! - box.min[axis]!
      const steps = (axis: number): number => Math.max(1, Math.round(size(axis) / spacing))
      const [nu, nv] = [steps(face.u), steps(face.v)]
      const [su, sv] = [(size(face.u) / nu) * 0.6, (size(face.v) / nv) * 0.6]
      const cov = covariance(unit(face.u), unit(face.v), unit(face.axis), su, sv, Math.min(su, sv) * FLAT)
      const color = shade(box.color, lightOn(normal))
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const center = [0, 0, 0]
          center[face.axis] = face.side === 0 ? box.min[face.axis]! : box.max[face.axis]!
          center[face.u] = box.min[face.u]! + ((i + 0.5) / nu) * size(face.u)
          center[face.v] = box.min[face.v]! + ((j + 0.5) / nv) * size(face.v)
          builder.add(center as unknown as Vec3, cov, color)
        }
    }
  return builder.build()
}
