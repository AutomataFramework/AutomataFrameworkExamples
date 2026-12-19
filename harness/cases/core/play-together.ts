// Step 10b-l, L8 and L18. Feed the browser four gamepads and read the figures from the built game's snapshot.
import { strict as assert } from 'node:assert'
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { pressToTry } from '../../ready.ts'
import { choose, looksApart, reaches, startAt } from '../../screen.ts'

type Figure = { flyer?: { place: number }; position2D: { x: number; y: number } }
type Snapshot = { players: { id: number }[]; entities: Figure[]; game: { scores: number[] } }
type GameWindow = Window & { __automata: { state(): Snapshot } }

async function read(page: Page) {
  return page.evaluate(() => {
    const state = (window as unknown as GameWindow).__automata.state()
    const figures = state.entities.flatMap(({ flyer, position2D }) => flyer ? [{ place: flyer.place, ...position2D }] : [])
    return { players: state.players.map(({ id }) => id), figures: figures.sort((a, b) => a.place - b.place), scores: state.game.scores }
  })
}

async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
    await Promise.allSettled(document.getAnimations().map((animation) => animation.finished))
    await document.fonts.ready
  })
}

async function pad(page: Page, index: number, action: 'press' | 'release' | 'left' | 'right' | 'stop' = 'press'): Promise<void> {
  await page.evaluate(async ([number, change]) => {
    const device = navigator.getGamepads()[number]!
    if (change === 'press' || change === 'release')
      Object.assign(device.buttons[0]!, { pressed: change === 'press', value: Number(change === 'press') })
    else Object.assign(device.axes, { 0: change === 'stop' ? 0 : change === 'left' ? -1 : 1 })
    for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame)
  }, [index, action] as const)
  if (action === 'press') await pad(page, index, 'release')
}

async function touchPlace(page: Page): Promise<void> {
  const place = page.locator('.place').nth(1)
  await place.tap()
  await place.locator('.device').filter({ hasText: 'Touch' }).waitFor()
  await place.tap()
  await place.locator('.pill.on').waitFor()
  const box = await place.boundingBox()
  assert(box)
  const touch = await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  })
  await place.locator('.rails').waitFor()
  await page.locator('.place.open').nth(2).waitFor()
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await touch.detach()
}

async function moveOnly(page: Page, place: number): Promise<void> {
  const before = await read(page)
  if (place === 0) await page.keyboard.down('ArrowRight')
  else await pad(page, place - 1, place === 1 ? 'left' : 'right')
  // A software renderer may take longer than the two looks to run the ticks to the star.
  const [[first, later]] = await Promise.all([
    looksApart(page, () => read(page)),
    place === 0 && page.locator('.popup').filter({ hasText: /Player 1\s*got the star!/ }).waitFor(),
  ])
  if (place === 0) await page.keyboard.up('ArrowRight')
  else await pad(page, place - 1, 'stop')
  assert(later.at - first.at >= 3000)
  for (const figure of before.figures) {
    const early = first.seen.figures[figure.place]!
    const late = later.seen.figures[figure.place]!
    if (place === figure.place) {
      const direction = place === 1 ? -1 : 1
      assert((early.x - figure.x) * direction > 0 && (late.x - early.x) * direction > 0, 'The flyer should keep moving')
    } else {
      assert.deepEqual(early, figure)
      assert.deepEqual(late, figure)
    }
  }
  if (place === 0) {
    assert.deepEqual((await read(page)).scores, [1, 0, 0, 0])
    assert.deepEqual(await page.locator('.hud .chip b').allTextContents(), ['1', '0', '0'])
  }
}

async function play(page: Page, phone: boolean): Promise<void> {
  await page.addInitScript(() => {
    const pads = Array.from({ length: 4 }, (_, index) => ({
      index, connected: true, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
    }))
    Object.defineProperty(navigator, 'getGamepads', { value: () => pads })
  })
  await page.reload()
  await pressToTry(page)
  await startAt(page, 'menu')
  await page.getByRole('button', { name: 'Multiplayer' }).click()
  await page.locator('.join').waitFor()
  await settle(page)
  if (phone) await touchPlace(page)
  await pad(page, 0)
  await pad(page, 1)
  await page.keyboard.press('Space')
  await pad(page, 0)
  await pad(page, 1)
  await page.locator('.join .count').filter({ hasText: 'Starting' }).waitFor()
  await reaches(page, 'play')
  await settle(page)
  assert.deepEqual((await read(page)).figures.map(({ place }) => place), [0, 1, 2])
  await moveOnly(page, 0)
  await moveOnly(page, 1)
  await moveOnly(page, 2)
  await page.keyboard.press('Escape')
  await reaches(page, 'pause')
  await choose(page, 'Settings')
  await choose(page, 'Controls')
  await settle(page)
  const controls = page.locator('.personal .heading')
  assert.equal(await controls.count(), 3)
  await controls.nth(1).click()
  await page.locator('.personal .bind').filter({ hasText: 'Move' }).getByText('Left stick').waitFor()
  await page.keyboard.press('Escape')
  await reaches(page, 'settings')
  await page.keyboard.press('Escape')
  await reaches(page, 'pause')
  await page.locator('.players').click()
  await page.locator('.join .resume').waitFor()
  await settle(page)
  await pad(page, 2)
  await page.locator('.place .mark').nth(3).waitFor()
  await page.keyboard.down('Space')
  await page.locator('.place.open').waitFor()
  await page.keyboard.up('Space')
  await page.locator('.resume').click()
  await reaches(page, 'play')
  await settle(page)
  const resumed = await read(page)
  assert.deepEqual(resumed.players, [1, 2, 3])
  assert.deepEqual(resumed.figures.map(({ place }) => place), resumed.players)
  const names = await page.locator('.hud .mark').allTextContents()
  assert.deepEqual(names.map((name) => name.trim()), ['Player 2', 'Player 3', 'Player 4'])

  // The returning player takes the open place and its point, without renumbering anyone else.
  await page.keyboard.press('Escape')
  await page.locator('.players').click()
  await page.locator('.join .resume').waitFor()
  await settle(page)
  await page.keyboard.press('Space')
  await page.locator('.join .place.open').waitFor({ state: 'hidden' })
  await page.locator('.resume').click()
  await reaches(page, 'play')
  await settle(page)
  const rejoined = await read(page)
  assert.deepEqual(rejoined.figures.map(({ place }) => place), [0, 1, 2, 3])
  assert.equal(rejoined.scores[0], 1)
  assert.deepEqual(await page.locator('.hud .chip b').allTextContents(), rejoined.scores.map(String))
}

export const cases: Case[] = (['phone', 'tablet', 'computer'] as const).map((profile) => ({
  id: `core/play-together-${profile}`, slice: 'core', kind: 'page', game: 'examples/core-play-together', profile,
  check: 'Join, ready up, race for a star, check each player’s controls and change places from pause.',
  run: (page) => play(page, profile === 'phone'),
}))
