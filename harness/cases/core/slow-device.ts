// Force a software renderer even on a GPU host so this check cannot silently skip the notice.
import type { Browser } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { boxOf, whole } from '../../layout.ts'
import { profiles } from '../../profiles.ts'
import { address, launch, pressToTry, renderer, serve } from '../../ready.ts'
import { choose, closeNotice, reaches, screenNow } from '../../screen.ts'

async function noticeBefore(browser: Browser, target: 'menu' | 'play', width: number, height: number): Promise<void> {
  const example = target === 'menu' ? 'wide-world' : 'open-a-window'
  const server = await serve(`examples/core-${example}/dist`)
  try {
    const profile = width >= 1000 ? profiles.computer : profiles.phone
    const page = await browser.newPage({ ...profile, viewport: { width, height } })
    await page.goto(address(server))
    await pressToTry(page)
    const drawnBy = await renderer(page)
    if (!/swiftshader/i.test(drawnBy)) throw new Error(`Expected SwiftShader, got ${drawnBy}.`)
    if (target === 'menu') await choose(page, 'Go on')
    const notice = page.getByRole('dialog').filter({ hasText: 'This game may run slowly on this device' })
    await notice.waitFor({ timeout: 5000 })
    await notice.evaluate(async (dialog) => {
      await Promise.all(dialog.getAnimations().map((animation) => animation.finished))
    })
    const screen = await screenNow(page)
    if (screen === 'menu' || screen === 'play') throw new Error(`The game already reached ${screen} before OK.`)
    if (await notice.getByRole('button').count() !== 1) throw new Error('Expected only OK in the slow-device notice.')
    const [box, dialog, button] = await Promise.all([
      boxOf(page.locator('[data-automata="box"]'), 'game'),
      boxOf(notice, 'notice'),
      boxOf(notice.getByRole('button', { name: 'OK', exact: true }), 'OK'),
    ])
    if (!whole(box, dialog) || !whole(dialog, box) || !whole(dialog, { x: 0, y: 0, width, height }) || !whole(button, dialog))
      throw new Error(`The notice must fill the game with OK in view: ${JSON.stringify({ box, dialog, button })}.`)
    // Watch through the transition and the first half-second of play, including short-lived popups.
    const popupSeen = await page.evaluateHandle(() => {
      let seen = !!document.querySelector('.popup')
      const observer = new MutationObserver(() => { seen ||= !!document.querySelector('.popup') })
      observer.observe(document.body, { childList: true, subtree: true })
      return () => {
        observer.disconnect()
        return seen
      }
    })
    if (!(await closeNotice(page))) throw new Error('The notice had no visible OK button.')
    await reaches(page, target)
    if (target === 'menu') {
      await choose(page, 'New game')
      await reaches(page, 'play')
    }
    await page.waitForFunction(() => (window as unknown as { __automata: { state(): { tick: number } } }).__automata.state().tick > 30)
    if (await popupSeen.evaluate((seen) => seen()) || await page.getByRole('dialog').count()) throw new Error('A notice appeared during play.')
    await page.close()
  } finally {
    server.close()
  }
}

export const cases: Case[] = [{
  id: 'core/slow-device-before-menu-and-play',
  slice: 'core',
  check: 'On SwiftShader a full-screen notice with OK precedes menu or play, with no popup in play.',
  kind: 'node',
  async run() {
    const browser = await launch(process.env, 'swiftshader')
    try {
      await noticeBefore(browser, 'play', 360, 640)
      await noticeBefore(browser, 'menu', 640, 360)
      await noticeBefore(browser, 'play', 1280, 720)
    } finally {
      await browser.close()
    }
  },
}]
