// Say hello (step 7, languages): a square collects stars in six languages. The menus' words and the letters (Noto Sans)
// come with the framework; the example brings only its own few words. Japanese, Chinese and Korean are fetched the
// first time they are picked, never before. Each case drives the built example as a person would (a tap or a click on
// a button, keys to walk) and reads the screen, the shell's `languages()` and the page's requests. Spec: Framework
// `docs/superpowers/specs/2026-12-09-step-7-languages-design.md`, criterion 15.
import type { Locator, Page } from 'playwright-core'
import type { Case } from '../../cases.ts'
import type { ProfileName } from '../../profiles.ts'
import { pressToTry } from '../../ready.ts'
import { looksApart } from '../../screen.ts'
import ownJapanese from '../../../examples/core/say-hello/messages/ja.json' with { type: 'json' }
import ownKorean from '../../../examples/core/say-hello/messages/ko.json' with { type: 'json' }
import ownSpanish from '../../../examples/core/say-hello/messages/es.json' with { type: 'json' }
import shellJapanese from '@automataframework/shell/messages/ja.json' with { type: 'json' }
import shellKorean from '@automataframework/shell/messages/ko.json' with { type: 'json' }

type Point = { x: number; y: number }
type Thing = { position2D: Point; walker?: unknown; star?: unknown }
type Shell = {
  screen(): string
  state(): { tick: number; game: { stars: number }; entities?: Thing[] }
  languages(): { fetched: string[]; count: number | null }
}

const size = 32
const game = 'examples/core-say-hello'
const sizes: ProfileName[] = ['phone', 'tablet', 'computer']
const settingsKey = 'automata:say-hello:settings'

const shell = <Result>(page: Page, read: (api: Shell) => Result): Promise<Result> =>
  page.evaluate(`(${read.toString()})(window.__automata)`) as Promise<Result>
const screenNow = (page: Page): Promise<string> => shell(page, (automata) => automata.screen())
const countNow = (page: Page): Promise<number | null> => shell(page, (automata) => automata.languages().count)

/** Waits until the shell shows the flow state `name`, and says which it shows if it never does. */
async function reaches(page: Page, name: string, timeout = 10_000): Promise<void> {
  try {
    await page.waitForFunction((want) => (window as unknown as { __automata: Shell }).__automata.screen() === want, name, { timeout })
  } catch {
    throw new Error(`The screen "${name}" never showed; the shell shows "${await screenNow(page)}".`)
  }
}

/** Presses `part` the way this profile does: a tap where there is touch, else a click. */
async function press(page: Page, part: Locator): Promise<void> {
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await part.tap()
  else await part.click()
}
const button = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true }).first()
const question = (page: Page): Locator => page.locator('.automata-shell .modal [role="dialog"]')
const title = (page: Page): Locator => page.locator('.automata-shell .view h1').first()
const hud = async (page: Page): Promise<string> => (await page.locator('.automata-shell .hud').innerText()).replace(/\s+/g, ' ')

/** Waits until `words` show somewhere in the shell, and says what it shows instead. */
async function shows(page: Page, where: Locator, words: string, timeout = 10_000): Promise<void> {
  try {
    await where.filter({ hasText: words }).first().waitFor({ timeout })
  } catch {
    throw new Error(`"${words}" never showed; it says "${(await where.first().innerText().catch(() => '')).replace(/\s+/g, ' ')}".`)
  }
}

/** Past the questions before the menu: "Turn your screen sideways" on an upright screen, then "Pick your language" on a first visit. */
async function toMenu(page: Page): Promise<void> {
  for (const started = Date.now(); Date.now() - started < 15_000; ) {
    // oxlint-disable-next-line no-await-in-loop -- a look a few times a second until the menu shows
    const now = await screenNow(page)
    if (now === 'menu') return
    // Each question's main answer, in whatever language the page starts in: "Play upright anyway", then "Go on".
    const answer = (now === 'pick-language' ? page.locator('.automata-shell .view') : question(page)).locator('button.primary').first()
    // oxlint-disable-next-line no-await-in-loop
    if (await answer.isVisible()) await press(page, answer)
    // oxlint-disable-next-line no-await-in-loop
    await page.waitForTimeout(100)
  }
  await reaches(page, 'menu')
}

