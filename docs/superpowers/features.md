# Feature map

Every journey a person takes through the examples, one row each, with the harness case that proves it. A reviewer and
a walk use this as their list of journeys (`review`). `tests/feature-map.test.ts` fails when a row names a case or a
file that is not there, or when a harness case has no row. A new case gets a row in the pull request that adds it.

Cases run with `pnpm harness` (`pnpm test:ruken` for the Ruken pieces).

## Core: the page around the game (`core`, step 1: `examples/core/page-around-the-game`)

| Journey | Case file | Case |
| --- | --- | --- |
| The language is asked first; Español puts the menu and the game's own HUD in Spanish | `harness/cases/core/page-around-the-game.ts` | `core/language-first-then-menu` |
| New game plays (seconds count, dots move, seen 3 s apart); Escape pauses; Settings, Sound shows the mixer | `harness/cases/core/page-around-the-game.ts` | `core/plays-pauses-and-mixes-sound` |
| A phone held upright is asked to turn sideways first; "Play upright anyway" reaches the menu | `harness/cases/core/page-around-the-game.ts` | `core/phone-asks-to-turn-sideways` |
| `?debug` opens the debug window, which lists what it watches; without it there is none | `harness/cases/core/page-around-the-game.ts` | `core/debug-window-opens` |

## Core: the game loop and its state (`core`, step 2: `examples/core/open-a-window`)

| Journey | Case file | Case |
| --- | --- | --- |
| Opened fresh, the window waits, its first frame dimmed, under "Click to try", with the bar above it (name, Full screen, Mute, See the code); after the click it plays | `harness/cases/core/open-a-window.ts` | `core/window-waits-for-click-to-try` |
| The window plays by itself: the seconds count and the balls move, seen 3 s apart; Escape stops the loop and Resume starts it | `harness/cases/core/open-a-window.ts` | `core/window-plays-pauses-and-resumes` |
| On a phone held upright, "Play upright anyway" opens the window, which plays | `harness/cases/core/open-a-window.ts` | `core/window-plays-on-a-phone` |

## Core: input (`core`, step 3: `examples/core/move-with-anything`)

| Journey | Case file | Case |
| --- | --- | --- |
| The arrow keys move the square, seen 3 s apart; Space changes its colour once a press and the HUD counts it | `harness/cases/core/move-with-anything.ts` | `core/moves-by-keys` |
| A two-finger scroll moves the square, a held click pulls it, a right click or Control and a click changes its colour; the page neither scrolls nor zooms | `harness/cases/core/move-with-anything.ts` | `core/moves-by-mouse-and-trackpad` |
| A gamepad's left stick moves the square and A changes its colour once a press | `harness/cases/core/move-with-anything.ts` | `core/moves-by-pad` |
| On a tablet, a held finger pulls the square, the on-screen stick pushes it and the on-screen button changes its colour | `harness/cases/core/move-with-anything.ts` | `core/moves-by-touch` |
| Controls moves "Change colour" from Space to C; C works and Space does not; "Put the controls back" undoes it | `harness/cases/core/move-with-anything.ts` | `core/remaps-a-button` |

