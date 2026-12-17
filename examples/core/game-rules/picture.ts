import { clear2D, drawCircle2D, drawLine2D, drawRect2D, drawText2D, view2D } from '@automataframework/2d'
import { type RuleMemory, type RulesFile, type Vector2D, content, flagOf, itemCountOf } from '@automataframework/core'
import './room.css'
import english from './messages/en.json' with { type: 'json' }
import spanish from './messages/es.json' with { type: 'json' }

// On upright touch screens the shell raises the play area above the stick. Centre this room in
// the full box instead. Only the drawing and the shell's marker use the offset.
let verticalOffset = 0
export const pictureY = (y: number) => y + verticalOffset
const rect = (x: number, y: number, width: number, height: number, color: string) =>
  drawRect2D(x, pictureY(y), width, height, color)
const circle = (x: number, y: number, radius: number, color: string) => drawCircle2D(x, pictureY(y), radius, color)
const line = (x: number, y: number, endX: number, endY: number, color: string) =>
  drawLine2D(x, pictureY(y), endX, pictureY(endY), color)

// Extend both repeating patterns past the 640 by 360 room when the screen grows.
function landscape(): void {
  const { left, right, top, bottom } = view2D()
  verticalOffset = (top + bottom - 360) / 2
  clear2D('#1a1f3a')
  for (let x = Math.floor(left / 160) * 160; x < right; x += 160) {
    for (let y = Math.floor((top - verticalOffset) / 120) * 120; y < 150; y += 120) {
      circle(x + 20, y + 30, 1.4, '#999fc4')
      circle(x + 96, y + 14, 1, '#a3a5b0')
      circle(x + 132, y + 70, 1.2, '#757b9d')
      circle(x + 58, y + 96, 0.9, '#818494')
    }
  }
  for (let row = 0; row < 42; row++) {
    rect(left, 150 + row * 3, right - left, 3, `rgba(44,52,98,${row / 41})`)
  }
  rect(left, 276, right - left, 8, '#3e5b3f')
  rect(left, 284, right - left, bottom - pictureY(284), '#26332b')
  for (let x = Math.floor(left / 80) * 80; x < right; x += 80) {
    for (let y = 304; pictureY(y) < bottom; y += 40) {
      for (const side of [-3, 3]) {
        line(x + 15 + side, y, x + 15, y - 6, '#34473a')
        line(x + 55 + side, y + 14, x + 55, y + 9, '#34473a')
      }
    }
  }
}

function key(): void {
  for (let radius = 26; radius > 0; radius -= 4) circle(120, 236, radius, 'rgba(255,212,92,0.06)')
  circle(108, 236, 10, '#8a6320')
  circle(108, 236, 9, '#d9a441')
  circle(108, 236, 3.5, '#26332b')
  rect(116, 233, 28, 6, '#d9a441')
  rect(134, 239, 4, 7, '#d9a441')
  rect(140, 239, 4, 9, '#d9a441')
}

function gate(open: boolean, locked: boolean): void {
  for (const x of [456, 544]) {
    rect(x, 172, 20, 104, '#6b7180')
    rect(x - 4, 166, 28, 10, '#80869a')
  }
  rect(603, 212, 3, 64, '#9aa6b4')
  for (let row = 0; row < 16; row++)
    rect(606, 214 + row, 16 + Math.abs(row - 8) * 0.75, 1, open ? '#4ade80' : '#3a5a46')
  if (open) {
    rect(476, 182, 68, 94, 'rgba(255,241,184,0.55)')
    for (let row = 0; row < 47; row++)
      rect(476, 182 + row * 2, 68, 2, `rgba(83,113,119,${row / 54})`)
    for (let depth = 0; depth < 14; depth++) {
      const top = 184 + depth * 10 / 14
      for (const x of [475 - depth, 544 + depth]) {
        rect(x, top, 1, 276 + depth / 7 - top, '#4a2e14')
        if (depth > 0 && depth < 13) rect(x, top + 1, 1, 274 + depth / 7 - top, '#7a4e24')
      }
    }
    return
  }
  rect(475, 183, 70, 94, '#4a2e14')
  for (const x of [477, 511]) {
    rect(x, 185, 32, 90, '#8a5a2b')
    for (const offset of [9, 20]) rect(x + offset, 186, 2, 88, '#6e4520')
  }
  for (const y of [206, 252]) rect(476, y, 68, 6, '#3b3f4a')
  circle(510, 222, 9, '#c9ccd6')
  circle(510, 222, 6, '#8a5a2b')
  rect(500, 226, 20, 16, '#c9ccd6')
  circle(510, 233, 2.5, '#3b3f4a')
  if (locked) for (const side of [-1, 1]) {
    for (const offset of [-30, 0, 30])
      line(510 + side * 58, 230 + offset, 510 + side * 68, 230 + offset * 1.15, '#ff8f8f')
  }
}

