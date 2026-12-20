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
| A phone held upright is asked to turn sideways first when the game does not grow (Music and sounds); "Play upright anyway" reaches the menu | `harness/cases/core/page-around-the-game.ts` | `core/phone-asks-to-turn-sideways` |
| `?debug` opens the debug window, which lists what it watches; without it there is none | `harness/cases/core/page-around-the-game.ts` | `core/debug-window-opens` |

## Core: the game loop and its state (`core`, step 2: `examples/core/open-a-window`)

| Journey | Case file | Case |
| --- | --- | --- |
| Opened fresh, the window waits, its first frame dimmed, under "Click to try", with the bar above it (name, Full screen, Mute, See the code); after the click it plays | `harness/cases/core/open-a-window.ts` | `core/window-waits-for-click-to-try` |
| The window plays by itself: the seconds count and the balls move, seen 3 s apart; Escape stops the loop and Resume starts it | `harness/cases/core/open-a-window.ts` | `core/window-plays-pauses-and-resumes` |
| On a phone held upright, the window (which grows both ways) opens without asking to turn, and plays | `harness/cases/core/open-a-window.ts` | `core/window-plays-on-a-phone` |
| With SwiftShader, the slow-device notice fills the game with OK in view before play (360 by 640 and 1280 by 720) or the menu (640 by 360). OK leads to play without a popup | `harness/cases/core/slow-device.ts` | `core/slow-device-before-menu-and-play` |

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

For 1,000 seeds, [the star tests](../../tests/examples/save-and-come-back.test.ts) check that each star starts
on screen at least three square widths away and that loading a save repeats the next placement.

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

## Core: languages (`core`, step 7: `examples/core/say-hello`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the small phone, after "Pick your language", Play starts the game: walking, the square or the star count changes, seen 0.5 s and 3.5 s apart, under the HUD's "Stars" and "Hello! Collect the stars." | `harness/cases/core/say-hello.ts` | `core/say-hello-seen-apart-phone` |
| The same on the tablet | `harness/cases/core/say-hello.ts` | `core/say-hello-seen-apart-tablet` |
| The same on the computer | `harness/cases/core/say-hello.ts` | `core/say-hello-seen-apart-computer` |
| On the small phone, the menu title's computed font names Noto Sans first, and the page has it loaded | `harness/cases/core/say-hello.ts` | `core/say-hello-menu-in-noto-sans-phone` |
| The same on the tablet | `harness/cases/core/say-hello.ts` | `core/say-hello-menu-in-noto-sans-tablet` |
| The same on the computer | `harness/cases/core/say-hello.ts` | `core/say-hello-menu-in-noto-sans-computer` |
| On the small phone, picking Español asks "¿Seguir en Español?" with a count lower 3 s later; Keep keeps Spanish, and the HUD reads "Estrellas" and the greeting in Spanish | `harness/cases/core/say-hello.ts` | `core/say-hello-keeps-spanish-phone` |
| The same on the tablet | `harness/cases/core/say-hello.ts` | `core/say-hello-keeps-spanish-tablet` |
| The same on the computer | `harness/cases/core/say-hello.ts` | `core/say-hello-keeps-spanish-computer` |
| On the small phone, picking 日本語 and waiting 10 s with no answer brings English back | `harness/cases/core/say-hello.ts` | `core/say-hello-japanese-runs-out-phone` |
| The same on the tablet | `harness/cases/core/say-hello.ts` | `core/say-hello-japanese-runs-out-tablet` |
| The same on the computer | `harness/cases/core/say-hello.ts` | `core/say-hello-japanese-runs-out-computer` |
| On the small phone, 日本語 picked and kept shows the HUD's word, the greeting and the pause screen's words in Japanese, with no blank box; its pack and two font files are each fetched once, at the pick, not before | `harness/cases/core/say-hello.ts` | `core/say-hello-keeps-japanese-phone` |
| The same on the tablet | `harness/cases/core/say-hello.ts` | `core/say-hello-keeps-japanese-tablet` |
| The same on the computer | `harness/cases/core/say-hello.ts` | `core/say-hello-keeps-japanese-computer` |
| On the small phone, the same for 한국어, in Korean | `harness/cases/core/say-hello.ts` | `core/say-hello-keeps-korean-phone` |
| The same on the tablet | `harness/cases/core/say-hello.ts` | `core/say-hello-keeps-korean-tablet` |
| The same on the computer | `harness/cases/core/say-hello.ts` | `core/say-hello-keeps-korean-computer` |
| On the small phone, Español kept, then the page loaded again, starts in Spanish with no question | `harness/cases/core/say-hello.ts` | `core/say-hello-reload-keeps-language-phone` |
| The same on the tablet | `harness/cases/core/say-hello.ts` | `core/say-hello-reload-keeps-language-tablet` |
| The same on the computer | `harness/cases/core/say-hello.ts` | `core/say-hello-reload-keeps-language-computer` |
| On the small phone, a star caught, then Español picked and kept from pause: Resume brings back the square where it was and the count as it was | `harness/cases/core/say-hello.ts` | `core/say-hello-language-from-pause-keeps-place-phone` |
| The same on the tablet | `harness/cases/core/say-hello.ts` | `core/say-hello-language-from-pause-keeps-place-tablet` |
| The same on the computer | `harness/cases/core/say-hello.ts` | `core/say-hello-language-from-pause-keeps-place-computer` |

