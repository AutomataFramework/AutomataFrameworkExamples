/// <reference types="vite/client" />
import '@fontsource/opendyslexic/400.css'
import '@fontsource/opendyslexic/700.css'

// Keep the scores above the race and leave the bottom edge for the touch controls and scoring pop-up.
const style = document.createElement('style')
style.textContent = `
.automata-shell .hud .slot.top-left {flex-direction:row; flex-wrap:wrap; max-width:calc(100% - 48px - 2em)}
.automata-shell .hud .chip.icon {padding-inline:.5em}
.automata-shell .hud .chip.icon b {border-left:1px solid var(--line); padding-left:.4em}
@container (max-width:599px) {
  .automata-shell .hud .slot.top-left {display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); font-size:min(.85em,16px)}
  .automata-shell .hud .chip.icon {justify-content:space-between}
  .automata-shell .hud .mark {min-width:0}
  .automata-shell .hud .mark svg {flex:none}
  .automata-shell .popup {font-size:min(1em,16px); gap:.5em; padding-inline:.6em}
  .automata-shell .popup .lbl {min-width:0; overflow-wrap:anywhere}
  .automata-shell.readable .join footer button {font-size:min(.9em,16px); flex-basis:auto}
  .automata-shell.readable .hud .chip.icon {flex-direction:column; gap:0; padding:.25em}
  .automata-shell.readable .hud .chip.icon b {border:0; padding:0}
  .automata-shell.readable .hud .mark {font-size:min(1em,3.8cqw)}
}
@container (max-height:256px) {
  .automata-shell .hud .slot.top-left {top:8px; font-size:min(1em,18px)}
  .automata-shell .popup {font-size:min(1em,17px); padding-block:3px; gap:.5em}
  .automata-shell .popup .mark {white-space:nowrap}
  .automata-shell.readable .join .place {font-size:min(2.2cqw,15px); gap:6px}
}
.automata-shell.readable .join .pill {display:flex; align-items:center; gap:.35em; text-align:center}
`
document.head.append(style)
