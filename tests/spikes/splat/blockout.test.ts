import { describe, expect, test } from 'bun:test'
import { sampleBoxes } from '../../../spikes/splat/src/blockout.ts'
import { covariance } from '../../../spikes/splat/src/cloud.ts'

const at = (array: Float32Array, i: number): number => array[i] ?? Number.NaN

describe('a covariance from axes and sizes', () => {
  test('sizes along x, y and z give a diagonal of their squares', () => {
    const c = covariance([1, 0, 0], [0, 1, 0], [0, 0, 1], 2, 3, 0.5)
    expect([...c]).toEqual([4, 0, 0, 9, 0, 0.25])
  })

  test('a turned axis spreads into the off-diagonal', () => {
    const s = Math.SQRT1_2
    const c = covariance([s, s, 0], [-s, s, 0], [0, 0, 1], 2, 0, 0)
    expect(c[0]).toBeCloseTo(2)
    expect(c[1]).toBeCloseTo(2)
    expect(c[3]).toBeCloseTo(2)
  })
})

describe('a box becomes splats on its faces', () => {
  // A unit box sampled every half unit: four splats on each of its five seen faces (its underside is never seen).
  const cloud = sampleBoxes([{ min: [0, 0, 0], max: [1, 1, 1], color: 0x808080 }], 0.5)

  test('five faces of four splats', () => {
    expect(cloud.count).toBe(20)
  })

  test('the top face lies on y = 1, flat along y, in the box colour shaded by the light', () => {
    const top = [...Array(cloud.count).keys()].filter((i) => at(cloud.center, i * 3 + 1) === 1)
    expect(top.length).toBe(4)
    for (const i of top) {
      const x = at(cloud.center, i * 3)
      const z = at(cloud.center, i * 3 + 2)
      expect([0.25, 0.75]).toContain(x)
      expect([0.25, 0.75]).toContain(z)
      // Thin along the normal (yy), wide along the face (xx, zz).
      expect(at(cloud.cov, i * 6 + 3)).toBeLessThan(at(cloud.cov, i * 6) / 50)
      expect(at(cloud.cov, i * 6 + 5)).toBeCloseTo(at(cloud.cov, i * 6))
      const color = cloud.color[i] ?? 0
      const [r, g, b] = [(color >> 16) & 255, (color >> 8) & 255, color & 255]
      expect(r).toBe(g)
      expect(g).toBe(b)
      expect(r).toBeGreaterThan(0x40)
      expect(r).toBeLessThanOrEqual(0x80)
    }
  })

  test('the face turned from the light is darker than the face turned to it', () => {
    const shade = (axis: number, value: number): number => {
      const i = [...Array(cloud.count).keys()].find((k) => at(cloud.center, k * 3 + axis) === value) ?? -1
      return (cloud.color[i] ?? 0) & 255
    }
    expect(shade(1, 1)).toBeGreaterThan(shade(0, 0))
  })

  test('every splat belongs to the world, not a bone, and is fully opaque', () => {
    expect([...cloud.bone].every((b) => b === 0)).toBe(true)
    expect([...cloud.alpha].every((a) => a === 1)).toBe(true)
  })
})