## Core: record and replay (`core`, step 8: `examples/core/record-and-replay`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the small phone, a new game plays: the walking square moves, seen 0.5 s and 3.5 s apart, under the HUD's "Gates 0 / 3" | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-seen-apart-phone` |
| The same on the tablet | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-seen-apart-tablet` |
| The same on the computer | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-seen-apart-computer` |
| On the small phone, a round played to the flag shows the win card with "Watch the replay" first; the replay has three dots, its count goes 0, 1, 2, 3 as each dot is passed, it ends on the round's own hash, a jump back lowers the count, and closing lands on the win card | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-watches-the-round-phone` |
| The same on the tablet | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-watches-the-round-tablet` |
| The same on the computer | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-watches-the-round-computer` |
| On the small phone, the replay at Fast runs about twice the ticks a second of Normal, so it ends sooner | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-fast-ends-sooner-phone` |
| The same on the tablet | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-fast-ends-sooner-tablet` |
| The same on the computer | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-fast-ends-sooner-computer` |
| On the small phone, Accessibility opens as four closed drop-downs; Game speed under Playing set to 50% halves the ticks in 3 s | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-game-speed-half-phone` |
| The same on the tablet | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-game-speed-half-tablet` |
| The same on the computer | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-game-speed-half-computer` |
| On the small phone, the game runs at half speed for about 20 ticks at the flag; with Less motion on it never slows | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-slow-moment-phone` |
| The same on the tablet | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-slow-moment-tablet` |
| The same on the computer | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-slow-moment-computer` |
| On the small phone, and in the 212 px box (640 by 360), the replay's bar sits under the picture and inside the game | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-bar-clear-of-picture-phone` |
| The same on the tablet | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-bar-clear-of-picture-tablet` |
| The same on the computer | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-bar-clear-of-picture-computer` |
| On the small phone, with the three gates passed, the square standing under the flag's cloth and clear of its pole does not win; touching the pole does | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-flag-wins-where-drawn-phone` |
| The same on the tablet | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-flag-wins-where-drawn-tablet` |
| The same on the computer | `harness/cases/core/record-and-replay.ts` | `core/record-and-replay-flag-wins-where-drawn-computer` |

## Core: content files (`core`, step 9: `examples/core/change-it-live`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the small phone, a new game plays under the HUD's "Stars 0 / 3": the walking square moves, seen 0.5 s and 3.5 s apart, and the pane says "All good." | `harness/cases/core/change-it-live.ts` | `core/change-it-live-seen-apart-phone` |
| The same on the tablet | `harness/cases/core/change-it-live.ts` | `core/change-it-live-seen-apart-tablet` |
| The same on the computer | `harness/cases/core/change-it-live.ts` | `core/change-it-live-seen-apart-computer` |
| On the small phone, with one star caught, picking "Busy day" gives nine stars and a faster square (pixels a tick read before and after); the star caught stays caught and the square stays where it was | `harness/cases/core/change-it-live.ts` | `core/change-it-live-busy-day-phone` |
| The same on the tablet | `harness/cases/core/change-it-live.ts` | `core/change-it-live-busy-day-tablet` |
| The same on the computer | `harness/cases/core/change-it-live.ts` | `core/change-it-live-busy-day-computer` |
| On the small phone, picking "One with a mistake" shows "Line 7:" with its plain-words fix and "The game keeps the last good file.", line 7 marked in view; the square keeps its speed | `harness/cases/core/change-it-live.ts` | `core/change-it-live-mistake-named-phone` |
| The same on the tablet | `harness/cases/core/change-it-live.ts` | `core/change-it-live-mistake-named-tablet` |
| The same on the computer | `harness/cases/core/change-it-live.ts` | `core/change-it-live-mistake-named-computer` |
| On the small phone, typing 9 for the speed in the text is taken ("All good.", 9 pixels a tick); the keys typed never move the square | `harness/cases/core/change-it-live.ts` | `core/change-it-live-typed-speed-phone` |
| The same on the tablet | `harness/cases/core/change-it-live.ts` | `core/change-it-live-typed-speed-tablet` |
| The same on the computer | `harness/cases/core/change-it-live.ts` | `core/change-it-live-typed-speed-computer` |
| On the small phone, and in the 212 px box (640 by 360), the pane, game and controls strip fit without overlap. The drop-down, the text and the line are whole, under the game when upright | `harness/cases/core/change-it-live.ts` | `core/change-it-live-pane-beside-game-phone` |
| The same on the tablet upright and sideways (1024 by 768) | `harness/cases/core/change-it-live.ts` | `core/change-it-live-pane-beside-game-tablet` |
| The same on the computer, including 1280 by 720 | `harness/cases/core/change-it-live.ts` | `core/change-it-live-pane-beside-game-computer` |
| In portrait frames from 310 × 594 through 690 × 829, the editor gets at least 256 px below the game and controls. The game can shrink to 190 px and stops at 255 px below 498 px wide or 684 px tall. In landscape, including 590 × 360 and 800 × 600, the pane gets at least 256 px beside the game. “One with a mistake” and its full status fit. The menu is checked in English and Spanish, including larger Spanish text. The controls stay visible in full screen both ways and the square starts clear of the stick | `harness/cases/core/pane-examples-upright.ts` | `core/pane-examples-upright-change-it-live` |
| On the small phone, with keys alone Tab reaches the drop-down (its arrows change the file, not the square), then the text; Escape hands the keys back to the game | `harness/cases/core/change-it-live.ts` | `core/change-it-live-keys-alone-phone` |
| The same on the tablet | `harness/cases/core/change-it-live.ts` | `core/change-it-live-keys-alone-tablet` |
| The same on the computer, using B to select Busy day on macOS | `harness/cases/core/change-it-live.ts` | `core/change-it-live-keys-alone-computer` |
| On the small phone, a ready-made file that does not come puts the drop-down back and says so; picked again it is taken; of two picks the later wins | `harness/cases/core/change-it-live.ts` | `core/change-it-live-file-did-not-come-phone` |
| The same on the tablet | `harness/cases/core/change-it-live.ts` | `core/change-it-live-file-did-not-come-tablet` |
| The same on the computer | `harness/cases/core/change-it-live.ts` | `core/change-it-live-file-did-not-come-computer` |

## Core: episodes and editions (`core`, step 10: `examples/core/one-more-episode`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the small phone, a new game plays Morning under the HUD's "Stars 0" and "Morning": the walking square moves, seen 0.5 s and 3.5 s apart | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-seen-apart-phone` |
| The same on the tablet | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-seen-apart-tablet` |
| The same on the computer | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-seen-apart-computer` |
| On the small phone, as Deluxe, three stars lead to "Play next episode"; Night starts with "Stars 3" under a different sky, and a reload with Continue keeps it | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-deluxe-plays-night-phone` |
| The same on the tablet | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-deluxe-plays-night-tablet` |
| The same on the computer | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-deluxe-plays-night-computer` |
| On the small phone, as Standard, three stars lead to "Not in your edition." with nothing to play; after picking Deluxe and Continue the third star leads on to Night | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-standard-stops-at-night-phone` |
| The same on the tablet | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-standard-stops-at-night-tablet` |
| The same on the computer | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-standard-stops-at-night-computer` |
| On the small phone, after Night the screen says "Coming soon. Check back later!" | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-winter-coming-soon-phone` |
| The same on the tablet | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-winter-coming-soon-tablet` |
| The same on the computer | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-winter-coming-soon-computer` |
| On the small phone, after two stars "Break my newest save" then Continue asks "Autosave is damaged"; "Not now" leaves the menu as it was, "Load the earlier save" plays on with 2 stars | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-break-offers-earlier-phone` |
| The same on the tablet | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-break-offers-earlier-tablet` |
| The same on the computer | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-break-offers-earlier-computer` |
| On the small phone, with nothing saved, "Break my newest save" says "Nothing is saved yet. Collect a star first." and the page stays | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-break-with-nothing-saved-phone` |
| The same on the tablet | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-break-with-nothing-saved-tablet` |
| The same on the computer | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-break-with-nothing-saved-computer` |
| On the small phone, with one star saved and the game left from the menu, "Break my newest save" breaks nothing and says to collect one more star first; Continue still plays with the star | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-break-needs-an-earlier-save-phone` |
| The same on the tablet | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-break-needs-an-earlier-save-tablet` |
| The same on the computer | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-break-needs-an-earlier-save-computer` |
| On the small phone, and in the 212 px box (640 by 360), the pane, game and controls strip fit without overlap. The edition buttons and the break button are whole, under the game when upright | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-pane-beside-game-phone` |
| The same on the tablet upright and sideways (1024 by 768) | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-pane-beside-game-tablet` |
| The same on the computer, including 1280 by 720 | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-pane-beside-game-computer` |
| “Deluxe also opens the second episode, Night.” fits from 498 px wide when taller than 500 px, including 522 × 714 and 662 × 663. It stays hidden on narrow or short pages such as 310 × 594 and 590 × 360. Upright, the game takes spare height, avoiding 256–279 px on phones, and the pane sits just above the controls. The menu is checked in English and Spanish, including larger Spanish text. The controls stay visible in full screen both ways and the square starts clear of the stick | `harness/cases/core/pane-examples-upright.ts` | `core/pane-examples-upright-one-more-episode` |
| On the small phone, with keys alone Tab reaches Standard, Deluxe and "Break my newest save"; keys there never move the square; Escape hands the keys back to the game | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-keys-alone-phone` |
| The same on the tablet | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-keys-alone-tablet` |
| The same on the computer | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-keys-alone-computer` |
| At Bigger text 2 with the dyslexia-friendly letters, in the 212 px box and on a small phone held upright, every star is drawn clear of the HUD's chips | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-stars-clear-of-hud` |
| In a narrow landscape frame (pane about 205 px wide), "Standard" and "Deluxe" stack, each whole and uncut | `harness/cases/core/one-more-episode.ts` | `core/one-more-episode-narrow-pane` |

