/// <reference types="vite/client" />
import '@fontsource/opendyslexic/400.css'
import '@fontsource/opendyslexic/700.css'
import type { installDemo, openControls } from './demo.ts'

const controlStyles = 'user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent'

const styles = (compactWidth: number) => `
body{margin:0;background:#14151f}
.online-page{position:fixed;inset:0;display:grid;grid-template-rows:minmax(0,1fr) auto auto;
  color:#fff;font:500 16px/1.25 var(--automata-letters,'Noto Sans'),system-ui,sans-serif}
.online-game,.online-strip{position:relative;min-width:0}
.online-tools,.online-tools span,.online-tools button{${controlStyles}}
.online-tools{display:flex;gap:12px;align-items:center;justify-content:center;padding:10px;
  background:#1b1d29;border-top:1px solid #383b4a}
.online-tools div{display:flex;gap:3px}
.online-tools button{min-height:44px;min-width:44px;border:none;border-radius:9px;padding:6px 14px;
  color:inherit;background:#35394e;cursor:pointer;font:inherit;font-weight:600}
.online-tools div button{flex:1;white-space:nowrap;border-radius:4px}
.online-tools div button:first-child{border-radius:10px 4px 4px 10px}
.online-tools div button:last-child{border-radius:4px 10px 10px 4px}
.online-tools button[aria-pressed=true]{background:#fff;color:#151728}
.online-tools button:focus-visible{outline:3px solid #90baff;outline-offset:2px;z-index:1}
@media(max-width:${compactWidth}px){
  .online-tools{display:grid;grid-template-columns:repeat(6,1fr);padding:2px 6px;gap:4px;
    align-content:center;text-align:center;font-size:14px;border:none}
  .online-tools span{grid-column:span 2}
  .online-tools div{grid-column:span 4}
  .online-tools button{padding:4px}
  .online-tools>button{grid-column:span 3}
  .online-tools button:focus-visible{outline-offset:-3px;outline-color:#739aff}
}
@media(orientation:landscape) and (max-width:719px){
  .online-page:has(.online-tools){grid-template-columns:minmax(0,1fr) min(55vw,360px);grid-template-rows:minmax(0,1fr) auto}
  .online-game{grid-column:1/-1}
  .online-page .online-tools{grid-column:2;grid-row:2}
}
.automata-shell .hud .slot.top-left{flex-direction:row;flex-wrap:wrap;max-width:calc(100% - 54px - 2em)}
.automata-shell .hud .chip.icon{padding-inline:.45em;gap:.4em}
.automata-shell .hud .chip.icon b{border-left:1px solid var(--line);padding-left:.4em}
`

function word(name: string): string {
  const words = (globalThis as { __automataWords?: Record<string, (inputs: object, options: {locale: string}) => string> }).__automataWords
  return words?.[name]?.({}, { locale: document.documentElement.lang || 'en' }) ?? name
}

export function openPage({ link, change, changes, embed }: Awaited<ReturnType<typeof installDemo>>) {
  const style = document.createElement('style')
  style.textContent = styles(800)
  document.head.append(style)
  const page = document.createElement('div')
  page.className = 'online-page'
  document.body.append(page)
  const root = document.createElement('div')
  root.className = 'online-game'
  const strip = document.createElement('div')
  strip.className = 'online-strip'
  page.append(root, strip)
  if (!embed) strip.before(makeTools({
    link, changes,
    setDelay: (delayMs) => change({ delayMs }),
    toggleCut: () => change({ cut: !link.cut }, false),
    breakMatch: () => change({ breakMatch: true }),
  }))
  return { root, strip }
}

type Controls = ReturnType<typeof openControls>

function preventSelection(event: Event) {
  event.preventDefault()
}

export function openControlsPane(controls: Controls, { siteTheme, language }: { siteTheme: boolean; language?: string | null }) {
  if (language === 'es' || language === 'en') document.documentElement.lang = language
  document.addEventListener('contextmenu', preventSelection)
  document.addEventListener('selectstart', preventSelection)
  const style = document.createElement('style')
  style.textContent = styles(559) + `
html,body{${controlStyles}}
.online-tools{box-sizing:border-box;min-height:100dvh;border:0;color:white;font:500 14px/1.25 system-ui,sans-serif}
.online-tools div button{flex:auto}
@media(min-width:560px) and (max-width:719px){
  .online-tools{gap:6px;padding:10px 6px;font-size:13px}
  .online-tools button{padding-inline:4px}
}
`
  if (siteTheme) style.textContent += `
body{background:#112f2c}
.online-tools{background:#112f2c;color:#fbe6a0}
.online-tools span{color:#b5af7d}
.online-tools button{background:#1f3a33}
.online-tools button[aria-pressed=true]{background:#e2b540;color:#112f2c}
.online-tools button:focus-visible{outline-color:#fbe6a0}
@media(max-width:559px){.online-tools button[aria-pressed=true]:focus-visible{outline-color:#112f2c}}
`
  document.head.append(style)
  document.body.append(makeTools(controls))
}

function makeTools({ link, changes, setDelay, toggleCut, breakMatch }: Omit<Controls, 'close'>) {
  const tools = document.createElement('section')
  tools.className = 'online-tools'
  const label = document.createElement('span')
  const group = document.createElement('div')
  label.id = 'slow-line'
  group.setAttribute('role', 'group')
  group.setAttribute('aria-labelledby', label.id)
  tools.append(label, group)
  function button(parent: HTMLElement, click: () => void) {
    const element = document.createElement('button')
    element.type = 'button'
    element.onclick = (event) => {
      click()
      if (event.detail) element.blur()
    }
    parent.append(element)
    return element
  }
  const choices = ([0, 100, 250] as const).map((delayMs) =>
    ({ delayMs, element: button(group, () => setDelay(delayMs)) }))
  const cut = button(tools, toggleCut)
  const split = button(tools, breakMatch)
  function refresh() {
    label.textContent = word('slowLine')
    for (const { delayMs, element } of choices) {
      element.textContent = delayMs ? delayMs + ' ms' : word('none')
      element.setAttribute('aria-pressed', String(link.delayMs === delayMs))
    }
    cut.textContent = word('cutLine')
    cut.setAttribute('aria-pressed', String(link.cut))
    split.textContent = word('breakMatch')
  }
  for (const type of ['keydown', 'keyup'] as const) tools.addEventListener(type, (event) => {
    event.stopPropagation()
    if (event.key === 'Escape') (document.activeElement as HTMLElement)?.blur()
  })
  changes.addEventListener('change', refresh)
  new MutationObserver(refresh).observe(document.documentElement, { attributeFilter: ['lang'] })
  refresh()
  return tools
}
