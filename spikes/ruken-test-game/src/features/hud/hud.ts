// The words and buttons around the canvas, as plain page elements: the room line, the number, the big button and
// "Try again". Space and Enter on the focused button are kept from clicking it, because the game already reads those
// keys as "add"; a click or a tap is the button's own.
import { type RoomView, roomLine } from '../room/room.ts'

export function createHud(doc: Document): {
  showCount(n: number): void
  showRoom(view: RoomView): void
  onAdd(fn: () => void): void
  onRetry(fn: () => void): void
} {
  const find = <T extends HTMLElement>(id: string) => doc.getElementById(id) as T
  const line = find('room-line')
  const count = find('count')
  const add = find<HTMLButtonElement>('add')
  const retry = find<HTMLButtonElement>('retry')
  add.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') event.preventDefault()
  })
  add.addEventListener('keyup', (event) => {
    if (event.key === ' ') event.preventDefault()
  })
  return {
    showCount: (n) => void (count.textContent = String(n)),
    showRoom(view) {
      line.textContent = roomLine(view)
      retry.hidden = view.status !== 'alone'
    },
    onAdd: (fn) => add.addEventListener('click', fn),
    onRetry: (fn) => retry.addEventListener('click', fn),
  }
}