function ring(radius: number, width: number, progress = 1): void {
  const steps = Math.ceil(Math.PI * radius)
  for (let index = 0; index < steps; index++) {
    const angle = 2 * Math.PI * index / steps
    circle(300 + radius * Math.sin(angle), 206 - radius * Math.cos(angle), width / 2,
      index / steps < progress ? '#ffd45c' : '#3a3f52')
  }
}

function bell(memory: RuleMemory, tick: number, open: boolean): void {
  const burst = tick - Number(memory.qualities['burstTick'])
  const elapsed = tick - Number(memory.fired['bell-chime'])
  const wait = content<RulesFile>('rules').rules.find((rule) => rule.id === 'bell-chime')?.cooldownTicks
  const cooling = !open && wait !== undefined && elapsed < wait
  if (open) for (let radius = burst < 90 ? 58 : 40; radius > 0; radius -= 4)
    circle(300, 206, radius, 'rgba(255,212,92,0.055)')
  if (burst < 90) {
    const scale = Math.min(1, 0.65 + burst / 36)
    ring(44 * scale, 5)
    ring(66 * scale, 3)
    for (const [x, y] of [[222, 146], [378, 146], [199, 218], [401, 218], [300, 119]] as const) {
      for (let offset = -8; offset <= 8; offset++)
        circle(x, y + offset, 4 / (1 + Math.abs(offset) / 2), '#fff3b0')
      rect(x - 9, y - 1, 18, 2, '#fff3b0')
    }
  } else if (cooling) ring(34, 5, elapsed / wait)
  rect(286, 236, 28, 40, '#59607a')
  rect(278, 230, 44, 8, '#6d7592')
  for (const x of [284, 312]) rect(x, 178, 4, 52, '#6d7592')
  rect(284, 178, 32, 4, '#6d7592')
  circle(300, 226, 4, '#9a6d1d')
  for (const inset of [0, 2]) {
    const gold = inset === 0 ? '#9a6d1d' : cooling ? '#a59a7a' : '#f2c14e'
    circle(300, 202, 19 - inset, gold)
    rect(281 + inset, 202, 38 - 2 * inset, 16, gold)
    for (let row = 0; row < 6 - inset; row++) rect(281 - row + inset, 218 + row, 38 + 2 * (row - inset), 1, gold)
  }
}

export function drawRoom(memory: RuleMemory, tick: number, at: Vector2D): void {
  landscape()
  const open = flagOf(memory, 'gateOpen')
  if (!itemCountOf(memory, 'key')) key()
  bell(memory, tick, open)
  gate(open, tick - Number(memory.fired['locked-gate']) < 180)
  rect(at.x, at.y, 34, 34, '#ffe92e')
  rect(at.x, at.y + 28, 34, 6, '#d4c020')
  const words = document.documentElement.lang === 'es' ? spanish : english
  for (const [x, label] of [[120, words.keys], [300, words.bell], [510, words.gate]] as const)
    drawText2D(label, x, pictureY(291), { size: 15, color: '#9aa6b4', align: 'center' })
}