## Core: accessibility and settings (`core`, step 4: `examples/core/settings-for-everyone`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the small phone, the splash cannot be skipped for 2 s and says nothing of skipping; then it can; left alone it moves on at 4 s | `harness/cases/core/settings-for-everyone.ts` | `core/splash-holds-then-moves-on-phone` |
| The same on the tablet | `harness/cases/core/settings-for-everyone.ts` | `core/splash-holds-then-moves-on-tablet` |
| The same on the computer | `harness/cases/core/settings-for-everyone.ts` | `core/splash-holds-then-moves-on-computer` |
| Controls flips to "Letter keys", shows its keys and uses it; D walks and K jumps, after a reload too; back on Normal, K no longer jumps | `harness/cases/core/settings-for-everyone.ts` | `core/uses-a-layout` |
| Controls gives Jump a second key, X; the line says so; Space and X both jump; "Put Jump back" leaves Space only | `harness/cases/core/settings-for-everyone.ts` | `core/adds-a-second-key` |
| A jump pressed just before landing is lost under Normal and counts under Easier; one press of Shift keeps Run on | `harness/cases/core/settings-for-everyone.ts` | `core/easier-jumps-early-and-taps-run` |
| On the small phone, "Red is hard to see" and "Dyslexia-friendly letters" change the menu's colours and letters, seen 0.5 s and 3.5 s after | `harness/cases/core/settings-for-everyone.ts` | `core/colours-and-letters-change-the-menu-phone` |
| The same on the tablet | `harness/cases/core/settings-for-everyone.ts` | `core/colours-and-letters-change-the-menu-tablet` |
| The same on the computer | `harness/cases/core/settings-for-everyone.ts` | `core/colours-and-letters-change-the-menu-computer` |
| A palette changes the colour that matters: the square is yellow on Normal, blue under "Red is hard to see", orange under "Blue is hard to see", and the sky stays | `harness/cases/core/settings-for-everyone.ts` | `core/palette-colours-the-square` |
| On the small phone, in play the on-screen buttons are full 0.5 s after a touch and at 30% 3.5 s after it; a touch brings them back | `harness/cases/core/settings-for-everyone.ts` | `core/on-screen-buttons-fade-phone` |
| The same on the tablet | `harness/cases/core/settings-for-everyone.ts` | `core/on-screen-buttons-fade-tablet` |

## Core: saves (`core`, step 5: `examples/core/save-and-come-back`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the small phone, a new game plays: the walking square moves, seen 0.5 s and 3.5 s apart, and the HUD counts a star | `harness/cases/core/save-and-come-back.ts` | `core/collects-stars-seen-apart-phone` |
| The same on the tablet | `harness/cases/core/save-and-come-back.ts` | `core/collects-stars-seen-apart-tablet` |
| The same on the computer | `harness/cases/core/save-and-come-back.ts` | `core/collects-stars-seen-apart-computer` |
| On the small phone, a star shows the saving sign and writes the Autosave, pausing writes nothing; after a reload Continue shows the Autosave first with a real picture, the stars and a play time, and picking it puts the square back | `harness/cases/core/save-and-come-back.ts` | `core/star-saves-then-comes-back-phone` |
| The same on the tablet | `harness/cases/core/save-and-come-back.ts` | `core/star-saves-then-comes-back-tablet` |
| The same on the computer | `harness/cases/core/save-and-come-back.ts` | `core/star-saves-then-comes-back-computer` |
| On the small phone, from pause Save into Save 2; after playing on, Load Save 2 asks first, then puts the game back with the same state hash | `harness/cases/core/save-and-come-back.ts` | `core/saves-into-a-slot-and-loads-it-phone` |
| The same on the tablet | `harness/cases/core/save-and-come-back.ts` | `core/saves-into-a-slot-and-loads-it-tablet` |
| The same on the computer | `harness/cases/core/save-and-come-back.ts` | `core/saves-into-a-slot-and-loads-it-computer` |
| On the small phone, Save 2 is made, then saved over (it asks first; "Keep it" changes nothing, "Save over it" writes the new place); the Autosave and the newer Save 2 show side by side, the Autosave first, each with its picture; deleting Save 2 asks first, then its card reads "Empty" | `harness/cases/core/save-and-come-back.ts` | `core/two-saves-side-by-side-then-one-deleted-phone` |
| The same on the tablet | `harness/cases/core/save-and-come-back.ts` | `core/two-saves-side-by-side-then-one-deleted-tablet` |
| The same on the computer | `harness/cases/core/save-and-come-back.ts` | `core/two-saves-side-by-side-then-one-deleted-computer` |

