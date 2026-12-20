import { strict as assert } from 'node:assert'
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { pressToTry } from '../../ready.ts'
import { choose, reaches, startAt } from '../../screen.ts'
import { boxOf } from '../../layout.ts'

const destinations = {
  'take-a-hit': null,
  'checkpoints-and-doors': 130,
  'signs-and-fair-play': 550,
  'a-day-in-town': 356,
  'find-the-way': null,
}
type Example = keyof typeof destinations
type Method = 'phone' | 'tablet' | 'computer' | 'pad'
type Snapshot = {
  tick: number
  outcome: string | null
  game: {
    x: number
    life: { respawn: { position2D: { x: number } }; deaths: number; health: { now: number } }
    levels: { now: string; change: unknown }
    gems: string
    opened: number
    goal: string
    blockers: { closed: { gate: boolean } }
    map: string
  }
}
type Host = Window & { __automata: { state(): Snapshot } }
const read = (page: Page) => page.evaluate(() => (window as unknown as Host).__automata.state())

async function connectPad(page: Page) {
  await page.addInitScript(() => {
    const pad = {
      id: 'standard pad', mapping: 'standard', index: 0, connected: true, timestamp: 0,
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad, null, null, null] })
  })
  await page.reload()
  await pressToTry(page)
}

export async function walk(page: Page, target: number, method: Method, tolerance = 5) {
  const direction = Math.sign(target - (await read(page)).game.x)
  const key = direction > 0 ? 'd' : 'a'
  const finger = method === 'phone' || method === 'tablet' ? await page.context().newCDPSession(page) : null
  if (finger) {
    const stick = await boxOf(page.locator('.pad.stick'), 'stick')
    const x = stick.x + stick.width * (0.5 + 0.45 * direction)
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: stick.y + stick.height / 2 }] })
  } else if (method === 'pad') {
    await page.evaluate(value => Object.assign(navigator.getGamepads()[0]!.axes, { 0: value }), direction)
  } else await page.keyboard.down(key)
  try {
    await page.waitForFunction(({ target, direction, tolerance }) =>
      ((window as unknown as Host).__automata.state().game.x - target) * direction >= -tolerance, { direction, target, tolerance }, { timeout: 8000 })
  } finally {
    if (finger) {
      await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await finger.detach()
    } else if (method === 'pad') await page.evaluate(() => Object.assign(navigator.getGamepads()[0]!.axes, { 0: 0 }))
    else await page.keyboard.up(key)
  }
}

async function pressPad(page: Page, index: number) {
  await page.evaluate(async button => {
    const target = navigator.getGamepads()[0]!.buttons[button]!
    const frame = () => new Promise(requestAnimationFrame)
    Object.assign(target, { pressed: true, value: 1 })
    await frame()
    await frame()
    Object.assign(target, { pressed: false, value: 0 })
    await frame()
  }, index)
}

async function finish(page: Page, method: Method) {
  await walk(page, 575, method, 0)
  await reaches(page, 'credits')
  await page.locator('.credit').first().waitFor()
  if (method === 'phone') await choose(page, /Back/)
  if (method === 'computer') await page.keyboard.press('Escape')
  if (method === 'pad') await pressPad(page, 1)
  // Let the tablet roll to the end so the shell sends done.
  await reaches(page, 'win', 35_000)
  await page.getByRole('button', { name: 'Play again' }).waitFor()
  if (method === 'pad') await pressPad(page, 0)
  else if (method === 'computer') await page.keyboard.press('Enter')
  else await choose(page, 'Play again')
  await reaches(page, 'play')
  const { game, outcome } = await read(page)
  assert.equal(outcome, null)
  assert.equal(game.levels.now, 'hall')
  assert.equal(game.x, 235)
  assert.equal(game.life.respawn.position2D.x, 235)
}