/** From the menu, or from pause, to the Language screen: the one button on each that opens another screen. */
async function toLanguage(page: Page): Promise<void> {
  await press(page, page.locator('.automata-shell .view button.item.nav'))
  await reaches(page, 'language')
}

/** Picks the language named `name` on the Language screen; the question "Keep …?" comes up. */
async function pick(page: Page, name: string): Promise<void> {
  await press(page, page.getByRole('radio', { name, exact: true }))
  await question(page).waitFor({ timeout: 5000 })
}

/** Keeps the language just picked, by the question's main button. */
async function keep(page: Page): Promise<void> {
  await press(page, question(page).locator('button.primary'))
  await question(page).waitFor({ state: 'hidden', timeout: 5000 })
}

/** Leaves the Language screen by its Back button. */
async function back(page: Page): Promise<void> {
  await press(page, page.locator('.automata-shell .view button.back'))
}

/** From the menu into a new game: the menu's main button. */
async function play(page: Page): Promise<void> {
  await press(page, page.locator('.automata-shell .view button.primary').first())
  await reaches(page, 'play')
}

/** Pauses by the HUD's pause button. */
async function pause(page: Page): Promise<void> {
  await press(page, page.locator('.automata-shell .hud .pausebtn'))
  await reaches(page, 'pause')
}

/** The square's top left corner, every star's middle, and the stars counted. */
const seen = (page: Page) =>
  shell(page, (automata) => {
    const things = automata.state().entities ?? []
    return {
      square: things.find((thing) => 'walker' in thing)?.position2D ?? { x: -1, y: -1 },
      stars: things.filter((thing) => 'star' in thing).map(({ position2D }) => position2D),
      caught: automata.state().game.stars,
    }
  })

/** Waits until `count` more ticks have run. */
async function ticks(page: Page, count: number): Promise<void> {
  const from = await shell(page, (automata) => automata.state().tick)
  await page.waitForFunction(
    ([start, more]) => (window as unknown as { __automata: Shell }).__automata.state().tick >= start + more,
    [from, count] as const,
    { timeout: 10_000 },
  )
}

/** Walks the square onto the nearest star with the arrow keys, until the store counts one more. */
async function catchStar(page: Page): Promise<void> {
  const { caught } = await seen(page)
  for (let tries = 0; tries < 400; tries++) {
    // oxlint-disable-next-line no-await-in-loop -- one short walk, then a look at where the square is now
    const now = await seen(page)
    if (now.caught > caught) return
    const middle = { x: now.square.x + size / 2, y: now.square.y + size / 2 }
    const nearest = now.stars.toSorted((a, b) => Math.hypot(a.x - middle.x, a.y - middle.y) - Math.hypot(b.x - middle.x, b.y - middle.y))[0]
    if (!nearest) throw new Error('There is no star to catch.')
    const keys = [
      ...(Math.abs(nearest.x - middle.x) > 3 ? [nearest.x > middle.x ? 'ArrowRight' : 'ArrowLeft'] : []),
      ...(Math.abs(nearest.y - middle.y) > 3 ? [nearest.y > middle.y ? 'ArrowDown' : 'ArrowUp'] : []),
    ]
    // oxlint-disable-next-line no-await-in-loop
    for (const key of keys) await page.keyboard.down(key)
    // oxlint-disable-next-line no-await-in-loop
    await ticks(page, 1)
    // oxlint-disable-next-line no-await-in-loop
    for (const key of keys) await page.keyboard.up(key)
  }
  throw new Error(`No star was caught; the square stands at ${JSON.stringify((await seen(page)).square)}.`)
}

/** Every request for one of the shell's packs or font files, by what it is: "pack ja", "noto-sans-ja-400". */
function watchFiles(page: Page): string[] {
  const files: string[] = []
  page.on('request', (request) => {
    const file = new URL(request.url()).pathname.split('/').at(-1) ?? ''
    const pack = /^(pt|ja|zh|ko)-[\w-]+\.js$/.exec(file)
    const font = /^(noto-sans-[\w-]+?)-[\w-]{8}\.woff2$/.exec(file)
    if (pack) files.push(`pack ${pack[1]}`)
    else if (font) files.push(font[1] ?? file)
  })
  return files
}

/** The setting the browser keeps for the language, or why there is none. */
const keptLanguage = (page: Page): Promise<string> =>
  page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '{}') as { language?: string }).language ?? 'none', settingsKey)

