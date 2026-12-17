// The page around the game, and the example's own pane beside it (or under it, held upright): a drop-down of level
// files, the file's text with line numbers, and a line that says whether the game took it. Plain page parts, not a
// shell part: the pane only talks to the game through the shell's one door for a change, `changeContent`.
import type { startGame } from '@automataframework/shell'
import { readyMade, withMistake } from './files.ts'

type ChangeContent = ReturnType<typeof startGame>['changeContent']
type Message = (inputs?: Record<string, unknown>, options?: { locale?: string }) => string

// The game's column is as wide as its picture can be beside the pane: the top bar (52 px) and the controls strip
// (96 px under 720 px wide, else 64 px) are over and under the picture, which is 16 by 9. Held upright the game is
// taller than that, 25 / 36 of the width (owner card 2026-12-16 19:28 UTC, "about 250 px on a 360 px phone"), so the
// menu and the cards show whole; the game grows to fill it. On a phone it stops at 255 px: from 260 to 279 px high
// the shell's menu buttons grow and its second row no longer fits. On a short page (the Site's frame, a phone with
// its browser bars) it gives way, down to 16 by 9, so the pane keeps its room (`--pane`, its whole height).
const styles = `
html,body{margin:0;height:100%;background:#000}
.live-page{position:fixed;inset:0;display:flex;flex-direction:column;background:#14151f;color:#fff;
font:500 16px/1.35 var(--automata-letters,'Noto Sans'),system-ui,-apple-system,"Segoe UI",sans-serif}
.live-page{--pane:190px}
.live-page .game{position:relative;flex:none;overflow:hidden;
height:calc(min(100vw * 25 / 36, 255px, max(100vw * 9 / 16, 100dvh - 148px - var(--pane))) + 148px)}
@media (min-width:720px){.live-page{--pane:195px}
.live-page .game{height:calc(min(100vw * 25 / 36, max(100vw * 9 / 16, 100dvh - 116px - var(--pane))) + 116px)}}
.live-pane{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;gap:8px;padding:8px;
border-top:1px solid #2a2c38;box-sizing:border-box}
@media (orientation:landscape){
.live-page{flex-direction:row}
.live-page .game{height:auto;width:min(69vw,calc((100dvh - 116px) * 16 / 9))}
.live-pane{border-top:0;border-left:1px solid #2a2c38}}
@media (orientation:landscape) and (max-height:500px){.live-page .game{width:min(69vw,calc((100dvh - 148px) * 16 / 9))}}
@media (min-width:720px) and (min-height:500px){.live-pane{padding:14px;gap:12px}}
.live-pane select{appearance:none;-webkit-appearance:none;width:100%;height:48px;flex:none;border:1px solid #4a4e66;
border-radius:10px;padding:0 44px 0 14px;font:600 16px var(--automata-letters,'Noto Sans'),system-ui,sans-serif;color:#fff;
cursor:pointer;background:#23253a url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 12px center/22px}
.live-pane select:focus-visible,.live-pane textarea:focus-visible{outline:3px solid #8fa8ff;outline-offset:1px}
.live-pane .text{flex:1;min-height:66px;display:flex;background:#0b0c13;border:1px solid #2a2c38;border-radius:10px;
overflow:hidden;font:400 16px/22px ui-monospace,Menlo,Consolas,"Noto Sans Mono",monospace}
/* Let the editor shrink when the status wraps. In the short Site frame, start with two lines of text
   (2 x 22 px plus 16 px padding) so a one-line status still has room below it for a second line. */
@media (orientation:portrait) and (max-height:600px){.live-pane .text{min-height:50px}}
@media (orientation:portrait) and (max-height:540px){
.live-pane{padding:6px 8px;gap:6px}
.live-pane .text{flex:0 1 60px;min-height:40px}}
.live-pane .lines{flex:none;width:28px;padding:8px 6px 8px 0;text-align:right;color:#8187a0;overflow:hidden;
font-size:13px;white-space:pre;user-select:none}
.live-pane .lines b{color:#ffb4a8;font-weight:600}
.live-pane textarea{flex:1;min-width:0;resize:none;border:0;margin:0;padding:8px 8px 8px 6px;background:none;
color:#e9ebf3;font:inherit;white-space:pre;overflow:auto;tab-size:2}
.live-pane .says{flex:none;display:flex;gap:10px;align-items:flex-start;border-radius:10px;padding:9px 12px;
font-size:14px;background:#17301f;color:#d9f5e3}
.live-pane .says::before{content:"";flex:none;width:10px;height:10px;border-radius:50%;background:#6fd39b;margin-top:5px}
.live-pane .says.mistake{background:#3a1a17;color:#ffe1dc}
.live-pane .says.mistake::before{background:#ff8a80;border-radius:2px;transform:rotate(45deg)}
.live-pane .says b{font-weight:700}
.live-pane .says span{display:block}
.live-pane .says .keeps{color:#f0bdb5}
`

/** The game's own words, which the framework's Vite plugin brings in from `messages/`, in the language now chosen. */
function word(name: string, inputs: Record<string, unknown> = {}): string {
  const words = (globalThis as { __automataWords?: Record<string, Message> }).__automataWords
  return words?.[name]?.(inputs, { locale: document.documentElement.lang || 'en' }) ?? name
}