## Core: sound (`core`, step 6: `examples/core/music-and-sounds`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the small phone, a new game plays in the Garden: the walking square moves, seen 0.5 s and 3.5 s apart, the HUD says "♫ Garden", and a caught star chimes and is counted | `harness/cases/core/music-and-sounds.ts` | `core/music-and-sounds-seen-apart-phone` |
| The same on the tablet | `harness/cases/core/music-and-sounds.ts` | `core/music-and-sounds-seen-apart-tablet` |
| The same on the computer | `harness/cases/core/music-and-sounds.ts` | `core/music-and-sounds-seen-apart-computer` |
| On the small phone, walking into the Cave changes the HUD to "♫ Cave" and fades the Garden's music into the Cave's, both heard part way at equal power, with the dripping under it; walking back, the Garden's music picks up where it left off | `harness/cases/core/music-and-sounds.ts` | `core/music-fades-between-rooms-phone` |
| The same on the tablet | `harness/cases/core/music-and-sounds.ts` | `core/music-fades-between-rooms-tablet` |
| The same on the computer | `harness/cases/core/music-and-sounds.ts` | `core/music-fades-between-rooms-computer` |
| On the small phone, a star caught in the Garden saves the game there; after a walk into the Cave, Main menu, Continue and the Autosave bring back the Garden and its music | `harness/cases/core/music-and-sounds.ts` | `core/save-in-garden-loads-garden-music-phone` |
| The same on the tablet | `harness/cases/core/music-and-sounds.ts` | `core/save-in-garden-loads-garden-music-tablet` |
| The same on the computer | `harness/cases/core/music-and-sounds.ts` | `core/save-in-garden-loads-garden-music-computer` |
| On the small phone, pause keeps the music playing; Sound shows the four sliders and Mute; the Background sound slider turns its bus down; Mute silences everything | `harness/cases/core/music-and-sounds.ts` | `core/pause-keeps-music-and-sound-screen-mixes-phone` |
| The same on the tablet | `harness/cases/core/music-and-sounds.ts` | `core/pause-keeps-music-and-sound-screen-mixes-tablet` |
| The same on the computer | `harness/cases/core/music-and-sounds.ts` | `core/pause-keeps-music-and-sound-screen-mixes-computer` |
| On the small phone, a thumb put down on the game brings the on-screen stick to it, and pushing it left walks the square left | `harness/cases/core/music-and-sounds.ts` | `core/stick-comes-to-the-thumb-phone` |
| The same on the tablet | `harness/cases/core/music-and-sounds.ts` | `core/stick-comes-to-the-thumb-tablet` |

## Core: the controls strip under every example (`core`, Framework spec criterion 17)

| Journey | Case file | Case |
| --- | --- | --- |
| Move with anything, on the small phone: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-move-with-anything-phone` |
| Move with anything, on the tablet: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-move-with-anything-tablet` |
| Move with anything, on the computer: the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-move-with-anything-computer` |
| Open a window, on the small phone: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-open-a-window-phone` |
| Open a window, on the tablet: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-open-a-window-tablet` |
| Open a window, on the computer: the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-open-a-window-computer` |
| The page around the game, on the small phone: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-page-around-the-game-phone` |
| The page around the game, on the tablet: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-page-around-the-game-tablet` |
| The page around the game, on the computer: the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-page-around-the-game-computer` |
| Settings for everyone, on the small phone: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-settings-for-everyone-phone` |
| Settings for everyone, on the tablet: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-settings-for-everyone-tablet` |
| Settings for everyone, on the computer: the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-settings-for-everyone-computer` |
| Save and come back, on the small phone: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-save-and-come-back-phone` |
| Save and come back, on the tablet: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-save-and-come-back-tablet` |
| Save and come back, on the computer: the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-save-and-come-back-computer` |
| Music and sounds, on the small phone: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-music-and-sounds-phone` |
| Music and sounds, on the tablet: the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-music-and-sounds-tablet` |
| Music and sounds, on the computer: the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-music-and-sounds-computer` |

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
