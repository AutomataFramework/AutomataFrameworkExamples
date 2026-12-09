// Which machine runs which case. Piece 1 runs on a GPU pod; when a measured run passes the job's time limit, its cases
// are split here across up to 3 pods (the pod limit). Piece 2, the Ruken test game, runs on a GitHub runner in CI's
// `ruken` job. A test checks every case sits in exactly one piece.
export const pieces: string[][] = [
  [
    'core/window-waits-for-click-to-try',
    'core/window-plays-pauses-and-resumes',
    'core/window-plays-on-a-phone',
    'core/language-first-then-menu',
    'core/plays-pauses-and-mixes-sound',
    'core/phone-asks-to-turn-sideways',
    'core/debug-window-opens',
    'core/moves-by-keys',
    'core/moves-by-mouse-and-trackpad',
    'core/moves-by-pad',
    'core/moves-by-touch',
    'core/remaps-a-button',
    'core/controls-strip-move-with-anything-phone',
    'core/controls-strip-move-with-anything-tablet',
    'core/controls-strip-move-with-anything-computer',
    'core/controls-strip-open-a-window-phone',
    'core/controls-strip-open-a-window-tablet',
    'core/controls-strip-open-a-window-computer',
    'core/controls-strip-page-around-the-game-phone',
    'core/controls-strip-page-around-the-game-tablet',
    'core/controls-strip-page-around-the-game-computer',
    'core/splash-holds-then-moves-on-phone',
    'core/splash-holds-then-moves-on-tablet',
    'core/splash-holds-then-moves-on-computer',
    'core/uses-a-layout',
    'core/adds-a-second-key',
    'core/easier-jumps-early-and-taps-run',
    'core/palette-colours-the-square',
    'core/colours-and-letters-change-the-menu-phone',
    'core/colours-and-letters-change-the-menu-tablet',
    'core/colours-and-letters-change-the-menu-computer',
    'core/on-screen-buttons-fade-phone',
    'core/on-screen-buttons-fade-tablet',
    'core/controls-strip-settings-for-everyone-phone',
    'core/controls-strip-settings-for-everyone-tablet',
    'core/controls-strip-settings-for-everyone-computer',
    'core/collects-stars-seen-apart-phone',
    'core/collects-stars-seen-apart-tablet',
    'core/collects-stars-seen-apart-computer',
    'core/star-saves-then-comes-back-phone',
    'core/star-saves-then-comes-back-tablet',
    'core/star-saves-then-comes-back-computer',
    'core/saves-into-a-slot-and-loads-it-phone',
    'core/saves-into-a-slot-and-loads-it-tablet',
    'core/saves-into-a-slot-and-loads-it-computer',
    'core/two-saves-side-by-side-then-one-deleted-phone',
    'core/two-saves-side-by-side-then-one-deleted-tablet',
    'core/two-saves-side-by-side-then-one-deleted-computer',
    'core/controls-strip-save-and-come-back-phone',
    'core/controls-strip-save-and-come-back-tablet',
    'core/controls-strip-save-and-come-back-computer',
    'core/music-and-sounds-seen-apart-phone',
    'core/music-and-sounds-seen-apart-tablet',
    'core/music-and-sounds-seen-apart-computer',
    'core/music-fades-between-rooms-phone',
    'core/music-fades-between-rooms-tablet',
    'core/music-fades-between-rooms-computer',
    'core/save-in-garden-loads-garden-music-phone',
    'core/save-in-garden-loads-garden-music-tablet',
    'core/save-in-garden-loads-garden-music-computer',
    'core/pause-keeps-music-and-sound-screen-mixes-phone',
    'core/pause-keeps-music-and-sound-screen-mixes-tablet',
    'core/pause-keeps-music-and-sound-screen-mixes-computer',
    'core/stick-comes-to-the-thumb-phone',
    'core/stick-comes-to-the-thumb-tablet',
    'core/controls-strip-music-and-sounds-phone',
    'core/controls-strip-music-and-sounds-tablet',
    'core/controls-strip-music-and-sounds-computer',
    'splat/shows-on-phone',
    'splat/shows-on-tablet',
    'splat/shows-on-computer',
  ],
  [
    'ruken/loads-on-phone',
    'ruken/loads-on-tablet',
    'ruken/loads-on-computer',
    'ruken/keeps-save-across-pass',
    'ruken/save-kept-apart-by-game',
    'ruken/pad-moves-and-adds',
    'ruken/keys-move-and-add-once',
    'ruken/touch-drags-and-taps',
    'ruken/plays-without-storage-or-pads',
    'ruken/two-players-see-each-other',
    'ruken/alone-then-try-again',
    'ruken/seen-apart',
  ],
]

/** The ids in piece `n` (counted from 1), or why there is no such piece. */
export function piece(n: number): string[] {
  const ids = pieces[n - 1]
  if (!ids) throw new Error(`There is no piece ${n}; there are ${pieces.length}.`)
  return ids
}

/** Every way the pieces and the cases disagree: a case in no piece or in two, or a piece naming a case that is gone. */
export function pieceProblems(caseIds: string[], list: string[][] = pieces): string[] {
  const problems: string[] = []
  for (const id of caseIds) {
    const count = list.filter((p) => p.includes(id)).length
    if (count !== 1) problems.push(`${id} is in ${count} pieces; it must be in exactly one (harness/pieces.ts).`)
  }
  for (const id of list.flat()) if (!caseIds.includes(id)) problems.push(`harness/pieces.ts names ${id}, which is not a case.`)
  return problems
}
