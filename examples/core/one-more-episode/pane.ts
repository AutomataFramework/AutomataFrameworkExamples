// The page around the game, and the example's own pane beside it (or under it, held upright): two buttons to pick the
// edition, a line about what Deluxe adds, and "Break my newest save". Plain page parts, not a shell part: the pane
// never reaches into the running game. A pick is kept for this visitor and the page starts again.
import { events } from '@automataframework/shell'
import { type BreakDone, type EditionId, askToBreak, editions, keepEdition } from './visitor.ts'
import { word } from './words.ts'

// The game's column is as wide as its picture can be beside the pane: the top bar (52 px) and the controls strip
// (96 px under 720 px wide, else 64 px) are over and under the picture, which is 16 by 9. The strip is the page's own
// part (`strip`), under the game sideways and under the pane upright, as the step 10 mockup's board 1 draws it (owner
// card 2026-12-16 19:28 UTC, "Between the game and the strip"); so the game's column holds only the bar and the
// picture, and the strip always shows. Held upright the game is at least 25 / 36 of the width (owner card 2026-12-16
// 19:28 UTC, "about 250 px on a 360 px phone"; up to 255 px on a phone), so the menu and the cards show whole, and
// it takes every spare pixel of a taller page, so the pane's buttons sit right on the strip as board 1 draws them
// (review of #103, I1). On a phone the shell's menu cuts Settings in a box over 255 px high and under 280 px (its
// buttons grow there): a game that would land in between is held at 255 px (`capped`), and the pane takes the rest,
// at most 24 px more (review of #103, R1; a Framework row stops that cut).
// On a short page (the Site's frame, a phone with
// its browser bars) it gives way, down to 16 by 9, so the pane keeps its room (`--pane`, its whole height). A pane whose room inside
// its padding is 260 px or less (a pane up to about 280 px; a small frame, as on the site) puts the edition buttons
// one over the other, so neither name is cut while the pane is about 159 px wide or more.
const styles = `
html,body{margin:0;height:100%;background:#000}
.episode-page{position:fixed;inset:0;display:flex;flex-direction:column;background:#14151f;color:#fff;
font:500 16px/1.35 var(--automata-letters,'Noto Sans'),system-ui,-apple-system,"Segoe UI",sans-serif}
.episode-page{--pane:155px}
.episode-page .game{position:relative;flex:1 0 auto;overflow:hidden;
min-height:calc(min(100vw * 25 / 36, 255px, max(100vw * 9 / 16, 100dvh - 148px - var(--pane))) + 52px)}
@media (min-width:720px){.episode-page{--pane:225px}
.episode-page .game{min-height:calc(min(100vw * 25 / 36, max(100vw * 9 / 16, 100dvh - 116px - var(--pane))) + 52px)}}
.episode-page.capped .game{flex-grow:0;min-height:calc(255px + 52px)}
.episode-page.capped .edition-pane{flex-grow:1}
.episode-page .strip{flex:none;position:relative;min-width:0}
.edition-pane{flex:0 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;gap:8px;
padding:10px 16px;border-top:1px solid #2a2c38;background:#1b1d29;box-sizing:border-box;overflow:auto}
@media (orientation:landscape){
.episode-page{--column:min(69vw,calc((100dvh - 116px) * 16 / 9));
display:grid;grid-template:"game pane" minmax(0,1fr) "strip pane" auto / var(--column) minmax(0,1fr)}
.episode-page .game{grid-area:game;height:auto;min-height:0}
.episode-page .strip{grid-area:strip}
.edition-pane{grid-area:pane;justify-content:center;border-top:0;border-left:1px solid #2a2c38}}
@media (orientation:landscape) and (max-height:500px){
.episode-page{--column:min(69vw,calc((100dvh - 148px) * 16 / 9))}
.edition-pane{padding:8px 10px;gap:6px;justify-content:flex-start}
.edition-pane .pick{flex-direction:column;gap:5px}}
@media (min-width:720px) and (min-height:500px){.edition-pane{padding:24px;gap:14px}}
.edition-pane .label{font-weight:700;color:#c5c8d4;font-size:15px}
.edition-pane .pick{display:flex;gap:8px}
.edition-pane{container-type:inline-size}
@container (max-width:260px){.edition-pane .pick{flex-direction:column;gap:5px}}
.edition-pane button{min-height:48px;border-radius:10px;font:700 16px var(--automata-letters,'Noto Sans'),system-ui,sans-serif;
color:#fff;cursor:pointer;padding:2px 10px;display:flex;align-items:center;justify-content:center;gap:8px;text-align:center}
.edition-pane .pick button{flex:1;background:none;border:2px solid #5b6072}
.edition-pane .pick button i{width:14px;height:14px;border-radius:50%;border:2px solid currentColor;flex:none;box-sizing:border-box}
.edition-pane .pick button[aria-pressed=true]{background:#fff;color:#131a22;border-color:#fff}
.edition-pane .pick button[aria-pressed=true] i{background:currentColor;box-shadow:inset 0 0 0 2px #fff}
.edition-pane .break{border:0;background:#33374a;font-size:15px}
.edition-pane button:focus-visible{outline:3px solid #8fa8ff;outline-offset:2px}
.edition-pane .opens,.edition-pane .says{margin:0;color:#c5c8d4;font-size:14px;line-height:1.3}
.edition-pane .says{color:#ffe1dc}
.edition-pane .says:empty{display:none}
@media (max-width:497px),(max-height:500px){.edition-pane .opens{display:none}}
`

