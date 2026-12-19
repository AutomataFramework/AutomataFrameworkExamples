import { strict as assert } from 'node:assert'
import type { Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import { boxOf, meet, whole } from '../../layout.ts'
import { pressToTry } from '../../ready.ts'
import { startAt } from '../../screen.ts'

async function checkChips(page: Page, name: string, language: string) {
  const signs = name === 'signs-and-fair-play'
  await page.setViewportSize(signs ? { width: 640, height: 360 } : { width: 360, height: 640 })
  await page.evaluate(({ name, language }) => localStorage.setItem(`automata:${name}:settings`,
    JSON.stringify({ language, languagePicked: true, gpuNoted: true, textSize: 2 })), { name, language })
  await page.reload()
  await pressToTry(page)
  await startAt(page, 'play')
  const last = signs ? '.signpost' : name === 'a-day-in-town' ? '.speaker' : '.map'
  await page.locator(last).waitFor()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const game = await boxOf(page.locator('[data-automata="box"]'), 'game')
  if (name === 'a-day-in-town') {
    const goal = await boxOf(page.locator('.goal'), 'goal')
    const pause = await boxOf(page.locator('.pausebtn'), 'Pause')
    const speaker = await boxOf(page.locator('.speaker'), 'speaker')
    // Reserve the whole row for longer goals such as “Ayuda al panadero”.
    assert(goal.y >= pause.y + pause.height && speaker.y >= goal.y + goal.height)
  }
  const parts = page.locator('.hud .chip, .pausebtn, .signpost')
  const boxes = await Promise.all((await parts.all()).map(part => boxOf(part, 'chip')))
  assert.equal(boxes.length, signs ? 3 : name === 'a-day-in-town' ? 5 : 4)
  for (const [index, box] of boxes.entries()) {
    assert(whole(box, game) && !boxes.slice(index + 1).some(other => meet(box, other)),
      `${name} (${language}) has a clipped or overlapping chip: ${JSON.stringify(boxes)}`)
  }
}

export const cases: Case[] = ['a-day-in-town', 'find-the-way', 'signs-and-fair-play'].map(name => ({
  id: `core/${name}-bigger-text`, kind: 'page', slice: 'core', game: `examples/core-${name}`, profile: 'phone',
  check: `At the largest text size, ${name} keeps English and Spanish chips clear of each other and Pause.`,
  async run(page) {
    await checkChips(page, name, 'en')
    await checkChips(page, name, 'es')
  },
}))