async function play(page: Page, name: Example, method: Method) {
  if (method === 'pad') await connectPad(page)
  await startAt(page, 'play')
  const target = destinations[name]
  // Release the stick on entering the bakery's 46-unit reach. Touch-up can arrive several ticks later.
  const approachingBaker = name === 'a-day-in-town' && (method === 'phone' || method === 'tablet')
  if (target) await walk(page, target, method, approachingBaker ? 46 : undefined)
  if (name === 'a-day-in-town') await page.locator('.act.lit').filter({ hasText: 'Buy bread' }).waitFor()
  if (method === 'computer') {
    if (name === 'take-a-hit') await page.keyboard.press('j')
    else await page.keyboard.press('e')
  } else if (method === 'pad') await pressPad(page, 0)
  else await page.locator(name === 'find-the-way' ? '.act.lit' : '.pad.button.main').tap()
  await page.waitForFunction(name => {
    const { game } = (window as unknown as Host).__automata.state()
    switch (name) {
      case 'take-a-hit': return game.life.health.now === 3
      case 'checkpoints-and-doors': return game.life.respawn.position2D.x === 130
      case 'signs-and-fair-play': return game.gems === '3/3' && game.opened !== 0
      case 'a-day-in-town': return game.goal === 'help'
      case 'find-the-way': return !game.blockers.closed.gate
    }
  }, name, { timeout: 5000 })
  const box = await boxOf(page.locator('[data-automata="box"]'), 'game')
  async function action(button: 'use' | 'big' | 'map') {
    if (method === 'pad') return pressPad(page, { use: 0, big: 1, map: 3 }[button])
    if (method === 'computer') {
      return page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: button === 'map' ? 'middle' : 'right' })
    }
    if (name === 'find-the-way') await page.locator(button === 'map' ? '.pad.button' : '.act.lit').tap()
    else await page.locator(button === 'use' ? '.pad.button.main' : '.pad.button:not(.main)').tap()
  }
  if (name === 'take-a-hit') {
    await page.locator('.temporary.good').waitFor()
    const waitForSafetyToEnd = async () => {
      const until = (await read(page)).tick + 60
      await page.waitForFunction(tick => (window as unknown as Host).__automata.state().tick >= tick, until)
    }
    await waitForSafetyToEnd()
    await action('big')
    await page.locator('.temporary.bad').waitFor({ timeout: 4000 })
    if (method === 'computer') {
      await waitForSafetyToEnd()
      await page.keyboard.press('k')
      await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.life.health.now === 0)
    }
  } else if (name === 'find-the-way') {
    await action('map')
    await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.map === 'graph')
    await page.locator('.hud .map b').filter({ hasText: /^Graph$/ }).waitFor()
    await action('use')
    await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.blockers.closed.gate)
    if (method === 'computer') {
      await page.keyboard.press('m')
      await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.map === 'grid')
    }
  } else if (name === 'signs-and-fair-play') {
    if (method === 'pad') await pressPad(page, 9)
    else if (method === 'computer') await page.locator('.pausebtn').click()
    else await page.locator('.pausebtn').tap()
    await reaches(page, 'pause')
    if (method === 'pad') await pressPad(page, 9)
    else await choose(page, 'Resume')
    await page.locator('.resume-count').waitFor()
    const frozen = (await read(page)).tick
    await page.locator('.resume-count').filter({ hasText: '1' }).waitFor()
    assert.equal((await read(page)).tick, frozen)
    await page.locator('.resume-count').waitFor({ state: 'hidden' })
  } else if (name === 'a-day-in-town') {
    await page.locator('.hud .goal b').filter({ hasText: /^Help baker here, or miller left$/ }).waitFor()
    await page.locator('.act.lit').filter({ hasText: 'Help baker' }).waitFor()
    await page.locator('.goal.confirmation').filter({ hasText: 'Bought bread!' }).waitFor()
    // E and right-click both mean Use. Its rising edge needs one released tick between presses.
    const firstUse = (await read(page)).tick
    await page.waitForFunction(tick => (window as unknown as Host).__automata.state().tick > tick, firstUse)
    await action('use')
    await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.goal === 'festival')
    await page.locator('.act.lit').filter({ hasText: 'Talk' }).waitFor()
    await walk(page, 555, method, 38)
    await page.locator('.act.lit').filter({ hasText: 'Join festival' }).waitFor()
    await action('use')
    await page.locator('.goal.confirmation').filter({ hasText: 'Finished!' }).waitFor()
    assert.equal((await read(page)).game.goal, 'finished')
  } else {
    await walk(page, 565, method)
    await action('use')
    await page.waitForFunction(() => {
      const { levels } = (window as unknown as Host).__automata.state().game
      return levels.now === 'exit' && !levels.change
    })
    await finish(page, method)
  }
}

const methods: Method[] = ['phone', 'tablet', 'computer', 'pad']
export const cases: Case[] = (Object.keys(destinations) as Example[]).flatMap(name => methods.map((method): Case => ({
  id: `core/${name}-${method}`, kind: 'page', slice: 'core', game: `examples/core-${name}`,
  profile: method === 'pad' ? 'computer' : method,
  check: `Play ${name} with ${method === 'computer' ? 'keys and mouse' : method === 'pad' ? 'a standard pad' : 'touch'} and verify the result.`,
  run: page => play(page, name, method),
})))

cases.push({
  id: 'core/checkpoints-and-doors-retry', kind: 'page', slice: 'core',
  game: 'examples/core-checkpoints-and-doors', profile: 'computer',
  check: 'Three deaths lead to Lose. Retry restores the lamp Autosave with all three deaths.',
  async run(page) {
    await startAt(page, 'play')
    await walk(page, 130, 'computer')
    await page.keyboard.press('e')
    await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.life.respawn.position2D.x === 130)
    for (let count = 1; count <= 3; count++) {
      await walk(page, 380, 'computer')
      await page.keyboard.press('e')
      await page.waitForFunction(expected => {
        const { life } = (window as unknown as Host).__automata.state().game
        return life.deaths === expected && life.health.now === 0
      }, count, { timeout: 5000 })
      if (count < 3) await page.waitForFunction(() => {
        const { game } = (window as unknown as Host).__automata.state()
        return game.x === 130 && !game.levels.change
      })
    }
    await reaches(page, 'lose')
    await page.getByText('Deaths: 3', { exact: true }).waitFor({ timeout: 5000 })
    await choose(page, 'Try again')
    await reaches(page, 'play')
    const { game } = await read(page)
    assert.equal(game.x, 130)
    assert.equal(game.life.deaths, 3)
  },
})
