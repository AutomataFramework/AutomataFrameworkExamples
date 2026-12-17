import { type State, set } from '@automataframework/core'
import type { Helpers } from './game.ts'

// The status line reads the movement stack once per drawn frame, between the game and its controls.
const styles = `
html,body{margin:0;height:100%;background:#14151f}
.helpers-page{position:fixed;inset:0;display:flex;flex-direction:column;background:#14151f}
.helpers-page .game{position:relative;flex:1;min-height:0;overflow:hidden}
.helpers-page .now{flex:none;margin:0;padding:4px 16px;color:#a9b3c1;
font:400 14px/1.5 var(--automata-letters,'Noto Sans'),system-ui,-apple-system,"Segoe UI",sans-serif}
.helpers-page .hud .count .picture{color:#ff4d5e}
/* A held button keeps the pointer when its label changes from Open to Read. */
.helpers-page .act *{pointer-events:none}
@media(max-width:380px){
  .helpers-page:lang(es) .hint-touch .act{padding-inline:10px}
}
/* In a short game box, keep the full touch ring and its target between the HUD and the chest lid. */
@container (min-width:600px) and (max-height:200px){
  .helpers-page .hud :is(.slot.top-left,.slot.top,.chip.pausebtn){top:8px}
  .helpers-page .hint-touch :is(.marker,.marker-hit){margin-top:-2px}
  .helpers-page .hint-touch .marker:not(.lit){box-shadow:none;outline:2px solid var(--words);outline-offset:-2px}
}
.helpers-page .marker svg{inset:-4px}
.helpers-page .act circle[stroke-dashoffset]{stroke:#ffd23f}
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
export function openPage(): { root: HTMLElement; strip: HTMLElement; doingNow: ReturnType<typeof set<Helpers>> } {
  part(document.head, 'style', '').textContent = styles
  const page = part(document.body, 'div', 'helpers-page')
  const root = part(page, 'div', 'game')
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
  const strip = part(page, 'div', 'strip')
  return { root, strip, doingNow: set('doing now', [showDoing]) }
}