## Little helpers (`core`, step 10a, `examples/core/little-helpers`)

| Journey | Case file | Case |
| --- | --- | --- |
| Carry the star to the door and leave before time runs out. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-door` |
| Check the hearts and watch the square move and the countdown change on the phone. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-seen-apart-phone` |
| Check the hearts and watch the square move and the countdown change on the tablet. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-seen-apart-tablet` |
| Check the hearts and watch the square move and the countdown change on the computer. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-seen-apart-computer` |
| Dash, interrupt a hold, open the chest, catch the star and hit the spike using keys. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-every-state-by-keys` |
| Dash, interrupt a hold, open the chest, catch the star and hit the spike using a gamepad. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-every-state-by-pad` |
| Dash, interrupt a hold, open the chest, catch the star and hit the spike using phone touch controls. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-every-state-by-touch-phone` |
| Dash, interrupt a hold, open the chest, catch the star and hit the spike using tablet touch controls. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-every-state-by-touch-tablet` |
| Save while opening on the phone, reload and finish the partial hold. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-save-while-opening-phone` |
| Save while opening on the tablet, reload and finish the partial hold. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-save-while-opening-tablet` |
| Save while opening on the computer, reload and finish the partial hold. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-save-while-opening-computer` |
| Lose three hearts on the phone and replay to the same state hash. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-same-replay-phone` |
| Lose three hearts on the tablet and replay to the same state hash. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-same-replay-tablet` |
| Lose three hearts on the computer and replay to the same state hash. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-same-replay-computer` |
| At 360 × 640 check the HUD, disjoint 44 px touch targets and the opening ring. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-phone-upright-en-normal` |
| At Bigger text 2 the timer clears Dash and Pause, and both markers still work. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-phone-upright-bt2` |
| In the 183 px box the HUD clears the stick. Hold Open by touch, then read the sign and walk away to see its message. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-phone-sideways-touch` |
| In the 183 px box the Hold chip and leader clear the action bar. Hold E, read the sign and walk away to reveal the message. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-phone-sideways-keyboard-hold` |
| At 820 × 1180 tap the chest marker and hold Open above Dash. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-tablet-upright` |
| At 1024 × 768 open the chest and read the sign using the touch row. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-tablet-sideways` |
| At 1280 × 720 cycle with Tab, hold E and check the hint and object clearances. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-computer-keyboard` |
| Read the Spanish HUD and open the chest by touch at Bigger text 2. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-spanish-upright` |
| In Spanish hold E in the 183 px box. Mantener clears the HUD and the sign. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-spanish-keys` |
| Repeat in Spanish at Bigger text 2. The Hold chip clears the bar and both objects. | `harness/cases/core/little-helpers.ts` | `core/little-helpers-spanish-keys-bigger` |

## Core game rules (`core`, step 10a-events, `examples/core/game-rules`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the upright and sideways phone, take the key, ring the bell and open the gate by touch. The HUD and hints clear the controls even in the 212 px box. | `harness/cases/core/game-rules.ts` | `core/game-rules-phone` |
| On the upright phone, the Spanish labels fit at Bigger text. | `harness/cases/core/game-rules.ts` | `core/game-rules-spanish` |
| Try the locked gate on the upright tablet. Turn sideways and ring twice during the cooldown, then again when ready. | `harness/cases/core/game-rules.ts` | `core/game-rules-tablet` |
| Walk to the bell with the gamepad stick and hold A for one chime. | `harness/cases/core/game-rules.ts` | `core/game-rules-pad` |
| Use arrows, E and the mouse in the sideways phone box with the keyboard hint. | `harness/cases/core/game-rules.ts` | `core/game-rules-keyboard` |
| Save from pause, reload the page and load from pause. The gate stays open and its firing tick stays unchanged after Use. | `harness/cases/core/game-rules.ts` | `core/game-rules-load` |
| On the computer the Rules tab shows all five winners in order, including the celebration when both bell rules are ready. | `harness/cases/core/game-rules.ts` | `core/game-rules-debug` |

## Play online (`core`, step 10b-o, `examples/core/play-online`)

The [controls tests](../../tests/examples/play-online.test.ts) check that a separate controls frame
shares delay across both windows and sends cuts and mismatches to Window 2.

| Journey | Case file | Case |
| --- | --- | --- |
| Every core example restores 50 seeded snapshots and matches uninterrupted play after replay. | `harness/cases/core/rollback-parity.ts` | `core/rollback-parity` |
| Join by code, ready both windows, race with delay and recover from a mismatch and a cut line on the phone. | `harness/cases/core/play-online.ts` | `core/play-online-phone` |
| Join by code, ready both windows, race with delay and recover from a mismatch and a cut line on the tablet. | `harness/cases/core/play-online.ts` | `core/play-online-tablet` |
| Join by code, ready both windows, race with delay and recover from a mismatch and a cut line on the computer. | `harness/cases/core/play-online.ts` | `core/play-online-computer` |
| Keep the controls strip visible before and after starting on the phone. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-play-online-phone` |
| Keep the controls strip visible before and after starting on the tablet. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-play-online-tablet` |
| Keep the controls strip visible before and after starting on the computer. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-play-online-computer` |