/** Makes a page part with a class, and puts it in `into`. */
function part<Tag extends keyof HTMLElementTagNameMap>(into: HTMLElement, tag: Tag, name = ''): HTMLElementTagNameMap[Tag] {
  const made = document.createElement(tag)
  if (name) made.className = name
  into.append(made)
  return made
}

/**
 * Lays the page out, the pane filled for `edition`, saying why when a break asked for was not done (`broke`). Gives
 * back where `startGame` puts them: the game's column (`root`) and the part under the pane for the controls strip.
 */
export function openPage(edition: EditionId, broke: BreakDone): { root: HTMLElement; strip: HTMLElement } {
  part(document.head, 'style').textContent = styles
  const page = part(document.body, 'div', 'episode-page') // not a landmark: the top bar stays the page's banner
  const root = part(page, 'div', 'game')
  const pane = part(page, 'section', 'edition-pane')
  const strip = part(page, 'div', 'strip')
  /** Keeps an upright phone's game out of the shell's 256 to 279 px band (above): measured grown, then held at 255. */
  const fit = (): void => {
    page.classList.remove('capped')
    const box = root.clientHeight - 52 // the top bar is 52 px
    page.classList.toggle('capped', innerWidth < 720 && innerHeight > innerWidth && box > 255 && box < 280)
  }
  fillPane(pane, edition, broke === 'kept-no-earlier' ? 'oneMoreStarFirst' : undefined, fit)
  const watch = new ResizeObserver(fit) // the page's size, and the strip's once the shell fills it
  for (const sized of [page, strip]) watch.observe(sized)
  return { root, strip }
}

/** The pane: "Your edition" and its two buttons, the line under them, "Break my newest save" and what it says. */
function fillPane(pane: HTMLElement, edition: EditionId, firstNote: string | undefined, dressed: () => void): void {
  const label = part(pane, 'span', 'label')
  label.id = 'edition-label'
  const pick = part(pane, 'div', 'pick')
  pick.setAttribute('role', 'group')
  pick.setAttribute('aria-labelledby', label.id)
  const buttons = editions.map((id) => {
    const button = part(pick, 'button')
    button.type = 'button'
    button.setAttribute('aria-pressed', String(id === edition))
    button.addEventListener('click', () => {
      if (id === edition) return
      keepEdition(localStorage, id)
      location.reload()
    })
    return { id, button }
  })
  const opens = part(pane, 'p', 'opens')
  const breaks = part(pane, 'button', 'break')
  breaks.type = 'button'
  const says = part(pane, 'p', 'says')
  says.setAttribute('role', 'status')
  let note = firstNote // the name of the words the pane says under the button, if any
  breaks.addEventListener('click', (event) => {
    if (askToBreak(localStorage)) return location.reload()
    note = 'nothingSavedYet'
    dress()
    // A mouse or a finger hands the keys back to the game at once; a key press keeps the focus where the keys are.
    if (event.detail > 0) breaks.blur()
  })
  // Once the game saves, what the line said no longer holds.
  events.on('saved', () => {
    note = undefined
    dress()
  })

  /** The words in the language now chosen. */
  function dress(): void {
    label.textContent = word('yourEdition')
    for (const { id, button } of buttons) {
      button.replaceChildren(document.createElement('i'), word(id))
    }
    opens.textContent = word('deluxeOpensNight')
    breaks.textContent = word('breakMyNewestSave')
    says.textContent = note ? word(note) : ''
    dressed() // the pane's words set its height upright
  }
  dress()
  // Keys pressed in the pane are the pane's, not the game's; Escape hands them back to the game.
  for (const type of ['keydown', 'keyup'] as const)
    pane.addEventListener(type, (event) => {
      event.stopPropagation()
      if (type === 'keydown' && event.key === 'Escape') (document.activeElement as HTMLElement | null)?.blur()
    })
  // The words follow the language the player picks (the shell sets the page's `lang`), and come once they are in.
  new MutationObserver(dress).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
}
