// Move with anything (step 3, input): one square, moved by a finger, a gamepad, the keys, the mouse or a trackpad, and
// a button that changes its colour, which a player can move to another key. Each case drives the built example the way
// a person would, with the input it is about, and reads where the square is and what the store holds.
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { pressToTry } from '../../ready.ts'
import { closeNotice, looksApart } from '../../screen.ts'

type Square = { position2D: { x: number; y: number }; shape2D: { color: string } }
type Shell = {
  screen(): string
  state(): { tick: number; game: { changes: number }; entities?: Square[] }
  hud(): { values: string[] }
}

const shell = <T>(page: Page, read: (api: Shell) => T): Promise<T> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<T>

/** Waits until the shell shows the flow state `name`, and says which it shows if it never does. */
async function reaches(page: Page, name: string): Promise<void> {
  try {
    await page.waitForFunction((want) => (window as unknown as { __automata: Shell }).__automata.screen() === want, name, {
      timeout: 10_000,
    })
  } catch {
    throw new Error(`The screen "${name}" never showed; the shell shows "${await shell(page, (automata) => automata.screen())}".`)
  }
}

/** Clicks the button whose words are exactly `words`. */
const press = (page: Page, words: string): Promise<void> => page.getByText(words, { exact: true }).first().click()

/** Waits until `count` more ticks have run, so what was held has been read. */
async function ticks(page: Page, count: number): Promise<void> {
  const from = await shell(page, (automata) => automata.state().tick)
  await page.waitForFunction(
    ([start, more]) => (window as unknown as { __automata: Shell }).__automata.state().tick >= start + more,
    [from, count] as const,
    { timeout: 10_000 },
  )
}

/** Where the square is, its colour, and how many times its colour changed. */
const square = (page: Page) =>
  shell(page, (automata) => {
    const one = (automata.state().entities ?? []).find((thing) => 'shape2D' in thing)
    return { x: one?.position2D.x ?? 0, y: one?.position2D.y ?? 0, color: one?.shape2D.color ?? '', changes: automata.state().game.changes }
  })

/** How far the square went while `act` ran, and how many times its colour changed. */
async function whileDoing(page: Page, act: () => Promise<void>): Promise<{ right: number; down: number; changes: number }> {
  const before = await square(page)
  await act()
  const after = await square(page)
  return { right: after.x - before.x, down: after.y - before.y, changes: after.changes - before.changes }
}

/**
 * Where a point of the game's 640 by 360 picture is on the page. The canvas may hold more pixels than the game has
 * (a sharp screen), so this reads the canvas's size on the page, not its pixel count.
 */
async function onPage(page: Page, x: number, y: number): Promise<{ x: number; y: number }> {
  const box = await page.locator('canvas').boundingBox()
  if (!box) throw new Error('The game picture is not on the page.')
  return { x: box.x + (x * box.width) / 640, y: box.y + (y * box.height) / 360 }
}

function atLeast(what: string, seen: number, least: number): void {
  if (seen < least) throw new Error(`${what}: ${seen}, wanted at least ${least}.`)
}

/** From the menu, New game, then play. On a phone or tablet held upright it plays upright, as asked. */
async function newGame(page: Page): Promise<void> {
  const upright = page.getByText('Play upright anyway', { exact: true })
  if (await upright.isVisible()) await upright.click()
  await reaches(page, 'menu')
  await press(page, 'New game')
  await reaches(page, 'play')
}

const game = 'examples/core-move-with-anything'