## Play together (`core`, step 10b-l, `examples/core/play-together`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the phone, tap to join and ready, hold to leave, then race with keys and two gamepads. Check the scorer and change players from pause. | `harness/cases/core/play-together.ts` | `core/play-together-phone` |
| On the tablet, count down, move three figures independently, catch a star and swap players before resuming. | `harness/cases/core/play-together.ts` | `core/play-together-tablet` |
| On the computer, check each player's movement, score and controls, then resume with Players 2, 3 and 4. | `harness/cases/core/play-together.ts` | `core/play-together-computer` |

## Core: fill the whole screen (`core`, step 10c: `examples/core/wide-world`)

| Journey | Case file | Case |
| --- | --- | --- |
| On the small phone, a new game plays under the HUD's "Stars 0": holding right, the square walks, seen 0.5 s and 3.5 s apart | `harness/cases/core/wide-world.ts` | `core/wide-world-seen-apart-phone` |
| The same on the tablet | `harness/cases/core/wide-world.ts` | `core/wide-world-seen-apart-tablet` |
| The same on the computer | `harness/cases/core/wide-world.ts` | `core/wide-world-seen-apart-computer` |
| On the small phone, sideways and upright, the picture covers the game's box to the pixel, the part always seen is whole in it, and no corner is black | `harness/cases/core/wide-world.ts` | `core/wide-world-fills-its-box-phone` |
| The same on the tablet | `harness/cases/core/wide-world.ts` | `core/wide-world-fills-its-box-tablet` |
| The same on the computer | `harness/cases/core/wide-world.ts` | `core/wide-world-fills-its-box-computer` |
| On the small phone, sideways and upright, a tap on the on-screen "Lines" draws a dashed line round a box of the game's own shape, whole on screen; a second tap takes it away | `harness/cases/core/wide-world.ts` | `core/wide-world-lines-phone` |
| The same on the tablet | `harness/cases/core/wide-world.ts` | `core/wide-world-lines-tablet` |
| On the computer, L and then a pad's Y each turn "Lines" on and off, the box of the game's own shape whole on screen | `harness/cases/core/wide-world.ts` | `core/wide-world-lines-computer` |
| In English, in the example's 212 px box (640 by 360), the menu does not scroll and "New game" and "Settings" are each whole | `harness/cases/core/wide-world.ts` | `core/wide-world-menu-fits-in-212-box-en` |
| In Spanish, in the example's 212 px box (640 by 360), the menu does not scroll and "Juego nuevo" and "Ajustes" are each whole | `harness/cases/core/wide-world.ts` | `core/wide-world-menu-fits-in-212-box-es` |
| On the small phone, in the example's 212 px box (640 by 360), the stick, "Jump" and "Lines" are each whole and no two meet | `harness/cases/core/wide-world.ts` | `core/wide-world-controls-apart-in-212-box-phone` |
| The same on the tablet | `harness/cases/core/wide-world.ts` | `core/wide-world-controls-apart-in-212-box-tablet` |
| With four extra test actions at 360 by 640 and 640 by 360, Jump is larger than the five buttons on two rings around it. All six fit clear of each other, the stick, Stars, Pause and the starting square | `harness/cases/core/wide-world-arc.ts` | `core/wide-world-six-button-arc` |
| On the small phone, a walk to the flag wins; its replay, watched sideways and then upright, ends on the round's own state hash both times | `harness/cases/core/wide-world.ts` | `core/wide-world-same-replay-two-shapes-phone` |
| The same on the tablet | `harness/cases/core/wide-world.ts` | `core/wide-world-same-replay-two-shapes-tablet` |
| The same on the computer | `harness/cases/core/wide-world.ts` | `core/wide-world-same-replay-two-shapes-computer` |