/**
 * Picks a language far from Latin from the menu and keeps it: the HUD's word, the greeting and the pause screen's words
 * are then in it, and its pack and its two font files were each fetched once, at the pick, and not before.
 */
function keepsFarLanguage(code: 'ja' | 'ko', name: string, own: Record<string, string>, shellWords: Record<string, string>) {
  return async (page: Page): Promise<void> => {
    const files = watchFiles(page)
    await toMenu(page)
    await play(page)
    await ticks(page, 10)
    await pause(page)
    await press(page, button(page, 'Main menu'))
    // Played and not saved, so leaving asks "Leave the game?" first.
    await press(page, question(page).getByRole('button', { name: 'Leave', exact: true }))
    await reaches(page, 'menu')
    const early = files.filter((file) => file.includes(code))
    if (early.length > 0) throw new Error(`Before ${name} was picked the page fetched ${early.join(', ')}.`)
    await toLanguage(page)
    await pick(page, name)
    await keep(page)
    await back(page)
    await reaches(page, 'menu')
    await play(page)
    await shows(page, page.locator('.automata-shell .hud'), own['stars'] ?? '')
    await shows(page, page.locator('.automata-shell .hud'), own['greeting'] ?? '')
    await pause(page)
    for (const word of [shellWords['paused'], shellWords['resume'], shellWords['mainMenu']])
      await shows(page, page.locator('.automata-shell .view'), word ?? '')
    const wanted = [`noto-sans-${code}-400`, `noto-sans-${code}-700`, `pack ${code}`]
    const got = files.filter((file) => file.includes(code)).toSorted()
    if (got.join() !== wanted.join()) throw new Error(`For ${name} the page fetched ${got.join(', ') || 'nothing'}, not each of ${wanted.join(', ')} once.`)
    // No blank box: the language's letters are loaded and hold the greeting's letters.
    const family = code === 'ja' ? 'Noto Sans JP' : 'Noto Sans KR'
    const loaded = await page.evaluate(([font, text]) => document.fonts.check(`400 16px "${font}"`, text), [family, own['greeting'] ?? ''] as const)
    if (!loaded) throw new Error(`The ${family} letters for "${own['greeting']}" are not loaded.`)
  }
}

const perSize = (name: string, check: (profile: string) => string, run: (page: Page) => Promise<void>): Case[] =>
  sizes.map((profile) => ({
    id: `core/say-hello-${name}-${profile}`,
    slice: 'core',
    check: check(profile === 'phone' ? 'small phone' : profile),
    kind: 'page',
    game,
    profile,
    run,
  }))

