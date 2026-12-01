// Every way to play reaches the game inside Ruken's frame: a pad, the keys, a finger and a mouse. And a browser that
// refuses storage and pads still plays.
import type { Frame, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import {
  countReads,
  frames,
  holdUntilMoved,
  noProblems,
  openOnRuken,
  padStandIn,
  play,
  withBrowser,
  withRoom,
} from '../../ruken/play.ts'

/** Sets the stand-in pad inside the game's frame. */
const pad = (frame: Frame, change: { axis?: [number, number]; button?: [number, boolean] }) =>
  frame.evaluate((c) => {
    const p = (window as unknown as { __pad: { axes: number[]; buttons: { pressed: boolean; value: number }[] } }).__pad
    if (c.axis) p.axes[c.axis[0]] = c.axis[1]
    if (c.button) Object.assign(p.buttons[c.button[0]]!, { pressed: c.button[1], value: c.button[1] ? 1 : 0 })
  }, change)

/** Says how the button's outline looks now. */
const outline = (frame: Frame) =>
  frame.evaluate(() => {
    const style = getComputedStyle(document.getElementById('add')!)
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) }
  })

const centre = async (frame: Frame, selector: string) => {
  const box = await (await frame.waitForSelector(selector)).boundingBox()
  if (box === null) throw new Error(`${selector} is not on the screen.`)
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** Expects the number to go up by exactly one after `act`, and stay there a few frames. */
async function addsOne(frame: Frame, act: () => Promise<void>, how: string): Promise<void> {
  const before = (await play(frame)).count
  await act()
  await countReads(frame, before + 1).catch(() => {
    throw new Error(`${how} did not add one.`)
  })
  await frames(frame, 10)
  const after = (await play(frame)).count
  if (after !== before + 1) throw new Error(`${how} added ${after - before}, not exactly 1.`)
}

/** A finger (phone, tablet) or a mouse (computer) drags right on the game, and taps or clicks the button. */
async function dragAndTap(page: Page, frame: Frame, profile: ProfileName): Promise<void> {
  const from = await play(frame)
  const start = await centre(frame, '#game')
  if (profile === 'computer') {
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x + 80, start.y, { steps: 5 })
  } else {
    const cdp = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: start.y }] })
    await touch('touchStart', start.x)
    for (let step = 1; step <= 5; step++) await touch('touchMove', start.x + step * 16)
    await frame.waitForFunction((x) => (window as unknown as { __automata: { state(): { game: { x: number } } } }).__automata.state().game.x - x >= 10, from.x, { timeout: 10_000 })
    // A finger rests a moment before it lifts; a finger that lifts while still sliding is a fling, and the browser
    // spends the next tap stopping it.
    await frames(frame, 10)
    await touch('touchMove', start.x + 80)
    await frames(frame, 10)
    await touch('touchEnd', start.x + 80)
    await cdp.detach()
  }
  if (profile === 'computer') {
    await frame.waitForFunction((x) => (window as unknown as { __automata: { state(): { game: { x: number } } } }).__automata.state().game.x - x >= 10, from.x, { timeout: 10_000 })
    await page.mouse.up()
  }
  // The finger or the button is up: the square stops.
  await frames(frame)
  const to = await play(frame)
  await frames(frame)
  if ((await play(frame)).x !== to.x) throw new Error('The square kept moving after the drag ended.')
  if (Math.abs(to.y - from.y) > 2) throw new Error(`A drag to the right moved the square up or down, from ${from.y} to ${to.y}.`)
  const button = await centre(frame, '#add')
  await addsOne(
    frame,
    () => (profile === 'computer' ? page.mouse.click(button.x, button.y) : page.touchscreen.tap(button.x, button.y)),
    profile === 'computer' ? 'A click on the button' : 'A tap on the button',
  )
}

