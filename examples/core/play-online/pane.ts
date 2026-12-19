/// <reference types="vite/client" />
import '@fontsource/opendyslexic/400.css'
import '@fontsource/opendyslexic/700.css'
import type { installDemo } from './demo.ts'

const styles = `
body{margin:0;background:#14151f}
.online-page{position:fixed;inset:0;display:grid;grid-template-rows:minmax(0,1fr) auto auto;
  color:#fff;font:500 16px/1.25 var(--automata-letters,'Noto Sans'),system-ui,sans-serif}
.online-game,.online-strip{position:relative;min-width:0}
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
@media(max-width:800px){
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
  .online-tools{grid-column:2;grid-row:2}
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
  style.textContent = styles
  document.head.append(style)
  const page = document.createElement('div')
  page.className = 'online-page'
  document.body.append(page)
  const root = document.createElement('div')
  root.className = 'online-game'
  const strip = document.createElement('div')
  strip.className = 'online-strip'
  page.append(root, strip)
  if (embed) return { root, strip }

  const tools = document.createElement('section')
  tools.className = 'online-tools'
  strip.before(tools)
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
    ({ delayMs, element: button(group, () => change({ delayMs })) }))
  const cut = button(tools, () => change({ cut: !link.cut }))
  const split = button(tools, () => change({ breakMatch: true }))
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
  return { root, strip }
}
