// A pinhole camera. Its view rows turn a world direction into camera space: x right, y down the screen, z ahead.
import type { Vec3 } from './cloud.ts'

export type Camera = {
  eye: Vec3
  /** Row-major 3 x 3: right, down, ahead. */
  view: Float32Array
  /** Pixels per unit at one unit ahead. */
  focal: number
  width: number
  height: number
  near: number
  far: number
}

const normalize = (v: Vec3): Vec3 => {
  const length = Math.hypot(v[0], v[1], v[2])
  return [v[0] / length, v[1] / length, v[2] / length]
}

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/** A camera at `eye` looking at `target`, with the world's y up. */
export function lookAt(eye: Vec3, target: Vec3, focal: number, width: number, height: number, near = 0.1, far = 100): Camera {
  const ahead = normalize([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]])
  const right = normalize(cross([0, 1, 0], ahead))
  const up = cross(ahead, right)
  const view = new Float32Array([...right, -up[0], -up[1], -up[2], ...ahead])
  return { eye, view, focal, width, height, near, far }
}
