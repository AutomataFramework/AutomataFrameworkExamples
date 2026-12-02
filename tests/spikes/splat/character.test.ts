import { describe, expect, test } from 'bun:test'
import { BONE, BONE_COUNT, WALK_PERIOD, makeCharacter, pose } from '../../../spikes/splat/src/character.ts'
import { IDENTITY } from '../../../spikes/splat/src/project.ts'

const character = makeCharacter()
const inPlace = { center: [0, 0, 0], radius: 0, lap: 10 } as const

/** Where splat i is in the world at a pose: its bone's turn and move applied to its centre. */
function worldAt(bones: Float32Array, i: number): [number, number, number] {
  const o = character.bone[i]! * 12
  const [x, y, z] = [character.center[i * 3]!, character.center[i * 3 + 1]!, character.center[i * 3 + 2]!]
  const row = (r: number): number => bones[o + r * 3]! * x + bones[o + r * 3 + 1]! * y + bones[o + r * 3 + 2]! * z + bones[o + 9 + r]!
  return [row(0), row(1), row(2)]
}

/** The splat of a bone that hangs lowest at rest: a foot, for a leg. */
function lowest(bone: number): number {
  let best = -1
  for (let i = 0; i < character.count; i++)
    if (character.bone[i] === bone && (best === -1 || character.center[i * 3 + 1]! < character.center[best * 3 + 1]!)) best = i
  return best
}

const posed = (time: number, path: Parameters<typeof pose>[1] = inPlace): Float32Array => {
  const out = new Float32Array((BONE_COUNT + 1) * 12)
  pose(time, path, out)
  return out
}

describe('the character', () => {
  test('every splat rides one of its bones, and every bone carries splats', () => {
    const used = new Set(character.bone)
    expect(used.has(0)).toBe(false)
    for (let b = 1; b <= BONE_COUNT; b++) expect(used.has(b)).toBe(true)
    expect(character.count).toBeGreaterThan(300)
  })

  test('bone 0 stays the world', () => {
    expect([...posed(0.3).subarray(0, 12)]).toEqual([...IDENTITY])
  })

  test('standing, its feet touch the floor and its head is the highest part', () => {
    const rest = posed(0)
    const footY = worldAt(rest, lowest(BONE.leftLeg))[1]
    expect(footY).toBeGreaterThan(-0.05)
    expect(footY).toBeLessThan(0.1)
    let top = 0
    for (let i = 0; i < character.count; i++) if (worldAt(rest, i)[1] > worldAt(rest, top)[1]) top = i
    expect(character.bone[top]).toBe(BONE.head)
  })
})

describe('the walk', () => {
  test('a foot swings forward and back over a step, and the two feet swing opposite ways', () => {
    const left = lowest(BONE.leftLeg)
    const right = lowest(BONE.rightLeg)
    const quarter = posed(WALK_PERIOD / 4)
    const threeQuarters = posed((WALK_PERIOD * 3) / 4)
    expect(Math.abs(worldAt(quarter, left)[2] - worldAt(threeQuarters, left)[2])).toBeGreaterThan(0.3)
    expect(Math.sign(worldAt(quarter, left)[2])).toBe(-Math.sign(worldAt(quarter, right)[2]))
  })

  test('the walk repeats every step period', () => {
    const a = posed(0.37)
    const b = posed(0.37 + WALK_PERIOD)
    for (const [i, value] of a.entries()) expect(b[i]).toBeCloseTo(value, 4)
  })

  test('on a path it goes round, facing the way it walks', () => {
    const path = { center: [0, 0, 0], radius: 4, lap: 8 } as const
    const start = posed(0, path)
    const later = posed(2, path)
    // Hips start at (4, _, 0) and a quarter lap later are at (0, _, 4).
    expect(start[12 + 9]).toBeCloseTo(4)
    expect(later[12 + 11]).toBeCloseTo(4)
    // Facing: the hips' own ahead (+z, the third column of the turn) points along the path, here -x.
    expect(later[12 + 2]).toBeCloseTo(-1)
  })
})