export const cases: Case[] = [
  ...perSize(
    'seen-apart',
    (on) => `On the ${on}, after "Pick your language", Play starts the game: walking, the square or the star count changes, seen 0.5 s and 3.5 s apart, under the HUD's "Stars" and "Hello! Collect the stars."`,
    async (page) => {
      await toMenu(page)
      await play(page)
      await shows(page, page.locator('.automata-shell .hud'), 'Hello! Collect the stars.')
      await shows(page, page.locator('.automata-shell .hud'), 'Stars')
      await page.keyboard.down('ArrowRight')
      const [one, two] = await looksApart(page, () => seen(page))
      await page.keyboard.up('ArrowRight')
      if (two.at - one.at < 3000) throw new Error(`The looks were ${two.at - one.at} ms apart, under 3 seconds.`)
      if (one.seen.square.x === two.seen.square.x && one.seen.caught === two.seen.caught)
        throw new Error(`The square stood at x ${one.seen.square.x} for 3 s while walking, and no star was counted.`)
      if (one.shot.equals(two.shot)) throw new Error('The game looks just the same 3 s apart while the square walks.')
    },
  ),
  ...perSize(
    'menu-in-noto-sans',
    (on) => `On the ${on}, the menu title's computed font names Noto Sans first, and the page has it loaded.`,
    async (page) => {
      await toMenu(page)
      const fonts = await title(page).evaluate((heading) => getComputedStyle(heading).fontFamily)
      if (!/^"?Noto Sans"?,/.test(fonts)) throw new Error(`The menu title's font is ${fonts}, not Noto Sans first.`)
      if (!(await page.evaluate(() => document.fonts.check('700 20px "Noto Sans"')))) throw new Error('Noto Sans is not loaded.')
    },
  ),
  ...perSize(
    'keeps-spanish',
    (on) => `On the ${on}, picking Español asks "¿Seguir en Español?" with a count that is lower 3 s later; Keep keeps Spanish, and the HUD reads "Estrellas" and the greeting in Spanish.`,
    async (page) => {
      await toMenu(page)
      await toLanguage(page)
      await pick(page, 'Español')
      await shows(page, question(page), '¿Seguir en Español?')
      const first = await countNow(page)
      await page.waitForTimeout(3000)
      const later = await countNow(page)
      if (first === null || later === null || later >= first) throw new Error(`The count went from ${first} to ${later} in 3 s.`)
      if ((await question(page).locator('.count').innerText()).trim() !== String(later))
        throw new Error(`The question shows "${await question(page).locator('.count').innerText()}", not ${later}.`)
      await keep(page)
      if ((await keptLanguage(page)) !== 'es') throw new Error(`After Keep the kept language is ${await keptLanguage(page)}.`)
      await back(page)
      await reaches(page, 'menu')
      await play(page)
      await shows(page, page.locator('.automata-shell .hud'), ownSpanish.stars)
      await shows(page, page.locator('.automata-shell .hud'), ownSpanish.greeting)
    },
  ),
  ...perSize(
    'japanese-runs-out',
    (on) => `On the ${on}, picking 日本語 and waiting 10 s with no answer brings English back, on the Language screen and the menu.`,
    async (page) => {
      await toMenu(page)
      await toLanguage(page)
      await pick(page, '日本語')
      await question(page).waitFor({ state: 'hidden', timeout: 15_000 })
      if ((await keptLanguage(page)) !== 'en') throw new Error(`After the count the kept language is ${await keptLanguage(page)}.`)
      await shows(page, title(page), 'Language')
      await back(page)
      await reaches(page, 'menu')
      await shows(page, title(page), 'Say hello')
    },
  ),
  ...perSize(
    'keeps-japanese',
    (on) => `On the ${on}, 日本語 picked and kept shows the HUD's "スター", the greeting and the pause screen's words in Japanese, with no blank box; its pack and two font files are each fetched once, at the pick, not before.`,
    keepsFarLanguage('ja', '日本語', ownJapanese, shellJapanese),
  ),
  ...perSize(
    'keeps-korean',
    (on) => `On the ${on}, 한국어 picked and kept shows the HUD's "별", the greeting and the pause screen's words in Korean, with no blank box; its pack and two font files are each fetched once, at the pick, not before.`,
    keepsFarLanguage('ko', '한국어', ownKorean, shellKorean),
  ),
  ...perSize(
    'reload-keeps-language',
    (on) => `On the ${on}, Español kept, then the page loaded again, starts in Spanish with no question: the menu reads "Di hola" and "Jugar".`,
    async (page) => {
      await toMenu(page)
      await toLanguage(page)
      await pick(page, 'Español')
      await keep(page)
      await page.reload()
      await pressToTry(page)
      await toMenu(page)
      await shows(page, title(page), ownSpanish.gameName)
      await shows(page, page.locator('.automata-shell .view'), ownSpanish.play)
      if (await question(page).isVisible()) throw new Error('After the reload a question is up.')
    },
  ),
  ...perSize(
    'language-from-pause-keeps-place',
    (on) => `On the ${on}, a star caught, then Español picked and kept from pause: Resume brings back the square where it was and the count as it was, the HUD in Spanish.`,
    async (page) => {
      await toMenu(page)
      await play(page)
      await catchStar(page)
      await pause(page)
      const before = await seen(page)
      await toLanguage(page)
      await pick(page, 'Español')
      await keep(page)
      await back(page)
      await reaches(page, 'pause')
      await press(page, page.locator('.automata-shell .view button.primary').first())
      await reaches(page, 'play')
      const after = await seen(page)
      if (after.caught !== before.caught) throw new Error(`The count was ${before.caught} and is ${after.caught} after the change.`)
      if (Math.hypot(after.square.x - before.square.x, after.square.y - before.square.y) > 0.5)
        throw new Error(`The square stood at ${JSON.stringify(before.square)} and stands at ${JSON.stringify(after.square)}.`)
      if (!(await hud(page)).includes(`${ownSpanish.stars} ${before.caught}`))
        throw new Error(`The HUD says "${await hud(page)}", not "${ownSpanish.stars} ${before.caught}".`)
    },
  ),
]