export const cases: Case[] = [
  {
    id: 'ruken/pad-moves-and-adds',
    slice: 'ruken',
    check: "A pad's left stick moves the square right, and its A button adds exactly one.",
    kind: 'node',
    run: () =>
      withRoom((room) =>
        withBrowser(async (browser) => {
          const on = await openOnRuken(browser, 'computer', { room: room.origin, before: (context) => padStandIn(context) })
          try {
            const from = await play(on.frame)
            await pad(on.frame, { axis: [0, 1] })
            await on.frame.waitForFunction((x) => (window as unknown as { __automata: { state(): { game: { x: number } } } }).__automata.state().game.x - x >= 10, from.x, { timeout: 10_000 })
            await pad(on.frame, { axis: [0, 0] })
            const to = await play(on.frame)
            if (to.y !== from.y) throw new Error(`The stick to the right moved the square up or down, from ${from.y} to ${to.y}.`)
            await addsOne(
              on.frame,
              async () => {
                await pad(on.frame, { button: [0, true] })
                await frames(on.frame)
                await pad(on.frame, { button: [0, false] })
              },
              'Pressing and letting go of A',
            )
            noProblems(on)
          } finally {
            await on.close()
          }
        }),
      ),
  },
  {
    id: 'ruken/keys-move-and-add-once',
    slice: 'ruken',
    check: 'The arrows move the square; Tab reaches the button with a clear outline; Space and Enter each add exactly one.',
    kind: 'node',
    run: () =>
      withRoom((room) =>
        withBrowser(async (browser) => {
          const on = await openOnRuken(browser, 'computer', { room: room.origin })
          try {
            const { page, frame } = on
            // A person clicks the game first, so its frame holds the keys.
            const field = await centre(frame, '#game')
            await page.mouse.click(field.x, field.y)
            const right = await holdUntilMoved(page, frame, 'ArrowRight', 'x', 1)
            if (right.to.y !== right.from.y) throw new Error('The right arrow moved the square up or down.')
            await holdUntilMoved(page, frame, 'ArrowDown', 'y', 1)
            for (let i = 0; i < 6 && (await frame.evaluate(() => document.activeElement?.id)) !== 'add'; i++) await page.keyboard.press('Tab')
            if ((await frame.evaluate(() => document.activeElement?.id)) !== 'add') throw new Error('Tab never reaches the button.')
            const shown = await outline(frame)
            if (shown.style === 'none' || shown.width < 2) throw new Error(`The focused button's outline is ${shown.width}px ${shown.style}.`)
            await addsOne(frame, () => page.keyboard.press('Space'), 'Space on the focused button')
            await addsOne(frame, () => page.keyboard.press('Enter'), 'Enter on the focused button')
            // A person moving to the mouse clicks the game, then the button: a click shows no outline.
            await page.mouse.click(field.x, field.y)
            const button = await centre(frame, '#add')
            await addsOne(frame, () => page.mouse.click(button.x, button.y), 'A click on the button')
            const clicked = await outline(frame)
            if (clicked.style !== 'none') throw new Error(`After a mouse click the button shows a ${clicked.style} outline.`)
            noProblems(on)
          } finally {
            await on.close()
          }
        }),
      ),
  },
  {
    id: 'ruken/touch-drags-and-taps',
    slice: 'ruken',
    check: 'On a phone and a tablet a finger drags the square and taps add one; on a computer the mouse does the same.',
    kind: 'node',
    run: () =>
      withRoom((room) =>
        withBrowser(async (browser) => {
          for (const profile of ['phone', 'tablet', 'computer'] as const) {
            // oxlint-disable-next-line no-await-in-loop -- one screen at a time
            const on = await openOnRuken(browser, profile, { room: room.origin })
            try {
              // oxlint-disable-next-line no-await-in-loop -- one screen at a time
              await dragAndTap(on.page, on.frame, profile).catch((error: Error) => {
                throw new Error(`On a ${profile}: ${error.message}`)
              })
              noProblems(on)
            } finally {
              // oxlint-disable-next-line no-await-in-loop -- one screen at a time
              await on.close()
            }
          }
        }),
      ),
  },
  {
    id: 'ruken/plays-without-storage-or-pads',
    slice: 'ruken',
    check: 'A browser that refuses storage and pads still opens the game, moves the square and adds one.',
    kind: 'node',
    run: () =>
      withRoom((room) =>
        withBrowser(async (browser) => {
          const on = await openOnRuken(browser, 'computer', {
            room: room.origin,
            before: async (context) => {
              await context.addInitScript(() => {
                const refuse = () => {
                  throw new DOMException('Refused here.', 'SecurityError')
                }
                Object.defineProperty(window, 'localStorage', { get: refuse })
                Object.defineProperty(navigator, 'getGamepads', { value: refuse })
              })
            },
          })
          try {
            const { page, frame } = on
            const field = await centre(frame, '#game')
            await page.mouse.click(field.x, field.y)
            await holdUntilMoved(page, frame, 'ArrowRight', 'x', 1)
            await addsOne(frame, () => page.keyboard.press('Space'), 'Space')
            noProblems(on)
          } finally {
            await on.close()
          }
        }),
      ),
  },
]
