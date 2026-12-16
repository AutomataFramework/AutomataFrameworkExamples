// The Wide world example (step 10c): a world wider and taller than any screen, a camera that keeps the square in the
// part always seen, and its files. The camera and the world's layout are pure, so they are checked here; filling the
// screen is checked in the browser (`harness/cases/core/wide-world.ts`). Spec: Framework
// `docs/superpowers/specs/2026-12-16-step-10c-fill-the-whole-screen-design.md`, criterion 19.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'bun:test'
import { createContext, loadGame } from '@automataframework/core'
import { shellKinds } from '@automataframework/shell/kinds'
import { cameraOf, flag, jumpRise, landingOn, platforms, seen, squareSize, starSpots, step, world } from '../../examples/core/wide-world/world.ts'
import { lettersOf, missingLetters, wordsOf } from './letters.ts'

const example = join(import.meta.dirname, '..', '..', 'examples', 'core', 'wide-world')
const text = (path: string): string => readFileSync(join(example, 'public', path), 'utf8')
const file = <Shape>(path: string): Shape => JSON.parse(text(path)) as Shape

/** A fixed-seed stream of numbers from 0 to 1, so a failure names the same case every run. */
function seeded(seed: number): () => number {
  let next = seed
  return () => (next = (next * 16807) % 2147483647) / 2147483647
}

