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

async function walk(page: Page, target: number, method: Method) {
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
    await page.waitForFunction(({ target, direction }) =>
      ((window as unknown as Host).__automata.state().game.x - target) * direction >= -5, { direction, target }, { timeout: 8000 })
  } finally {
    if (finger) {
      await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await finger.detach()
    } else if (method === 'pad') await page.evaluate(() => Object.assign(navigator.getGamepads()[0]!.axes, { 0: 0 }))
    else await page.keyboard.up(key)
  }
}

async function play(page: Page, name: Example, method: Method) {
  if (method === 'pad') await connectPad(page)
  await startAt(page, 'play')
  const target = destinations[name]
  if (target) await walk(page, target, method)
  if (method === 'computer') {
    if (name === 'take-a-hit') await page.keyboard.press('j')
    else await page.keyboard.press('e')
  } else if (method === 'pad') {
    await page.evaluate(() => Object.assign(navigator.getGamepads()[0]!.buttons[0]!, { pressed: true, value: 1 }))
  } else await page.locator('.pad.button.main').tap()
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
  if (method !== 'computer') return
  const box = await boxOf(page.locator('[data-automata="box"]'), 'game')
  const click = () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: 'right' })
  if (name === 'take-a-hit') {
    await page.locator('.temporary.good').waitFor()
    const until = (await read(page)).tick + 60
    await page.waitForFunction(tick => (window as unknown as Host).__automata.state().tick >= tick, until)
    await click()
    await page.locator('.temporary.bad').waitFor({ timeout: 4000 })
  } else if (name === 'find-the-way') {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: 'middle' })
    await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.map === 'graph')
    await click()
    await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.blockers.closed.gate)
  } else if (name === 'signs-and-fair-play') {
    await page.locator('.pausebtn').click()
    await reaches(page, 'pause')
    await choose(page, 'Resume')
    await page.locator('.resume-count').waitFor()
    const frozen = (await read(page)).tick
    await page.locator('.resume-count').filter({ hasText: '1' }).waitFor()
    assert.equal((await read(page)).tick, frozen)
    await page.locator('.resume-count').waitFor({ state: 'hidden' })
  } else if (name === 'a-day-in-town') {
    await click()
    await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.goal === 'festival')
  } else {
    await walk(page, 565, method)
    await click()
    await page.waitForFunction(() => {
      const { levels } = (window as unknown as Host).__automata.state().game
      return levels.now === 'exit' && !levels.change
    })
    await page.keyboard.down('d')
    await reaches(page, 'win')
    await page.keyboard.up('d')
    await page.locator('.credit').first().waitFor()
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
      if (count < 3) await page.waitForFunction(() => (window as unknown as Host).__automata.state().game.x === 130)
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
