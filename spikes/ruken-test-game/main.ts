// Wiring only: the one file that touches the window and the page. Keys, a gamepad, a drag and the big button all
// arrive as the game's two actions, "move" and "add" (controls.json), through the framework's input reader.
import { run } from '@automataframework/2d'
import { type Controls, type Manifest, content, createSaves, defaultBindings } from '@automataframework/core'
import { browserStore, readInputs } from '@automataframework/core/browser'
import { roomEndpoint } from './src/config.ts'
import { createHud } from './src/features/hud/hud.ts'
import { makeGame } from './src/features/play/play.ts'
import { colyseusJoin } from './src/features/room/colyseus.ts'
import { createRoomLink } from './src/features/room/room.ts'
import { counterSave } from './src/features/save/save.ts'

const manifest = (await (await fetch('automata.json')).json()) as Manifest
const save = counterSave(createSaves(browserStore(), manifest.id, Date.now))

const link = createRoomLink({
  join: colyseusJoin(roomEndpoint(location)),
  now: () => performance.now(),
  after: (ms, fn) => void setTimeout(fn, ms),
})
const hud = createHud(document)
link.subscribe((view) => hud.showRoom(view))
hud.onRetry(() => link.retry())
Object.assign(window, { __room: () => link.view() })

// A frame whose browser refuses gamepads (a strict policy, an old browser) still plays by keys and touch.
const pads = (): (Gamepad | null)[] => {
  try {
    return navigator.getGamepads()
  } catch {
    return []
  }
}

const canvas = document.getElementById('game') as HTMLCanvasElement
let input: ReturnType<typeof readInputs> | undefined

// A drag on the game becomes a push on the "move" stick: the farther the drag, the faster the square goes.
let dragFrom: [number, number] | null = null
const push = (x: number, y: number) => {
  if (dragFrom === null) return
  const [dx, dy] = [(x - dragFrom[0]) / 40, (y - dragFrom[1]) / 40]
  const length = Math.max(1, Math.hypot(dx, dy))
  input?.touch('move', [dx / length, dy / length])
}
canvas.addEventListener('pointerdown', (e) => ((dragFrom = [e.clientX, e.clientY]), push(e.clientX, e.clientY)))
window.addEventListener('pointermove', (e) => push(e.clientX, e.clientY))
const letGo = () => ((dragFrom = null), input?.touch('move', false))
window.addEventListener('pointerup', letGo)
window.addEventListener('pointercancel', letGo)
hud.onAdd(() => (input?.touch('add', true), input?.touch('add', false)))

const startCount = save.load()
hud.showCount(startCount)
const game = makeGame(startCount, () => link.view().others)
let shown = startCount

link.start()
run(
  {
    ...game,
    update(state) {
      const controls = content<Controls>('controls')
      input ??= readInputs(controls, defaultBindings(controls), { events: window, pads })
      const next = game.update(state, input.read())
      if (next.game.count !== shown) {
        shown = next.game.count
        save.keep(next)
        hud.showCount(shown)
      }
      link.moveTo({ x: next.game.x, y: next.game.y })
      return next
    },
  },
  { canvas },
)