describe('the Wide world example', () => {
  test('its files load as the shell loads them', async () => {
    const result = await loadGame(async (path) => text(path), createContext(), { kinds: shellKinds })
    expect(result).toMatchObject({ ok: true })
  })

  test('its size is the part always seen, and it grows both ways (it says nothing, so the default)', () => {
    const manifest = file<{ size: [number, number]; grows?: string }>('automata.json')
    expect(manifest.size).toEqual([seen.width, seen.height])
    expect(manifest.grows).toBeUndefined()
  })

  test('the world is wider and taller than any screen of the device matrix shows', () => {
    // The most a screen shows is the part always seen grown to the screen's shape: a tall phone (360 by 780) shows
    // 640 wide and 1387 tall; a long computer window (1680 by 720) shows 1494 wide.
    expect(world.width).toBeGreaterThan(1680 * (seen.height / 720))
    expect(world.height).toBeGreaterThan(780 * (seen.width / 360))
  })

  test('for 500 places of the square, the camera keeps it whole inside the part always seen', () => {
    const random = seeded(7)
    for (let one = 0; one < 500; one += 1) {
      const at = { x: random() * (world.width - squareSize), y: random() * (world.ground - squareSize) }
      const camera = cameraOf(at)
      const onScreen = { x: at.x - camera.x, y: at.y - camera.y }
      expect(onScreen.x).toBeGreaterThanOrEqual(0)
      expect(onScreen.y).toBeGreaterThanOrEqual(0)
      expect(onScreen.x + squareSize).toBeLessThanOrEqual(seen.width)
      expect(onScreen.y + squareSize).toBeLessThanOrEqual(seen.height)
    }
  })

  test('the camera stops at the world\'s edges, so the part always seen never shows past them', () => {
    expect(cameraOf({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 })
    const far = cameraOf({ x: world.width - squareSize, y: world.height - squareSize })
    expect(far).toEqual({ x: world.width - seen.width, y: world.height - seen.height })
  })

  test('a falling square lands on the first top it crosses, and passes up through a platform from below', () => {
    const shelf = { x: 100, y: 500, width: 120 }
    expect(landingOn({ x: 120, before: 490, after: 506 }, [shelf])).toBe(500)
    expect(landingOn({ x: 120, before: 506, after: 520 }, [shelf])).toBeUndefined()
    expect(landingOn({ x: 300, before: 490, after: 506 }, [shelf])).toBeUndefined()
    const lower = { x: 100, y: 520, width: 120 }
    expect(landingOn({ x: 120, before: 490, after: 530 }, [lower, shelf])).toBe(500)
  })

  test('a jump from the ground lifts the feet by jumpRise and lands back on the ground; walking off a platform falls', () => {
    const body = { fallSpeed: 0, onGround: true }
    const at = { x: 120, y: world.ground - squareSize }
    let highest = at.y
    step(body, at, 0, () => true)
    for (let tick = 0; tick < 200 && !body.onGround; tick += 1) {
      step(body, at, 0, () => false)
      highest = Math.min(highest, at.y)
    }
    expect(body.onGround).toBe(true)
    expect(at.y).toBe(world.ground - squareSize)
    expect(world.ground - squareSize - highest).toBeCloseTo(jumpRise, 5)
    const shelf = platforms[0] as { x: number; y: number; width: number }
    const onShelf = { x: shelf.x + shelf.width - squareSize, y: shelf.y - squareSize }
    const standing = { fallSpeed: 0, onGround: true }
    for (let tick = 0; tick < 200 && (tick < 10 || !standing.onGround); tick += 1) step(standing, onShelf, 1, () => false)
    expect(onShelf.y).toBe(world.ground - squareSize)
  })

  test('every platform can be reached by a jump from the ground or another platform', () => {
    const surfaces = [{ x: 0, y: world.ground, width: world.width }, ...platforms]
    for (const platform of platforms) {
      const from = surfaces.filter((under) => {
        const rise = under.y - platform.y
        const gap = Math.max(under.x - (platform.x + platform.width), platform.x - (under.x + under.width), 0)
        return rise > 0 && rise <= jumpRise - squareSize / 2 && gap <= 160
      })
      expect(from.length, `the platform at ${platform.x}, ${platform.y}`).toBeGreaterThan(0)
    }
  })

  test('every star sits over a platform, and the flag stands on the ground at the far right', () => {
    for (const spot of starSpots)
      expect(platforms.some((platform) => spot.x >= platform.x && spot.x <= platform.x + platform.width && spot.y < platform.y)).toBe(true)
    expect(flag.x).toBeGreaterThan(world.width - 200)
    expect(flag.y + flag.height).toBe(world.ground)
  })

  test('it has a stick and two buttons, "jump" and "lines", each on keys and a pad', () => {
    type Action = { id: string; kind: string; keys: string[]; pad: string[] }
    const actions = file<{ actions: Action[] }>('config/controls.json').actions
    expect(actions.map((action) => `${action.id} ${action.kind}`)).toEqual(['move stick', 'jump button', 'lines button'])
    for (const action of actions) expect(action.keys.length * action.pad.length).toBeGreaterThan(0)
    expect(actions[2]).toMatchObject({ keys: ['KeyL'], pad: ['button:3'] })
  })

  test('its win card leads with "Watch the replay", shown only with a round kept', () => {
    type Item = { type: string; does?: string; when?: string; main?: boolean }
    const buttons = file<{ items: Item[] }>('screens/win.json').items.filter((item) => item.type === 'button')
    expect(buttons.map((one) => one.does)).toEqual(['watch-replay', 'new-game', 'main-menu'])
    expect(buttons[0]).toMatchObject({ main: true, when: 'has-replay' })
  })

  test('it lists the six languages, each with the same words as English', () => {
    const manifest = file<{ languages: string[] }>('automata.json')
    expect(manifest.languages).toEqual(['en', 'es', 'pt', 'ja', 'zh', 'ko'])
    expect(readdirSync(join(example, 'messages')).toSorted()).toEqual(manifest.languages.map((code) => `${code}.json`).toSorted())
    const english = Object.keys(wordsOf(example, 'en')).toSorted()
    for (const code of manifest.languages) expect(Object.keys(wordsOf(example, code)).toSorted()).toEqual(english)
  })

  test.each(['ja', 'zh', 'ko'])("every letter of its %s words is in the shell's letters file for it", (language) => {
    expect(missingLetters(wordsOf(example, language), lettersOf(language))).toEqual([])
  })
})
