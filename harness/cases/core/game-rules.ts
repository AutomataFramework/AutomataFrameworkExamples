// The room has one action. Walk there on the actual canvas and use the button, its hint or E.
// The optional captures use CSS pixels so their dimensions match the device boards.
import { strict as assert } from 'node:assert'
import { join } from 'node:path'
import type { RuleMemory } from '@automataframework/core'
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { boxOf, meet, whole } from '../../layout.ts'
import { pressToTry } from '../../ready.ts'
import { choose, looksApart, newGame, reaches, startAt, touchScreen } from '../../screen.ts'

type Shell = {
  state(): { tick: number; entities: { position2D: { x: number } }[]; game: { rules: RuleMemory; lastRule: string } }
  debug: { at(label: string): { x: number; y: number } | undefined; rules(): string[] }
}
type GameWindow = Window & { __automata: Shell }
const state = (page: Page) => page.evaluate(() => (window as unknown as GameWindow).__automata.state())
const until = async (page: Page, tick: number) => {
  await page.waitForFunction((target) => (window as unknown as GameWindow).__automata.state().tick >= target, tick)
}

async function capture(page: Page, name: string, rings: number[] = []): Promise<void> {
  const directory = process.env['GAME_RULES_SHOTS']
  if (!directory && !rings.length) return
  const path = directory ? join(directory, name + '.png') : undefined
  const picture = await page.screenshot({ ...(path && { path }), scale: 'css' })
  if (!rings.length) return
  // Sample the right edge of each ring in the actual frame, outside the bell and the marker.
  const visible = await page.evaluate(async ({ source, rings }) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + source
    await image.decode()
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
    const pen = canvas.getContext('2d')
    if (!pen) throw new Error('Cannot read the captured frame.')
    pen.drawImage(image, 0, 0)
    const height = image.height - 52 - 64
    const scale = Math.min(image.width / 640, height / 360)
    const y = Math.round(52 + height / 2 + 26 * scale)
    return rings.map((radius) => {
      const x = Math.round(image.width / 2 + (radius - 20) * scale)
      const pixels = pen.getImageData(x - 3, y - 3, 7, 7).data
      return pixels.some((red, index) => index % 4 === 0 && red > 225 &&
        (pixels[index + 1] ?? 0) > 180 && (pixels[index + 2] ?? 255) < 135)
    })
  }, { source: picture.toString('base64'), rings })
  assert(visible.every(Boolean), `Missing gold ring in ${name}: ${visible}`)
}

async function walk(page: Page, centre: number): Promise<void> {
  const box = await boxOf(page.locator('[data-automata="box"]'), 'game')
  const scale = Math.min(box.width / 640, box.height / 360)
  const x = box.x + box.width / 2 + (centre - 320) * scale
  const y = box.y + box.height / 2 + 60 * scale
  const finger = await touchScreen(page) ? await page.context().newCDPSession(page) : null
  if (finger) await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  else {
    await page.mouse.move(x, y)
    await page.mouse.down()
  }
  try {
    await page.waitForFunction((goal) => {
      const square = (window as unknown as GameWindow).__automata.state().entities[0]
      return square && Math.abs(square.position2D.x + 17 - goal) < 3
    }, centre, { timeout: 10_000 })
  } finally {
    if (finger) {
      await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await finger.detach()
    } else await page.mouse.up()
  }
}

async function use(page: Page, winner: string): Promise<void> {
  if (await touchScreen(page)) await page.locator('.touch .pad.button').tap()
  else await page.keyboard.press('e')
  await page.locator('.slot.top-left .text b').filter({ hasText: winner }).waitFor({ timeout: 5000 })
  assert.equal((await state(page)).game.lastRule, winner)
}