## Core: the controls strip under every example (`core`, Framework spec criterion 17)

| Journey | Case file | Case |
| --- | --- | --- |
| Change it live, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-change-it-live-phone` |
| Change it live, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-change-it-live-tablet` |
| Change it live, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-change-it-live-computer` |
| Move with anything, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-move-with-anything-phone` |
| Move with anything, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-move-with-anything-tablet` |
| Move with anything, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-move-with-anything-computer` |
| One more episode, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-one-more-episode-phone` |
| One more episode, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-one-more-episode-tablet` |
| One more episode, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-one-more-episode-computer` |
| Open a window, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-open-a-window-phone` |
| Open a window, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-open-a-window-tablet` |
| Open a window, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-open-a-window-computer` |
| The page around the game, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-page-around-the-game-phone` |
| The page around the game, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-page-around-the-game-tablet` |
| The page around the game, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-page-around-the-game-computer` |
| Settings for everyone, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-settings-for-everyone-phone` |
| Settings for everyone, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-settings-for-everyone-tablet` |
| Settings for everyone, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-settings-for-everyone-computer` |
| Save and come back, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-save-and-come-back-phone` |
| Save and come back, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-save-and-come-back-tablet` |
| Save and come back, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-save-and-come-back-computer` |
| Music and sounds, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-music-and-sounds-phone` |
| Music and sounds, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-music-and-sounds-tablet` |
| Music and sounds, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-music-and-sounds-computer` |
| Say hello, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-say-hello-phone` |
| Say hello, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-say-hello-tablet` |
| Say hello, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-say-hello-computer` |
| Record and replay, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-record-and-replay-phone` |
| Record and replay, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-record-and-replay-tablet` |
| Record and replay, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-record-and-replay-computer` |
| Little helpers keeps the controls strip below the game on the phone. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-little-helpers-phone` |
| Little helpers keeps the controls strip below the game on the tablet. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-little-helpers-tablet` |
| Little helpers keeps the controls strip below the game on the computer. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-little-helpers-computer` |
| Game rules on the phone keeps the Touch strip below the game after the first press. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-game-rules-phone` |
| Game rules on the tablet keeps the Touch strip below the game after the first press. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-game-rules-tablet` |
| Game rules on the computer keeps the Keyboard and mouse strip below the game after the first press. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-game-rules-computer` |
| Wide world, on the small phone: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-wide-world-phone` |
| Wide world, on the tablet: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Touch slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-wide-world-tablet` |
| Wide world, on the computer: before the first press the hint floats in a bar at the bottom of the game and the strip is blank; then the "Controls" strip sits under the game at its fixed height, on the Keyboard and mouse slide, seen 0.5 s and 3.5 s after it opens | `harness/cases/core/controls-banner.ts` | `core/controls-strip-wide-world-computer` |
| Play together keeps the controls strip below the game on the phone. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-play-together-phone` |
| Play together keeps the controls strip below the game on the tablet. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-play-together-tablet` |
| Play together keeps the controls strip below the game on the computer. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-play-together-computer` |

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

## Game pieces and paths (step 14)

| Journey | Case file | Case |
| --- | --- | --- |
| Land a small hit and a big hit and check the health bar by touch on a phone. | `harness/cases/core/game-pieces.ts` | `core/take-a-hit-phone` |
| Land a small hit and a big hit and check the health bar by touch on a tablet. | `harness/cases/core/game-pieces.ts` | `core/take-a-hit-tablet` |
| Land a small hit and a big hit and check the health bar with keys and a mouse. | `harness/cases/core/game-pieces.ts` | `core/take-a-hit-computer` |
| Land a small hit and a big hit and check the health bar with a gamepad. | `harness/cases/core/game-pieces.ts` | `core/take-a-hit-pad` |
| Check the cover hint and controls strip for take-a-hit on the phone. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-take-a-hit-phone` |
| Check the cover hint and controls strip for take-a-hit on the tablet. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-take-a-hit-tablet` |
| Check the cover hint and controls strip for take-a-hit on the computer. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-take-a-hit-computer` |
| Save at the lamp, cross the door, leave the credits and start fresh by touch on a phone. | `harness/cases/core/game-pieces.ts` | `core/checkpoints-and-doors-phone` |
| Save at the lamp, cross the door, let the credits finish and start fresh by touch on a tablet. | `harness/cases/core/game-pieces.ts` | `core/checkpoints-and-doors-tablet` |
| Save at the lamp, cross the door, leave the credits and start fresh with keys and a mouse. | `harness/cases/core/game-pieces.ts` | `core/checkpoints-and-doors-computer` |
| Save at the lamp, cross the door, leave the credits and start fresh with a gamepad. | `harness/cases/core/game-pieces.ts` | `core/checkpoints-and-doors-pad` |
| Check the cover hint and controls strip for checkpoints-and-doors on the phone. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-checkpoints-and-doors-phone` |
| Check the cover hint and controls strip for checkpoints-and-doors on the tablet. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-checkpoints-and-doors-tablet` |
| Check the cover hint and controls strip for checkpoints-and-doors on the computer. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-checkpoints-and-doors-computer` |
| Collect three gems, open a target and check the resume countdown by touch on a phone. | `harness/cases/core/game-pieces.ts` | `core/signs-and-fair-play-phone` |
| Collect three gems, open a target and check the resume countdown by touch on a tablet. | `harness/cases/core/game-pieces.ts` | `core/signs-and-fair-play-tablet` |
| Collect three gems, open a target and check the resume countdown with keys and a mouse. | `harness/cases/core/game-pieces.ts` | `core/signs-and-fair-play-computer` |
| Collect three gems, open a target and check the resume countdown with a gamepad. | `harness/cases/core/game-pieces.ts` | `core/signs-and-fair-play-pad` |
| Keep the sign clear of Gems and Pause at the largest text size in landscape in English and Spanish. | `harness/cases/core/game-pieces-layout.ts` | `core/signs-and-fair-play-bigger-text` |
| Check the cover hint and controls strip for signs-and-fair-play on the phone. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-signs-and-fair-play-phone` |
| Check the cover hint and controls strip for signs-and-fair-play on the tablet. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-signs-and-fair-play-tablet` |
| Check the cover hint and controls strip for signs-and-fair-play on the computer. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-signs-and-fair-play-computer` |
| Buy bread and help the baker to unlock the festival by touch on a phone. | `harness/cases/core/game-pieces.ts` | `core/a-day-in-town-phone` |
| Buy bread and help the baker to unlock the festival by touch on a tablet. | `harness/cases/core/game-pieces.ts` | `core/a-day-in-town-tablet` |
| Buy bread and help the baker to unlock the festival with keys and a mouse. | `harness/cases/core/game-pieces.ts` | `core/a-day-in-town-computer` |
| Buy bread and help the baker to unlock the festival with a gamepad. | `harness/cases/core/game-pieces.ts` | `core/a-day-in-town-pad` |
| Keep the goal below Pause and the baker’s line below the goal at the largest text size in English and Spanish. | `harness/cases/core/game-pieces-layout.ts` | `core/a-day-in-town-bigger-text` |
| Check the cover hint and controls strip for a-day-in-town on the phone. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-a-day-in-town-phone` |
| Check the cover hint and controls strip for a-day-in-town on the tablet. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-a-day-in-town-tablet` |
| Check the cover hint and controls strip for a-day-in-town on the computer. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-a-day-in-town-computer` |
| Open the gate, switch maps and close it again by touch on a phone. | `harness/cases/core/game-pieces.ts` | `core/find-the-way-phone` |
| Open the gate, switch maps and close it again by touch on a tablet. | `harness/cases/core/game-pieces.ts` | `core/find-the-way-tablet` |
| Open the gate, switch maps and close it again with keys and a mouse. | `harness/cases/core/game-pieces.ts` | `core/find-the-way-computer` |
| Open the gate, switch maps and close it again with a gamepad. | `harness/cases/core/game-pieces.ts` | `core/find-the-way-pad` |
| Wrap map counters clear of Pause at the largest text size on a narrow phone in English and Spanish. | `harness/cases/core/game-pieces-layout.ts` | `core/find-the-way-bigger-text` |
| Check the cover hint and controls strip for find-the-way on the phone. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-find-the-way-phone` |
| Check the cover hint and controls strip for find-the-way on the tablet. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-find-the-way-tablet` |
| Check the cover hint and controls strip for find-the-way on the computer. | `harness/cases/core/controls-banner.ts` | `core/controls-strip-find-the-way-computer` |
| Die three times and retry from the lamp with the death count preserved. | `harness/cases/core/game-pieces.ts` | `core/checkpoints-and-doors-retry` |
