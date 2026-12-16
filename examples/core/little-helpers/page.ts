import { type State, set } from '@automataframework/core'
import type { Helpers } from './game.ts'

// The page around the game: the game on top, and under it the line board 4 of the mockup draws, "Doing now:
// Walking › Hurt", read from the movement machine's stack in the state. A plain page part, not a shell part: it only
// reads the state, once a drawn frame, so it never changes a play, a save or a replay.

const styles = `
html,body{margin:0;height:100%;background:#14151f}
.helpers-page{position:fixed;inset:0;display:flex;flex-direction:column;background:#14151f}
.helpers-page .game{position:relative;flex:1;min-height:0;overflow:hidden}
.helpers-page .now{flex:none;margin:8px 0 0;padding:0 16px;color:#9aa6b4;
font:400 14px/1.5 var(--automata-letters,'Noto Sans'),system-ui,-apple-system,"Segoe UI",sans-serif}
.helpers-page .now b{color:#e9edf2;font-weight:700}
`

type Message = (inputs?: Record<string, unknown>, options?: { locale?: string }) => string
/** One of the game's own words (`messages/`, brought in by the framework's Vite plugin) in the language now chosen. */
function word(name: string): string {
  const words = (globalThis as { __automataWords?: Record<string, Message> }).__automataWords
  return words?.[name]?.({}, { locale: document.documentElement.lang || 'en' }) ?? name
}

function part<Tag extends keyof HTMLElementTagNameMap>(into: HTMLElement, tag: Tag, name: string): HTMLElementTagNameMap[Tag] {
  const made = document.createElement(tag)
  made.className = name
  into.append(made)
  return made
}

/** Lays the page out. Gives back the game's place, where `startGame` puts it, and the draw set that fills the line. */
export function openPage(): { game: HTMLElement; doingNow: ReturnType<typeof set<Helpers>> } {
  part(document.head, 'style', '').textContent = styles
  const page = part(document.body, 'div', 'helpers-page')
  const game = part(page, 'div', 'game')
  const line = part(page, 'p', 'now')
  line.setAttribute('aria-live', 'off')
  const said = part(line, 'span', 'said')
  const doing = part(line, 'b', 'doing')
  let shown = ''
  /** Each drawn frame: the stack, top last, joined by "›", in the player's language; written only when it changes. */
  function showDoing(state: State<Helpers>): void {
    const now = `${document.documentElement.lang} ${state.game.moving.join()}`
    if (now === shown) return
    shown = now
    said.textContent = `${word('doingNow')} `
    doing.textContent = state.game.moving.map(word).join(' › ')
  }
  return { game, doingNow: set('doing now', [showDoing]) }
}