export const cases: Case[] = [
  {
    id: 'core/moves-by-keys',
    slice: 'core',
    check: 'The arrow keys move the square, seen twice 3 s apart; Space changes its colour once a press, and the HUD counts it.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await newGame(page)
      const read = () => Promise.all([square(page), shell(page, (automata) => automata.hud().values.join(' '))])
      const [one, two] = await looksApart(page, read, {
        between: async () => {
          await page.keyboard.down('ArrowRight')
          await ticks(page, 30)
          await page.keyboard.up('ArrowRight')
        },
      })
      if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
      atLeast('Pixels the right arrow moved the square', two.seen[0].x - one.seen[0].x, 60)
      if (one.shot.equals(two.shot)) throw new Error('The two pictures are the same, 3 seconds apart: nothing moved.')
      const painted = await whileDoing(page, async () => {
        await page.keyboard.press('Space')
        await ticks(page, 3)
        await page.keyboard.press('Space')
        await ticks(page, 3)
      })
      if (painted.changes !== 2) throw new Error(`Two presses of Space changed the colour ${painted.changes} times, not 2.`)
      const now = await read()
      if (now[1] !== '2') throw new Error(`The HUD shows "${now[1]}", not the store's 2 colour changes.`)
      if (now[0].color === one.seen[0].color) throw new Error(`The square is still ${now[0].color} after two changes.`)
    },
  },
  {
    id: 'core/moves-by-mouse-and-trackpad',
    slice: 'core',
    check: 'A two-finger scroll moves the square, a held click pulls it, a right click or Control and a click changes its colour, and the page neither scrolls nor zooms.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await newGame(page)
      const middle = await onPage(page, 320, 180)
      await page.mouse.move(middle.x, middle.y)
      const scrolled = await whileDoing(page, async () => {
        for (let n = 0; n < 12; n += 1) {
          // oxlint-disable-next-line no-await-in-loop -- one scroll a tick, as a trackpad sends them
          await page.mouse.wheel(30, 0)
          // oxlint-disable-next-line no-await-in-loop
          await ticks(page, 1)
        }
      })
      atLeast('Pixels a two-finger scroll moved the square right', scrolled.right, 10)

      // A click held near the bottom of the picture pulls the square down to it. A person closes the no-graphics-card
      // notice first, which sits at the bottom middle on a machine without one.
      await closeNotice(page)
      const below = await onPage(page, 320, 330)
      const pulled = await whileDoing(page, async () => {
        await page.mouse.move(below.x, below.y)
        await page.mouse.down()
        await ticks(page, 30)
        await page.mouse.up()
      })
      atLeast('Pixels a held click pulled the square down', pulled.down, 60)

      const right = await whileDoing(page, async () => {
        await page.mouse.click(below.x, below.y, { button: 'right' })
        await ticks(page, 3)
      })
      if (right.changes !== 1) throw new Error(`A right click changed the colour ${right.changes} times, not once.`)
      // A Mac's Control and a click is its right click.
      const control = await whileDoing(page, async () => {
        await page.keyboard.down('Control')
        await page.mouse.click(below.x, below.y)
        await page.keyboard.up('Control')
        await ticks(page, 3)
      })
      if (control.changes !== 1) throw new Error(`Control and a click changed the colour ${control.changes} times, not once.`)

      // The game takes the scroll, the pinch and the right click, so the page does not scroll, zoom or open a menu.
      await page.keyboard.down('Control')
      await page.mouse.wheel(0, -40)
      await page.keyboard.up('Control')
      const kept = await page.evaluate(() => {
        const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
        document.querySelector('canvas')?.dispatchEvent(menu)
        return `zoom ${window.visualViewport?.scale}, scrolled ${window.scrollY}, menu kept: ${menu.defaultPrevented}`
      })
      if (kept !== 'zoom 1, scrolled 0, menu kept: true') throw new Error(`The page moved: ${kept}.`)
    },
  },
  {
    id: 'core/moves-by-pad',
    slice: 'core',
    check: "A gamepad's left stick moves the square and its A button changes the colour once a press.",
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      // A pad the page can read, as the framework's own tests stand one in: 17 buttons, 4 axes, `window.__pad`.
      await page.context().addInitScript(() => {
        const pad = {
          id: 'stand-in pad',
          index: 0,
          connected: true,
          mapping: 'standard',
          timestamp: 0,
          axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
        }
        Object.assign(window, { __pad: pad })
        Object.defineProperty(navigator, 'getGamepads', { value: () => [pad, null, null, null] })
      })
      await page.reload()
      await pressToTry(page)
      await newGame(page)
      const hold = (x: number, a: boolean): Promise<void> =>
        page.evaluate(
          ([across, down]) => {
            const pad = (window as unknown as { __pad: { axes: number[]; buttons: { pressed: boolean; value: number }[] } }).__pad
            pad.axes[0] = across
            Object.assign(pad.buttons[0] ?? {}, { pressed: down, value: down ? 1 : 0 })
          },
          [x, a] as const,
        )
      const walked = await whileDoing(page, async () => {
        await hold(1, false)
        await ticks(page, 30)
        await hold(0, false)
        await ticks(page, 2)
      })
      atLeast('Pixels the left stick moved the square right', walked.right, 60)
      const pressed = await whileDoing(page, async () => {
        await hold(0, true)
        await ticks(page, 20)
        await hold(0, false)
        await ticks(page, 2)
      })
      if (pressed.changes !== 1) throw new Error(`A held A changed the colour ${pressed.changes} times, not once.`)
    },
  },
  {
    id: 'core/moves-by-touch',
    slice: 'core',
    check: "On a tablet, a finger held on the picture pulls the square to it, the on-screen stick pushes it, and the on-screen button changes its colour.",
    kind: 'page',
    game,
    profile: 'tablet',
    async run(page) {
      await newGame(page)
      await page.locator('canvas').tap()
      await page.locator('button.pad.stick').waitFor({ state: 'visible', timeout: 10_000 })
      const tapped = await whileDoing(page, async () => {
        await page.locator('button.pad.button').first().tap()
        await ticks(page, 3)
      })
      if (tapped.changes !== 1) throw new Error(`A tap on the on-screen button changed the colour ${tapped.changes} times, not once.`)

      // A finger held, through the browser's own touch events, as a person's finger is.
      const cdp = await page.context().newCDPSession(page)
      const hold = async (at: { x: number; y: number }, count: number): Promise<void> => {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] })
        await ticks(page, count)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await ticks(page, 2)
      }
      const top = await onPage(page, 320, 20)
      const pulled = await whileDoing(page, () => hold(top, 30))
      atLeast('Pixels a finger held near the top pulled the square up', -pulled.down, 60)
      const stick = await page.locator('button.pad.stick').boundingBox()
      if (!stick) throw new Error('The on-screen stick is not on the page.')
      const edge = { x: stick.x + stick.width * 0.95, y: stick.y + stick.height / 2 }
      const pushed = await whileDoing(page, () => hold(edge, 30))
      atLeast('Pixels the on-screen stick pushed the square right', pushed.right, 40)
    },
  },
  {
    id: 'core/remaps-a-button',
    slice: 'core',
    check: 'Controls moves "Change colour" from Space to C: C changes the colour and Space does not; "Put the controls back" returns it to Space.',
    kind: 'page',
    game,
    profile: 'computer',
    async run(page) {
      await reaches(page, 'menu')
      await press(page, 'Controls')
      await reaches(page, 'controls')
      // The first cap: since step 4 the row also has an "Add a key" cap after its keys.
      await page.getByRole('button', { name: /^Change colour: / }).first().click()
      await page.getByRole('button', { name: 'Change colour: Press a key…' }).waitFor({ timeout: 10_000 })
      await page.keyboard.press('KeyC')
      await page.getByRole('button', { name: /^Change colour: C\b/ }).waitFor({ timeout: 10_000 })
      await page.keyboard.press('Escape')
      await reaches(page, 'menu')
      await press(page, 'New game')
      await reaches(page, 'play')
      const byC = await whileDoing(page, async () => {
        await page.keyboard.press('KeyC')
        await ticks(page, 3)
      })
      if (byC.changes !== 1) throw new Error(`C changed the colour ${byC.changes} times, not once.`)
      const bySpace = await whileDoing(page, async () => {
        await page.keyboard.press('Space')
        await ticks(page, 3)
      })
      if (bySpace.changes !== 0) throw new Error(`Space still changed the colour ${bySpace.changes} times after the move to C.`)

      await page.keyboard.press('Escape')
      await reaches(page, 'pause')
      await press(page, 'Controls')
      await reaches(page, 'controls')
      // By the keys, so the rows go on showing keys (after a click they show the mouse's buttons instead).
      await page.getByRole('button', { name: 'Put the controls back' }).focus()
      await page.keyboard.press('Enter')
      await page.getByRole('button', { name: /^Change colour: Space\b/ }).waitFor({ timeout: 10_000 })
    },
  },
]