/** Makes a page part with a class, and puts it in `into`. */
function part<Tag extends keyof HTMLElementTagNameMap>(into: HTMLElement, tag: Tag, name = ''): HTMLElementTagNameMap[Tag] {
  const made = document.createElement(tag)
  if (name) made.className = name
  into.append(made)
  return made
}

/**
 * Lays the page out: the game's column (where `startGame` puts the game, its top bar and its controls strip) and the
 * pane's. Gives back the game's column, and `openPane` to fill the pane once the game gives its door for a change.
 */
export function openPage(): { game: HTMLElement; openPane(change: ChangeContent): void } {
  const style = part(document.head, 'style')
  style.textContent = styles
  const page = part(document.body, 'div', 'live-page') // not a landmark: the top bar stays the page's banner
  const game = part(page, 'div', 'game')
  const pane = part(page, 'section', 'live-pane')
  return { game, openPane: (change) => fillPane(pane, change) }
}

/** The pane: a drop-down, the file's text with its line numbers, and what the game made of it. */
function fillPane(pane: HTMLElement, change: ChangeContent): void {
  const pick = part(pane, 'select')
  const files = [...readyMade.map((file) => file.name), 'oneWithAMistake']
  for (const [at] of files.entries()) part(pick, 'option').value = String(at)
  const text = part(pane, 'div', 'text')
  const lines = part(text, 'div', 'lines')
  lines.setAttribute('aria-hidden', 'true')
  const area = part(text, 'textarea')
  Object.assign(area, { spellcheck: false, autocomplete: 'off', wrap: 'off' })
  area.setAttribute('autocapitalize', 'off')
  const says = part(pane, 'div', 'says')
  says.setAttribute('role', 'status')
  let mistake: { line: number; message: string; fix: string } | undefined
  let unopened = false // the last file picked did not come

  /** The words in the language now chosen: the drop-down's, and the line under the text. */
  const dress = (): void => {
    pick.setAttribute('aria-label', word('pickAFile'))
    area.setAttribute('aria-label', word('fileText'))
    for (const [at, name] of files.entries()) (pick.options[at] as HTMLOptionElement).textContent = word(name)
    says.className = mistake || unopened ? 'says mistake' : 'says'
    says.replaceChildren()
    const words = part(says, 'div')
    const first = part(words, 'span')
    if (unopened) return void (part(first, 'b').textContent = word('didNotOpen'))
    part(first, 'b').textContent = mistake ? word('lineIs', { line: mistake.line }) : word('allGood')
    first.append(` ${mistake ? `${mistake.message} ${mistake.fix}`.trim() : word('gameUsesThis')}`)
    if (mistake) part(words, 'span', 'keeps').textContent = word('keepsLastGood')
  }
  /** The line numbers beside the text, the mistake's marked. */
  const number = (): void => {
    const count = area.value.split('\n').length
    lines.replaceChildren(
      ...Array.from({ length: count }, (_, at) => {
        const line = document.createElement(at + 1 === mistake?.line ? 'b' : 'span')
        line.textContent = `${at + 1}${at + 1 < count ? '\n' : ''}`
        return line
      }),
    )
    lines.scrollTop = area.scrollTop
  }
  /** Hands the text to the game. Until the game's files are in, it has nothing to say: ask again a moment later. */
  const send = (): void => {
    const result = change('level', area.value)
    if (result !== 'ok' && result.length === 0) return void setTimeout(send, 200)
    mistake = result === 'ok' ? undefined : result[0]
    unopened = false
    dress()
    number()
  }
  /** Brings the mistake's line into view, a little below the top of the text. */
  const reveal = (): void => {
    area.scrollTop = mistake ? Math.max(0, (mistake.line - 3) * 22) : 0
    lines.scrollTop = area.scrollTop
  }

  // A file that did not come (no network, or the server said no) is forgotten, so picking it again asks again.
  const texts = new Map<string, Promise<string>>()
  const read = (path: string): Promise<string> => {
    const asked = texts.get(path) ?? fetch(path).then((answer) => (answer.ok ? answer.text() : Promise.reject(answer)))
    texts.set(path, asked)
    asked.catch(() => texts.delete(path))
    return asked
  }
  const textOf = (at: number): Promise<string> => {
    const file = readyMade[at]
    return file ? read(file.path) : read('content/level.json').then(withMistake)
  }
  let shown = '0' // the pick whose text is in the box
  pick.addEventListener('change', async () => {
    const chosen = pick.value
    const answer = await textOf(Number(chosen)).catch(() => undefined)
    if (pick.value !== chosen) return // a later pick came first: that one wins
    if (answer === undefined) {
      pick.value = shown
      unopened = true
      return dress()
    }
    shown = chosen
    area.value = answer
    send()
    reveal()
  })
  area.addEventListener('input', send)
  area.addEventListener('scroll', () => void (lines.scrollTop = area.scrollTop))
  // Keys pressed in the pane are the pane's, not the game's; Escape hands them back to the game.
  for (const type of ['keydown', 'keyup'] as const)
    pane.addEventListener(type, (event) => {
      event.stopPropagation()
      if (type === 'keydown' && event.key === 'Escape') (document.activeElement as HTMLElement | null)?.blur()
    })
  // The words follow the language the player picks (the shell sets the page's `lang`).
  new MutationObserver(dress).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })

  // At first the pane shows the game's own level, as the game already has it.
  void textOf(0).then((first) => {
    area.value = first
    dress()
    number()
  })
}
