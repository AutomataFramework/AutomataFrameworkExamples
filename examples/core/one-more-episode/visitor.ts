// What the page outside the game keeps for this visitor, in the browser's storage: the edition they picked, and the
// one-time ask to break their newest save at the next start. The game's own saves are the framework's: each slot is
// `automata:<game>:save:<slot>`, and the save before its newest is under the same name with `:before` after it.

/** The part of the browser's storage this file uses, so a test can hand it a plain stand-in. */
export type Kept = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const editions = ['standard', 'deluxe'] as const
export type EditionId = (typeof editions)[number]

const game = 'one-more-episode'
const editionKey = `${game}:edition`
const breakKey = `${game}:break`
const slots = ['auto', '1', '2', '3']
const saveKey = (slot: string): string => `automata:${game}:save:${slot}`

/** The edition this visitor picked last; Deluxe until they pick, so a first visit can play every episode that is out. */
export function editionKept(kept: Kept): EditionId {
  const picked = kept.getItem(editionKey)
  return editions.find((id) => id === picked) ?? 'deluxe'
}

/** Remembers the edition picked, for the next start. */
export const keepEdition = (kept: Kept, edition: EditionId): void => kept.setItem(editionKey, edition)

/** When a save's text says it was saved, or -1 for text that does not read. */
function savedAt(text: string): number {
  try {
    const at = (JSON.parse(text) as { savedAt?: unknown }).savedAt
    return typeof at === 'number' ? at : -1
  } catch {
    return -1
  }
}

/** The slot whose save is newest, or undefined when nothing is saved. A slot whose text does not read comes last. */
export function newestSlot(kept: Kept): string | undefined {
  const held = slots.flatMap((slot) => {
    const text = kept.getItem(saveKey(slot))
    return text ? [{ slot, at: savedAt(text) }] : []
  })
  return held.toSorted((one, two) => two.at - one.at)[0]?.slot
}

/** Asks for the newest save to be broken at the next start. False, and nothing asked, when nothing is saved yet. */
export function askToBreak(kept: Kept): boolean {
  if (newestSlot(kept) === undefined) return false
  kept.setItem(breakKey, 'yes')
  return true
}

/** What a start did with a break asked for: nothing was asked, the newest save was broken, or it was kept whole. */
export type BreakDone = 'not-asked' | 'broken' | 'kept-no-earlier'

/**
 * At a start, before the game reads its saves (and after the save made as the page left): when a break was asked for,
 * cuts the newest save's text in half, as a page that closed while it was writing would leave it. It breaks only a
 * save whose slot keeps one from before it that reads, so the game always has one to offer; else it breaks nothing.
 * The ask is used once.
 */
export function breakIfAsked(kept: Kept): BreakDone {
  if (kept.getItem(breakKey) === null) return 'not-asked'
  kept.removeItem(breakKey)
  const slot = newestSlot(kept)
  const text = slot === undefined ? null : kept.getItem(saveKey(slot))
  const earlier = slot === undefined ? null : kept.getItem(`${saveKey(slot)}:before`)
  if (slot === undefined || text === null || earlier === null || savedAt(earlier) < 0) return 'kept-no-earlier'
  kept.setItem(saveKey(slot), text.slice(0, Math.floor(text.length / 2)))
  return 'broken'
}
