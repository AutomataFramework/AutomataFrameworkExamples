// The number, kept in save slot "auto" with the framework's saves, which key it by the game's id: on Ruken several
// games can share one site and one storage.
import type { State, createSaves } from '@automataframework/core'
import type { Play } from '../play/play.ts'

const SLOT = 'auto'

export function counterSave(saves: ReturnType<typeof createSaves>): { load(): number; keep(state: State<Play>): boolean } {
  return {
    load() {
      const read = saves.read(SLOT)
      if (!read.ok) return 0
      const count = (read.value.game as Partial<Play> | null)?.count
      return typeof count === 'number' && Number.isInteger(count) && count >= 0 ? count : 0
    },
    keep(state) {
      try {
        return saves.write(SLOT, state).ok
      } catch {
        return false
      }
    },
  }
}
