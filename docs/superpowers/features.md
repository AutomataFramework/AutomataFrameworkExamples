# Feature map

Every journey a person takes through the examples, one row each, with the harness case that proves it. A reviewer and
a walk use this as their list of journeys (`review`). `tests/feature-map.test.ts` fails when a row names a case or a
file that is not there, or when a harness case has no row. A new case gets a row in the pull request that adds it.

Cases run with `pnpm harness` (`pnpm test:ruken` for the Ruken pieces). The newcomer's whole path (`pnpm newcomer`) is
a script, not a case, so it has no row here.

## The first examples (`1a`)

| Journey | Case file | Case |
| --- | --- | --- |
| The window opens at its size, painted dark blue | `harness/cases/1a/first-four.ts` | `1a/open-a-window` |
| A box and a circle are drawn in their colours and places | `harness/cases/1a/first-four.ts` | `1a/draw-shapes` |
| A finger dragged right on a phone moves the square right | `harness/cases/1a/first-four.ts` | `1a/move-by-touch` |
| A gamepad's left stick moves the square right | `harness/cases/1a/first-four.ts` | `1a/move-by-gamepad` |
| The game from one line plays to a win on a small phone, by touch | `harness/cases/1a/starter.ts` | `1a/starter-wins-on-phone` |

## The Ruken test game (`ruken`)

| Journey | Case file | Case |
| --- | --- | --- |
| The game opens on a phone, says it is online, and nothing covers anything | `harness/cases/ruken/loads.ts` | `ruken/loads-on-phone` |
| The same on a tablet | `harness/cases/ruken/loads.ts` | `ruken/loads-on-tablet` |
| The same on a computer | `harness/cases/ruken/loads.ts` | `ruken/loads-on-computer` |
| A pad's stick moves the square and its A button adds one | `harness/cases/ruken/controls.ts` | `ruken/pad-moves-and-adds` |
| Arrows move the square; Tab shows the button; Space and Enter add one each | `harness/cases/ruken/controls.ts` | `ruken/keys-move-and-add-once` |
| A finger or the mouse drags the square, and a tap adds one | `harness/cases/ruken/controls.ts` | `ruken/touch-drags-and-taps` |
| With no storage and no pads the game still opens and plays | `harness/cases/ruken/controls.ts` | `ruken/plays-without-storage-or-pads` |
| Two players in the room see each other move | `harness/cases/ruken/room.ts` | `ruken/two-players-see-each-other` |
| With no room the game plays alone, and "Try again" finds the room | `harness/cases/ruken/room.ts` | `ruken/alone-then-try-again` |
| Looked at twice, 3 seconds apart: a moved square has moved and the number holds | `harness/cases/ruken/live.ts` | `ruken/seen-apart` |
| A save is kept when the game opens with a new pass | `harness/cases/ruken/saves.ts` | `ruken/keeps-save-across-pass` |
| Another game on the same host does not see this game's save | `harness/cases/ruken/saves.ts` | `ruken/save-kept-apart-by-game` |

## The splat spike (`splat`)

| Journey | Case file | Case |
| --- | --- | --- |
| A room and a little walking figure show on a phone, the figure's limbs move, and the frame time is measured | `harness/cases/splat/shows.ts` | `splat/shows-on-phone` |
| The same on a tablet | `harness/cases/splat/shows.ts` | `splat/shows-on-tablet` |
| The same on a computer | `harness/cases/splat/shows.ts` | `splat/shows-on-computer` |