async function layout(page: Page, width: number, height: number, spanish = false): Promise<void> {
  const game = await boxOf(page.locator('[data-automata="box"]'), 'game')
  const strip = await boxOf(page.locator('.automata-controls-banner'), 'strip')
  assert.deepEqual(game, { x: 0, y: 52, width, height: height - 52 - (width < 720 ? 96 : 64) })
  assert.equal(strip.y + strip.height, height)
  assert.equal(strip.y, game.y + game.height)
  const touch = await touchScreen(page)
  const selectors = ['.chip.count', '.top-left .text', '.top-right .text', '.pausebtn', '.marker.lit', '.act.lit']
  if (touch) selectors.push('.pad.stick', '.pad.button')
  else assert.equal(await page.locator('.pad:visible').count(), 0)
  const boxes = await Promise.all(selectors.map((selector) => boxOf(page.locator(selector), selector)))
  for (const [index, part] of boxes.entries()) {
    assert(whole(part, game), `${selectors[index]} clipped at ${width} by ${height}`)
    for (const other of boxes.slice(index + 1)) assert(!meet(part, other), JSON.stringify([part, other]))
  }
  const [key, rule, chimes, pause, marker, action, stick, button] = boxes
  assert(key && rule && chimes && pause && marker && action)
  const close = (actual: number, target: number) => assert(Math.abs(actual - target) <= 8, `${actual} is too far from ${target}`)
  const size = spanish ? 22.1 : width >= 1200 ? 22 : width >= 900 ? 21 : 17
  // Measure the board's system font on this machine. The same label has different widths on Linux and macOS.
  const expectedWidth = await page.evaluate(({ size, label, winner }) => {
    const pen = document.createElement('canvas').getContext('2d')
    if (!pen) throw new Error('Cannot measure the rule label.')
    pen.font = `600 ${size}px system-ui, sans-serif`
    const title = pen.measureText(label).width
    pen.font = `700 ${size}px system-ui, sans-serif`
    return title + pen.measureText(winner).width + 1.9 * size // two .75em ends and the .4em gap
  }, { size, label: spanish ? 'Última regla' : 'Last rule', winner: (await state(page)).game.lastRule })
  close(rule.width, expectedWidth)
  close(key.x, 0.7 * size)
  close(key.y - game.y, 0.7 * size)
  const row = game.height <= 260
  close(rule.x, row ? key.x + key.width + 0.4 * size : key.x)
  close(rule.y, row ? key.y : key.y + key.height + 0.4 * size)
  close(rule.height, 2.2 * size)
  // The rule below the key can come within 8 px of Chimes on a narrow phone.
  const crowded = !row && rule.y - key.y - chimes.height < 8 && rule.x + rule.width + 8 > pause.x - 8 - chimes.width
  close(chimes.y, crowded ? pause.y + pause.height + 8 : key.y)
  close(pause.x, width - 48 - 0.7 * size)
  close(rule.y + rule.height - game.y, (row ? 2.9 : 5.5) * size)
  if (crowded) {
    close(chimes.x, rule.x + rule.width + 8)
    assert(chimes.x >= rule.x + rule.width + 8 && chimes.y >= pause.y + pause.height + 8)
  } else {
    close(chimes.x + chimes.width, width - 48 - 1.2 * size)
    assert(chimes.x > key.x + key.width && pause.x > chimes.x + chimes.width)
  }
  const scale = Math.min(width / 640, game.height / 360)
  const gate = width === 820
  close(marker.x + marker.width / 2, width / 2 + (gate ? 190 : -20) * scale)
  close(marker.y + marker.height / 2, game.y + game.height / 2 - (gate ? 20 : 8) * scale)
  if (touch) {
    assert(stick && button)
    assert(stick.y > rule.y + rule.height && button.y > pause.y + pause.height)
    const short = width === 640
    close(stick.width, short ? 78 : 104)
    close(stick.x + stick.width / 2, short ? 66 : 76)
    close(strip.y - stick.y - stick.height / 2, short ? 64 : 76)
    close(button.width, 80)
    close(width - button.x - button.width / 2, short ? 80 : 62)
    close(strip.y - button.y - button.height / 2, short ? 80 : 62)
    if (height > width) {
      close(button.y - action.y - action.height, 12)
      close(width - action.x - action.width, 8)
    } else {
      close(button.x - action.x - action.width, 8)
      close(strip.y - action.y - action.height, 8)
    }
  } else {
    close(width - action.x - action.width, 12)
    close(strip.y - action.y - action.height, 12)
    assert.equal(await page.locator('.act.lit .face').innerText(), 'E')
  }
}

async function openGate(page: Page): Promise<void> {
  await walk(page, 120)
  await use(page, 'take-key')
  assert.equal((await state(page)).game.rules.items['key'], 1)
  await walk(page, 253)
  await use(page, 'bell-chime')
  const first = await state(page)
  assert.equal(first.game.rules.qualities['chimes'], 1)
  await walk(page, 435)
  await use(page, 'open-gate')
  assert.equal((await state(page)).game.rules.qualities['gateOpen'], true)
}

