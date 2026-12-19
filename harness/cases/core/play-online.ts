import { strict as assert } from 'node:assert'
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { pressToTry } from '../../ready.ts'
import { choose, looksApart, reaches, startAt } from '../../screen.ts'

type Figure = { flyer?: { place: number }; position2D: { x: number } }
type GameWindow = Window & { __automata: {
  state(): { entities: Figure[]; tick: number }
  online: { hashes(): { tick: number; hash: string }[]; rollbacks(): number }
} }

function read(page: Page) {
  return page.evaluate(() => {
    const { state, online } = (window as unknown as GameWindow).__automata
    const { tick, entities } = state()
    const positions: number[] = []
    for (const entity of entities) if (entity.flyer) positions[entity.flyer.place] = entity.position2D.x
    return { tick, positions, hashes: online.hashes(), rollbacks: online.rollbacks() }
  })
}

// Wait for a new checkpoint after each event. A shared hash from before the event proves nothing.
async function agree(first: Page, second: Page) {
  const after = (await read(first)).tick
  const checkpoint = async (page: Page) => {
    await page.waitForFunction((tick) =>
      (window as unknown as GameWindow).__automata.online.hashes().some((end) => end.tick > tick), after, { timeout: 15_000 })
    return (await read(page)).hashes.find((end) => end.tick > after)
  }
  const [left, right] = await Promise.all([checkpoint(first), checkpoint(second)])
  assert(left && right)
  assert.deepEqual(left, right)
}

async function checkControls(page: Page, url: string) {
  await page.goto(`${url}?controls=1&theme=site`)
  await page.locator('.online-tools button').first().waitFor()
  for (const selector of ['html', 'body', '.online-tools', '.online-tools span', '.online-tools button']) {
    const result = await page.locator(selector).first().evaluate((element) => {
      const { userSelect, touchAction } = getComputedStyle(element)
      const prevented = (type: string) => !element.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))
      return { userSelect, touchAction, contextmenu: prevented('contextmenu'), selectstart: prevented('selectstart') }
    })
    assert.deepEqual(result, { userSelect: 'none', touchAction: 'auto', contextmenu: true, selectstart: true }, selector)
  }
}

async function play(first: Page, second: Page) {
  const channel = crypto.randomUUID()
  const pages = [first, second]
  const url = first.url()
  await checkControls(second, url)
  async function open(page: Page, index: number) {
    await page.goto(`${url}?channel=${channel}&window=${index + 1}`)
    await pressToTry(page)
    await startAt(page, 'menu')
    await choose(page, 'Multiplayer')
  }
  await Promise.all(pages.map(open))
  await choose(first, /Make a room/)
  const code = await first.locator('.room h1').innerText()
  assert.match(code, /^[A-HJ-NP-Z2-9]{4}$/)
  await choose(second, /Join a room/)
  await second.locator('.keys').waitFor()
  for (const letter of code) await choose(second, letter)
  await first.locator('.room .mark').nth(1).waitFor()
  await Promise.all(pages.map((page) => choose(page, 'Ready')))
  await Promise.all(pages.map((page) => page.getByText(/Starting in/).waitFor()))
  await Promise.all(pages.map((page) => reaches(page, 'play')))
  await choose(first, '100 ms')
  await second.getByRole('button', { name: '100 ms', pressed: true }).waitFor()
  const before = await read(first)
  await first.keyboard.down('ArrowRight')
  await second.keyboard.down('ArrowLeft')
  const [early, late] = await looksApart(first, () => read(first))
  await first.keyboard.up('ArrowRight')
  await second.keyboard.up('ArrowLeft')
  assert(late.at - early.at >= 3000)
  for (const place of [0, 1]) {
    const direction = place ? -1 : 1
    assert((early.seen.positions[place]! - before.positions[place]!) * direction > 0, `Player ${place + 1} started moving`)
    assert((late.seen.positions[place]! - early.seen.positions[place]!) * direction > 0, `Player ${place + 1} kept moving`)
  }
  assert(late.seen.rollbacks > 0)
  await agree(first, second)
  await choose(second, 'Break the match')
  await Promise.all(pages.map(async (page) => {
    const split = page.locator('.popup').filter({ hasText: /games no longer match/ })
    await split.waitFor({ timeout: 10_000 })
    assert.equal(await split.getByRole('button').count(), 0)
    await page.getByText(/Everyone is back together/).waitFor()
  }))
  await agree(first, second)
  await choose(second, 'Cut the line')
  await second.getByText(/You lost the line/).waitFor()
  await first.getByText(/lost the line\. Their place/).waitFor()
  const lost = await read(first)
  await first.waitForFunction((tick) => (window as unknown as GameWindow).__automata.state().tick > tick + 10, lost.tick)
  await choose(second, 'Cut the line')
  await first.getByText(/is back\./).waitFor()
  await agree(first, second)
}

export const cases: Case[] = (['phone', 'tablet', 'computer'] as const).map((profile) => ({
  id: `core/play-online-${profile}`, slice: 'core', kind: 'page', game: 'examples/core-play-online', profile,
  check: 'Join by code, race with delay, resync a split and reconnect to the same match.',
  async run(first) {
    const second = await first.context().newPage()
    try { await play(first, second) } finally { await second.close() }
  },
}))
