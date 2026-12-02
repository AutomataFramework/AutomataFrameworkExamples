import { describe, expect, test } from 'bun:test'
import { WALK_PERIOD } from '../../../spikes/splat/src/character.ts'
import { STEP, Scene } from '../../../spikes/splat/src/scene.ts'

/** The character's projected centres, as one list, after `steps` fixed steps on a 375 x 667 screen. */
function characterAt(scene: Scene, steps: number): number[] {
  scene.update(steps)
  scene.frame(375, 667)
  const { x, y } = scene.projector.out
  return [...x.subarray(scene.sectorCount), ...y.subarray(scene.sectorCount)]
}

const quarter = Math.round(WALK_PERIOD / 4 / STEP)

describe('the scene', () => {
  test('holds the target load: about 5,000 room splats and 2,500 figure splats, 6,000 to 9,000 in all', () => {
    const scene = new Scene({ held: false, stillLimbs: false })
    const total = scene.sectorCount + scene.characterCount
    expect(total).toBeGreaterThanOrEqual(6000)
    expect(total).toBeLessThanOrEqual(9000)
  })

  test('on the move, the room and the figure are both on the screen', () => {
    const scene = new Scene({ held: false, stillLimbs: false })
    scene.frame(375, 667)
    expect(scene.shown).toBeGreaterThan(3000)
    const box = scene.characterBox()
    expect(box).not.toBeNull()
    expect(box!.x).toBeGreaterThan(0)
    expect(box!.x + box!.width).toBeLessThan(375)
  })

  test('held, the limbs move between two steps a quarter cycle apart', () => {
    const scene = new Scene({ held: true, stillLimbs: false })
    const before = characterAt(scene, 0)
    const after = characterAt(scene, quarter)
    const moved = before.filter((v, i) => Math.abs(v - after[i]!) > 1).length
    expect(moved).toBeGreaterThan(200)
  })

  test('held with still limbs, nothing moves', () => {
    const scene = new Scene({ held: true, stillLimbs: true })
    expect(characterAt(scene, quarter)).toEqual(characterAt(new Scene({ held: true, stillLimbs: true }), 0))
  })

  test('still limbs without hold is a mistake', () => {
    expect(() => new Scene({ held: false, stillLimbs: true })).toThrow('still-limbs needs hold.')
  })
})
