import { describe, expect, test } from 'bun:test'
import { type KeyValue, createSaves, newState } from '../../../spikes/ruken-test-game/src/framework.ts'
import { makeGame } from '../../../spikes/ruken-test-game/src/features/play/play.ts'
import { counterSave } from '../../../spikes/ruken-test-game/src/features/save/save.ts'

const memory = (): KeyValue & { data: Map<string, string> } => {
  const data = new Map<string, string>()
  return { data, get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v), remove: (k) => void data.delete(k) }
}
const stateWith = (count: number) => newState(makeGame(count, () => []), { players: 1, seed: 1 })
const saveOn = (store: KeyValue, id = 'ruken-test-game') => counterSave(createSaves(store, id, () => 1))

describe('the kept number', () => {
  test('a kept 3 comes back as 3, and an empty slot gives 0', () => {
    const store = memory()
    expect(saveOn(store).load()).toBe(0)
    expect(saveOn(store).keep(stateWith(3))).toBe(true)
    expect(saveOn(store).load()).toBe(3)
  })

  test('damaged text gives 0, and the next keep works', () => {
    const store = memory()
    store.set('automata:ruken-test-game:save:auto', '{not json')
    expect(saveOn(store).load()).toBe(0)
    expect(saveOn(store).keep(stateWith(1))).toBe(true)
    expect(saveOn(store).load()).toBe(1)
  })

  test("another game's save gives 0", () => {
    const store = memory()
    saveOn(store, 'other-game').keep(stateWith(5))
    expect(saveOn(store).load()).toBe(0)
  })

  test('a store that throws on set makes keep false, and nothing throws', () => {
    const store = memory()
    store.set = () => {
      throw new Error('full')
    }
    expect(saveOn(store).keep(stateWith(2))).toBe(false)
    expect(saveOn(store).load()).toBe(0)
  })
})
