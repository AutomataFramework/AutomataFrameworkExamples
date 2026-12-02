// Hand-worked cases: a camera 10 units behind the origin looking along +z, focal length 100 px, on a 200 x 200 screen,
// so one unit at the origin is 10 px and the origin is the screen's middle (100, 100).
import { describe, expect, test } from 'bun:test'
import { lookAt } from '../../../spikes/splat/src/camera.ts'
import { CloudBuilder, type Vec3, covariance } from '../../../spikes/splat/src/cloud.ts'
import { IDENTITY, Projector, sortFarToNear } from '../../../spikes/splat/src/project.ts'

const camera = lookAt([0, 0, -10], [0, 0, 0], 100, 200, 200)
const X: Vec3 = [1, 0, 0]
const Y: Vec3 = [0, 1, 0]
const Z: Vec3 = [0, 0, 1]

function projectOne(center: Vec3, cov = covariance(X, Y, Z, 0.5, 0.5, 0.5), bones = IDENTITY) {
  const builder = new CloudBuilder()
  builder.add(center, cov, 0xffffff, 1, bones === IDENTITY ? 0 : 1)
  const projector = new Projector(builder.build())
  projector.project(camera, bones)
  const s = projector.out
  return { x: s.x[0]!, y: s.y[0]!, major: s.major[0]!, minor: s.minor[0]!, angle: s.angle[0]!, depth: s.depth[0]!, visible: s.visible[0]! }
}

describe('where a splat lands', () => {
  test('the origin lands in the middle of the screen', () => {
    const p = projectOne([0, 0, 0])
    expect(p.x).toBeCloseTo(100)
    expect(p.y).toBeCloseTo(100)
    expect(p.depth).toBeCloseTo(10)
  })

  test('one unit right is 10 px right, one unit up is 10 px up (screen y grows down)', () => {
    expect(projectOne([1, 0, 0]).x).toBeCloseTo(110)
    expect(projectOne([0, 1, 0]).y).toBeCloseTo(90)
  })

  test('twice as far is half as far from the middle', () => {
    expect(projectOne([1, 0, 10]).x).toBeCloseTo(105)
  })

  test('a splat behind the camera, or far off the screen, is hidden', () => {
    expect(projectOne([0, 0, -20]).visible).toBe(0)
    expect(projectOne([200, 0, 0]).visible).toBe(0)
    expect(projectOne([0, 0, 0]).visible).toBe(1)
  })
})

describe('the shape a splat takes on the screen', () => {
  test('a round splat of size 0.5 is round, 5 px across each way (plus the anti-alias blur)', () => {
    const p = projectOne([0, 0, 0])
    expect(p.major).toBeCloseTo(Math.sqrt(25.3), 3)
    expect(p.minor).toBeCloseTo(Math.sqrt(25.3), 3)
  })

  test('a splat long along x is long along the screen x', () => {
    const p = projectOne([0, 0, 0], covariance(X, Y, Z, 2, 0.5, 0.5))
    expect(p.major).toBeCloseTo(Math.sqrt(400.3), 3)
    expect(p.minor).toBeCloseTo(Math.sqrt(25.3), 3)
    expect(Math.abs(Math.sin(p.angle))).toBeLessThan(1e-4)
  })

  test('a splat long along up-and-right leans up-and-right on the screen, which is a turn of -45 degrees', () => {
    const s = Math.SQRT1_2
    const p = projectOne([0, 0, 0], covariance([s, s, 0], [-s, s, 0], Z, 2, 0.2, 0.2))
    // The long axis (cos, sin) points along (1, -1) up to its sign.
    expect(Math.cos(p.angle) * Math.sin(p.angle)).toBeCloseTo(-0.5, 3)
  })
})

describe('a flat splat seen edge-on', () => {
  test('is a finite, thin line, never NaN', () => {
    // Flat along z, which points straight at the camera from the side: seen edge-on along x.
    const p = projectOne([0, 0, 0], covariance(X, Z, Y, 0.5, 0.5, 0))
    for (const value of [p.major, p.minor, p.angle]) expect(Number.isFinite(value)).toBe(true)
    expect(p.minor).toBeCloseTo(Math.sqrt(0.3), 3)
    expect(p.major).toBeCloseTo(Math.sqrt(25.3), 3)
  })
})

describe('bones', () => {
  test('a splat on a bone turned a quarter about z, at (0, 1, 0), lands where (-1, 0, 0) would', () => {
    // Rows of the turn (x, y) -> (-y, x), then no move.
    const bones = new Float32Array([...IDENTITY, 0, -1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0])
    const p = projectOne([0, 1, 0], covariance(X, Y, Z, 2, 0.5, 0.5), bones)
    expect(p.x).toBeCloseTo(90)
    expect(p.y).toBeCloseTo(100)
    // Its long axis, x, now points along y: up the screen.
    expect(Math.abs(Math.cos(p.angle))).toBeLessThan(1e-3)
  })
})

describe('drawing order', () => {
  test('far splats come before near ones, and hidden ones are left out', () => {
    const order = new Uint32Array(5)
    const keys = new Float64Array(5)
    const depth = new Float32Array([3, 9, 1, 5, 7])
    const visible = new Uint8Array([1, 1, 1, 0, 1])
    const shown = sortFarToNear(depth, visible, 5, 0.1, 100, order, keys)
    expect(shown).toBe(4)
    expect([...order.subarray(0, shown)]).toEqual([1, 4, 0, 2])
  })

  test('splats at the same depth keep their order, so a still scene draws the same twice', () => {
    const order = new Uint32Array(3)
    const shown = sortFarToNear(new Float32Array([2, 2, 2]), new Uint8Array([1, 1, 1]), 3, 0.1, 100, order, new Float64Array(3))
    expect([...order.subarray(0, shown)]).toEqual([0, 1, 2])
  })
})