async function phone(page: Page, spanish: boolean): Promise<void> {
  await page.setViewportSize({ width: 360, height: 640 })
  if (spanish) {
    await page.evaluate(() => localStorage.setItem('automata:game-rules:settings',
      JSON.stringify({ language: 'es', languagePicked: true, textSize: 2 })))
    await page.reload()
    await pressToTry(page)
    await startAt(page, 'menu')
    await choose(page, 'Juego nuevo')
    await reaches(page, 'play')
  } else await newGame(page)
  await openGate(page)
  await walk(page, 253)
  await layout(page, 360, 640, spanish)
  assert.match(await page.locator('.top-left .text').innerText(), spanish ? /Última regla/ : /Last rule/)
  assert.match(await page.locator('.top-right .text').innerText(), spanish ? /Campanadas\s*1/ : /Chimes\s*1/)
  await capture(page, spanish ? 'phone-es-bigger' : 'phone-en')
  if (spanish) return
  await page.setViewportSize({ width: 640, height: 360 })
  await until(page, (await state(page)).tick + 8)
  await page.locator('.pad.stick').tap()
  await layout(page, 640, 360)
  await capture(page, 'phone-sideways-touch')
}

async function tablet(page: Page): Promise<void> {
  await newGame(page)
  await use(page, 'locked-gate')
  await page.getByText('Locked', { exact: true }).waitFor()
  await page.locator('.popup button').tap()
  await layout(page, 820, 1180)
  await capture(page, 'tablet-upright')
  await page.setViewportSize({ width: 1024, height: 768 })
  await until(page, (await state(page)).tick + 8)
  await walk(page, 120)
  await use(page, 'take-key')
  await walk(page, 253)
  await use(page, 'bell-chime')
  const before = await state(page)
  const fired = before.game.rules.fired['bell-chime']
  assert(fired !== undefined)
  await page.locator('.act.lit').tap()
  await until(page, fired + 76)
  const cooling = await state(page)
  assert(cooling.tick < fired + 180)
  assert.deepEqual(cooling.game, before.game)
  await capture(page, 'tablet-sideways', [34])
  await layout(page, 1024, 768)
  await until(page, fired + 180)
  await page.locator('.act.lit').tap()
  await until(page, (await state(page)).tick + 6)
  assert.equal((await state(page)).game.rules.qualities['chimes'], 2)
}

async function keyboard(page: Page): Promise<void> {
  await page.setViewportSize({ width: 640, height: 360 })
  await newGame(page)
  await page.keyboard.down('ArrowLeft')
  await page.locator('.act[aria-label="Take"]').waitFor()
  await page.keyboard.up('ArrowLeft')
  await use(page, 'take-key')
  await walk(page, 253)
  await page.locator('.act.lit').click()
  await page.getByText('bell-chime', { exact: true }).waitFor()
  await walk(page, 435)
  await use(page, 'open-gate')
  await walk(page, 253)
  await layout(page, 640, 360)
  await capture(page, 'phone-sideways-keyboard')
}

async function saveAndLoad(page: Page): Promise<void> {
  const slot = page.locator('button.item.save').filter({ hasText: /^\s*Save 1\b/ })
  await newGame(page)
  await openGate(page)
  await page.keyboard.press('Escape')
  await reaches(page, 'pause')
  const saved = await state(page)
  assert.equal(saved.game.lastRule, 'open-gate')
  await choose(page, 'Save')
  await reaches(page, 'save')
  await slot.click()
  await slot.filter({ hasNotText: 'Empty' }).waitFor()
  await page.reload()
  await pressToTry(page)
  await newGame(page)
  await use(page, 'locked-gate')
  await page.keyboard.press('Escape')
  await reaches(page, 'pause')
  await choose(page, 'Load')
  await reaches(page, 'saves')
  await slot.click()
  await page.getByRole('heading', { name: 'Load Save 1?' }).waitFor()
  await choose(page, 'Load')
  await reaches(page, 'play')
  assert.deepEqual((await state(page)).game, saved.game)
  // The key still passes the gate's checks. Only the saved firing tick prevents a second open.
  await page.locator('.act[aria-label="Open"]').waitFor()
  await page.keyboard.press('e')
  await until(page, (await state(page)).tick + 6)
  assert.deepEqual((await state(page)).game.rules.fired, saved.game.rules.fired)
  await walk(page, 253)
  await use(page, 'bell-celebrate')
  assert.equal((await state(page)).game.rules.qualities['chimes'], 2)
}

