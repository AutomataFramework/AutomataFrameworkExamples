import assert from 'node:assert/strict'
import test from 'node:test'
import { createRun } from './street.ts'
import { display, impacts, camera, shade, silhouette } from './effects.ts'

test('camera is stationary before the cue and has no path through the fight', () => {
  const free = { shot: 'wide', eye: [0, 0, -1], target: [0, 0, 0], distance: 16.2 }
  const late = camera(free, 660)
  assert.deepEqual(late, camera(free, 630))
  assert.deepEqual(late, camera({ ...free, shot: 'return' }, 630))
  assert.deepEqual(late, camera({ ...free, eye: [9, 8, 7] }, 900))
  assert.deepEqual(camera({ ...free, shot: 'insert' }, 372).eye, free.eye)
})

test('impact accents are local, fade out, and are disabled by reduced motion', () => {
  const run = createRun(78)
  run.bursts.push({ id: 1, x: -5, z: 1, yaw: .9, heavy: true, tick: 0 })
  run.tick = 8
  const flash = impacts(run, false)
  assert.ok(flash.radii.length >= 10 && flash.radii.length <= 100)
  assert.equal(flash.positions.length, flash.radii.length * 3)
  assert.equal(flash.colors.length, flash.radii.length * 4)
  assert.ok(flash.positions.every(Number.isFinite))
  assert.equal(impacts(run, true).radii.length, 0)
  run.tick = 50
  assert.equal(impacts(run, false).radii.length, 0)
})

test('a toppled display leaves physical splats at rest', () => {
  const run = createRun(2)
  const intact = display(run)
  run.changes.push({ id: 'street-display', part: 'display', tick: 0, seed: 88 })
  run.tick = 90
  const settled = display(run)
  assert.notDeepEqual(settled.positions, intact.positions)
  run.tick = 600
  assert.deepEqual(display(run), settled)
})

test('the train shade preserves the palette and skips the reduced-motion view', () => {
  const palette = [0x2e222f, 0x625565, 0x7f708a, 0x9babb2, 0xc7dcd0, 0xffffff]
  const surface = new Uint8ClampedArray(200 * 100 * 4).fill(255)
  const original = surface.slice()
  shade(surface, 200, 31, palette, true)
  assert.deepEqual(surface, original)
  shade(surface, 200, 31, palette, false)
  assert.notDeepEqual(surface, original)
  for (let pixel = 0; pixel < surface.length; pixel += 4) {
    const color = (surface[pixel]! << 16) | (surface[pixel + 1]! << 8) | surface[pixel + 2]!
    assert.ok(palette.includes(color))
  }
})

test('a one pixel silhouette follows only the leads and skips a lone hole in the sleeve', () => {
  const width = 9
  const owner = new Int32Array(width * width)
  for (let y = 2; y <= 6; y++) owner.fill(1, width * y + 2, width * y + 7)
  owner[4 * width + 4] = 0
  const data = new Uint8ClampedArray(owner.length * 4).fill(255)
  silhouette(data, owner, width, 1, 0x2e222f)
  const pixel = (x: number, y: number) => data[4 * (x + width * y)]
  assert.equal(pixel(2, 3), 0x2e)
  assert.equal(pixel(1, 3), 255)
  assert.equal(pixel(3, 4), 255)
  assert.equal(pixel(5, 4), 255)
  assert.equal(pixel(6, 6), 0x2e)
})

test('selective focus reduces contrast in the cached plate and stays within the supplied palette', async () => {
  const { focusPlate } = await import('./effects.ts')
  const palette = [0,0x22223f,0x4d4e73,0x7f708a,0xc7dcd0,0xffffff]
  const pixels = new Uint8ClampedArray(13 * 8 * 4).fill(255)
  for (let i=0;i<pixels.length;i+=8) pixels.fill(0,i,i+3)
  focusPlate(pixels,13,palette)
  for(let i=0;i<pixels.length;i+=4) {
    const color = pixels[i]! << 16 | pixels[i+1]! << 8 | pixels[i+2]!
    assert.ok(palette.includes(color) && color !== 0 && color !== 0xffffff)
    assert.equal(pixels[i+3],255)
  }
})