async function debug(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(page.url() + '?debug')
  await pressToTry(page)
  await newGame(page)
  await use(page, 'locked-gate')
  await page.locator('.popup button').click()
  await openGate(page)
  await walk(page, 253)
  await page.locator('.automata-debug button').click()
  await page.waitForFunction(() => (window as unknown as GameWindow).__automata.debug.at('Rules'))
  const tab = await page.evaluate(() => (window as unknown as GameWindow).__automata.debug.at('Rules'))
  assert(tab)
  // ImGui samples pointer state once per frame.
  await page.mouse.move(tab.x, tab.y)
  await until(page, (await state(page)).tick + 3)
  await page.mouse.down()
  await until(page, (await state(page)).tick + 3)
  await page.mouse.up()
  await page.waitForFunction(() => (window as unknown as GameWindow).__automata.debug.rules().length === 4)
  const frame = await boxOf(page.locator('.automata-debug'), 'Debug')
  assert.equal(frame.width, 420)
  assert.equal(frame.height, 420)
  assert(Math.abs(frame.y - 181.8) <= 8 && Math.abs(frame.x - 15.4) <= 8)
  const chime = (await state(page)).game.rules.fired['bell-chime']
  assert(chime !== undefined)
  await until(page, chime + 180)
  await use(page, 'bell-celebrate')
  const burst = (await state(page)).game.rules.fired['bell-celebrate']
  assert(burst !== undefined)
  await until(page, burst + 15)
  await capture(page, 'computer-rules', [44, 66])
  await layout(page, 1280, 720)
  const { rules } = (await state(page)).game
  assert.equal(rules.qualities['chimes'], 2)
  const rows = await page.evaluate(() => (window as unknown as GameWindow).__automata.debug.rules())
  const winners = ['bell-celebrate', 'open-gate', 'bell-chime', 'take-key', 'locked-gate']
  assert.deepEqual(rows, winners.map((id) => `tick ${rules.fired[id]}  ${id}  (use)`))
}

async function gamepad(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const pad = {
      id: 'standard pad', mapping: 'standard', index: 0, connected: true, timestamp: 0,
      axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad, null, null, null] })
  })
  await page.reload()
  await pressToTry(page)
  await newGame(page)
  const [start, end] = await looksApart(page, () => state(page), {
    between: async () => {
      await page.evaluate(() => Object.assign(navigator.getGamepads()[0]?.axes ?? {}, { 0: -1 }))
      await page.locator('.act[aria-label="Ring"]').waitFor()
      await page.evaluate(() => {
        const pad = navigator.getGamepads()[0]
        Object.assign(pad?.axes ?? {}, { 0: 0 })
        Object.assign(pad?.buttons[0] ?? {}, { pressed: true, value: 1 })
      })
    },
  })
  assert(start.seen.game.lastRule === '' && end.seen.game.lastRule === 'bell-chime')
  assert.equal(end.seen.game.rules.qualities['chimes'], 1)
  assert(!start.shot.equals(end.shot))
}

const example = 'examples/core-game-rules'
export const cases: Case[] = [
  { id: 'core/game-rules-pad', slice: 'core', kind: 'page', game: example, profile: 'computer',
    check: 'A standard gamepad stick walks to the bell and a held A button rings it once.', run: gamepad },
  { id: 'core/game-rules-keyboard', slice: 'core', kind: 'page', game: example, profile: 'computer',
    check: 'In the short box the arrow keys, mouse and E work with a keycap and no touch pads.', run: keyboard },
  { id: 'core/game-rules-load', slice: 'core', kind: 'page', game: example, profile: 'computer',
    check: 'Saving from pause, reloading the page and loading from pause restores the spent gate rule.', run: saveAndLoad },
  { id: 'core/game-rules-debug', slice: 'core', kind: 'page', game: example, profile: 'computer',
    check: 'The Rules tab lists all five winners newest first, with the celebration beating a ready chime.', run: debug },
  { id: 'core/game-rules-phone', slice: 'core', kind: 'page', game: example, profile: 'phone',
    check: 'Upright and sideways the touch controls clear the chips, and the sideways box keeps all 212 pixels.', run: (page) => phone(page, false) },
  { id: 'core/game-rules-spanish', slice: 'core', kind: 'page', game: example, profile: 'phone',
    check: 'The Spanish labels fit at Bigger text on the upright phone.', run: (page) => phone(page, true) },
  { id: 'core/game-rules-tablet', slice: 'core', kind: 'page', game: example, profile: 'tablet',
    check: 'The gate is locked without a key. The bell rejects a second tap until its 180 ticks pass.', run: tablet },
]
