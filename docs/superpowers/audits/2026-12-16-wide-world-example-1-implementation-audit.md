ba52b61 PASS

- Task: review Examples #96 (step 10c unit S10c-2, the Wide world example and every core example filling its frame),
  lane 2, round 2.
- Last commit: ba52b61 rechecked (2026-12-16 13:43 UTC by this container's `date`); c0e535a examined first.
- Next step: the builder cherry-picks this file; a clean pick of an audit file keeps the PASS.
- Open decisions: none of the owner's. What is left over is at the end of round 1, for queue rows.

Round 1, at c0e535a, is everything down to "Left over". Round 2 is "Recheck at ba52b61" at the end, and its PASS
is the one line 1 carries.

# Wide world example: implementation audit 1

Reviewer: Fable 5.2, medium. Judged against Framework
`docs/superpowers/specs/2026-12-16-step-10c-fill-the-whole-screen-design.md` criterion 19, the pull request's
acceptance criteria, and `REVIEW.md` and the feature map read from `main` (72eb5cc). Evidence (my pictures, logs and
three scripts): `/mnt/project-files/step-10c-s10c-2-review/`.

## Findings

### I1. In the example's 212 px box the menu does not fit: "Settings" is cut under the fade (Important)

- UNIT: `examples/core/wide-world/messages/*.json` (`howTo`), shown by `public/screens/menu.json`.
- TAG: Important.
- REQUIREMENT: `REVIEW.md`, Lessons: an example's own screens are measured in its 212 px box (640 by 360), English
  and Spanish, and "everything the player must reach or read is whole inside each box that clips it". Its recorded
  failure is the same kind (step 10's I2, a button under the fade).
- REASON: the menu's words take four lines, so the menu's list is 201 px high in 179 px of room. The second button
  runs 13.3 px past the bottom of the game's box and what is left of it sits under the fade.
- EVIDENCE: my run at 640 by 360, Normal text, at c0e535a (`log.txt`, `corners/corners-log.txt`): game's box 0,52
  640 by 212; list `clientHeight` 179, `scrollHeight` 201; "New game" 126,184 388 by 44 (whole); "Settings" 126,233
  388 by 44, under the box by 13.3 px. The same numbers in Spanish ("Ajustes"). Pictures: `box-en-normal-1-menu.png`,
  `box-es-normal-1-menu.png`; the builder's own `phone-sideways-1-menu.png` (667 by 375) shows it too. The same
  script on the ten other core examples at 640 by 360: no menu scrolls and every menu button is whole
  (`corners/corners-log.txt`, lines "menu:"). Wide world is the only one.
- EXPECTED: at 640 by 360, Normal text, English and Spanish, the menu's list does not scroll and "New game" and
  "Settings" are each whole inside the game's box.
- FIX: shorten `howTo` in the six `messages/*.json` (one line less is enough: the list is 22 px over and a line is
  22 px), and add one harness case that measures it at 640 by 360 in English and Spanish (it must fail on c0e535a's
  words), with its row in `docs/superpowers/features.md` and its id in `harness/pieces.ts`. Files it may touch: the six
  message files, `harness/cases/core/wide-world.ts`, `harness/pieces.ts`, `docs/superpowers/features.md`, and the
  README or the unit test only if they quote the words.

Not judged Important: Bigger text 2 with the dyslexia-friendly letters. Wide world's Settings screen has only
Language, the kept settings are per game (`automata:wide-world:settings`), and the example brings no OpenDyslexic
face (the body leaves it to row 10c-n), so no player can reach that look here. Forced through the kept settings it
is tighter still (list 230 px in 163; "New game" 5.6 px under the box): a number for whoever adds an accessibility
screen to this example, not a finding now.

### Nits (none blocks)

- N1 `README.md` "How it was made" says "The game, and how it is drawn, is `main.ts`"; drawing is `picture.ts`,
  which the README never names. The body names all three files rightly.
- N2 `main.ts` line 35, `thing.get(position2D) ?? flag`: a star with no place would be tested at the flag's place.
  It cannot happen today (every star is spawned with a place), but the default is a wrong one; skip such a thing.
- N3 `core/wide-world-controls-apart-in-212-box-*` measures the three touch controls against each other only. The
  pause button and the "Stars" chip are not in it. Measured by me: clear (table below).
- N4 `harness/cases/core/controls-banner.ts`: the value is now the game's box but is still named `canvas`.
- N5 Names with no dimension: `cameraOf`, `drawWorld`, `world` (owner's rule of 2026-12-02, things that exist in
  2D and 3D say which). They are the example's own, and step 11-camera replaces the camera; rename when touched.
- N6 Criterion 19's "every example ... no black at any corner" is kept by a case for Wide world only. The other
  ten were measured by my script (below), and nothing in the harness holds them.

## What holds

### Criterion 19, every core example fills its frame

My script (`corners.cjs`) played each of the 11 built examples to play on seven screens (phone 667 by 375 and
375 by 667, the box 640 by 360, tablet 1180 by 820 and 820 by 1180, computer 1440 by 900 and 900 by 1440) and read
the four corners of the game's box, 3 px in, from a picture of the page: 77 of 77 in play, the picture covers the
game's box, no corner black (`corners/corners-log.txt`, one picture each).

| Example | Choice in the body | Measured |
| --- | --- | --- |
| change-it-live, move-with-anything, open-a-window, page-around-the-game, record-and-replay, save-and-come-back, say-hello | `clear2D` paints the whole view | canvas is the box to the pixel on all seven; corners the game's own colour |
| one-more-episode | ground across `view2D()` | canvas is the box; top corners sky, bottom corners ground |
| settings-for-everyone | floor drawn across `view2D()` | canvas is the box; bottom corners the floor's 95/87/79 |
| music-and-sounds | `"grows": "none"` | the game keeps its shape; the soft copy covers the box; corners 15/27/20 and 19/18/30 |
| wide-world | grows both ways | canvas is the box; corners sky, wall or ground |

Music and sounds' corners are the framework's soft darker copy of a dark picture: not black by the case's own rule
(every channel 24 or less) by 3 and 6 levels. Looked at (`corners/music-and-sounds-phone-upright-play.png`): it
reads as a dim copy of the two rooms, not as bars. For the owner's look at the slice end.

### Criterion 19, the Wide world example

- On the stack: `walker`, `platform`, `star` and `goal` are Koota traits; stars and "Lines" are in the store; the
  HUD's "Stars n" reads `game.stars` (`screens/hud.json`). `world.ts` is pure and reads no screen; `picture.ts` is
  the only reader of `view2D()` and `screenSize()`. The world is 2560 by 1600, the part always seen 640 by 360.
- Top bar, "Click to try", controls strip, six languages (the six message files hold the same keys; unit test).
- README: what it shows, `size`, `grows`, drawing across the view, why update never reads it, patterns (N1 aside).
- Measured by my script (`probe.cjs`, `log.txt`), in play, English and Spanish, Normal text. No two controls meet,
  each is whole in the game's box, each button shows its whole word ("Jump", "Lines", "Saltar", "Líneas"):

| Size | Game's box | Part always seen | Stick, Jump, Lines | Nearest two controls |
| --- | --- | --- | --- | --- |
| Box 640 by 360 | 640 by 212 | 377 by 212, in the middle | 78, 80, 80 px | Lines to Jump, 11 px |
| Small phone 360 by 640 | 360 by 492 | 360 by 203, above the thumbs | 104, 80, 80 px | Lines to Jump, 11 px |
| Tablet 810 by 1080 | 810 by 964 | 810 by 456 | 104, 80, 80 px | Lines to Jump, 11 px |
| Tablet 1080 by 810 | 1080 by 694 | 1080 by 608 | 104, 80, 80 px | Lines to Jump, 11 px |
| Computer 1280 by 720 | 1280 by 604 | 1074 by 604 | none (keys) | chip to pause, far apart |

  The pause button (48 by 48) and the chip ("Stars" 84 by 37, "Estrellas" 112 by 37) meet nothing on any of them.
  The pause and win cards fit the 212 px box whole (three buttons, the last ends 20 px above the box's bottom).
- "Lines" by a tap on each touch size and by L on the computer turned the dashed box on; looked at on the box, the
  small phone and the computer (`*-3-lines.png`): a white dashed box of the game's shape, whole on screen, what the
  screen adds dimmed.
- A walk to the flag wins and the win card leads with "Watch the replay" (all five sizes, both languages).

## Reaches

Graphify (index at 72eb5cc, the base): `harness/pieces.ts` (`pieces`, `piece()`, `pieceProblems()`) is read by
`harness/run.ts` `main()` and `tests/harness/harness.test.ts`, as the body says. `controls-banner.ts`,
`open-a-window.ts` and `page-around-the-game.ts` export only `cases`; their own helpers changed, no exported
symbol's shape did. The two examples' `main.ts` are imported by nothing. `world.ts`'s exports are new and are read by
the example's `main.ts`, `picture.ts` and `tests/examples/wide-world.test.ts`. The pin reaches every example: piece 1
ran them all (below). No caller is left out.

Feature map: 14 rows for the new cases and 3 for the strip; the two changed rows say what the cases now check.
Every older row still has its case, and all ran. Changed checks are named in the body with why; read first. The
turn question moved to Music and sounds because from 10c only a game that does not grow asks (Framework criterion 9).

## Edge cases

- **The person leaves mid-request.** `edges.cjs`: the phone turned at 1 s while every JSON file was held 2 s; in
  play afterwards the canvas is the box (0,52 360 by 492). A stick held by a finger through a turn: x 400 to 490
  while walking, 490 and 490 after the turn (let go once). A reload mid-round keeps only the settings key and a new
  game starts clean at x 120, 0 stars. `core/wide-world-same-replay-two-shapes-*` turns mid-replay. PASS.
- **A slow or failed network.** Slow: as above. Failed (`screens/hud.json` refused): the plain problem page,
  "automata.json, line 12: screens/hud.json is not there. Put screens/hud.json in the game's folder, or take it out
  of automata.json." PASS.
- **The smallest phone.** 360 by 640 and the 212 px box, English and Spanish: the tables above pass; the menu in the
  212 px box does not (I1). FAIL, by I1 only.
- **Safari's engine.** Not run: this repo's harness is Chromium only and no CI job here runs WebKit (Pre-existing,
  a leftover of #90's and #91's reviews). The example adds no CSS of its own; what WebKit does its own way is in the
  framework (S10c-1's tablet jobs). Assumed to pass, not tested, until the owner's iPad walk.

## CI and runs (c0e535a)

CI, every job ended: `plan`, `rules`, `commit-authors`, `static`, `checks`, `games`, `ruken`, `gate` (run
49801850453) and `preview` (run 49801850365), all `success`. None plays a piece 1 case (Pre-existing).

Mine, in a cloud container (Node 22, Chromium on SwiftShader):

- `pnpm install --frozen-lockfile`; `pnpm lint`: clean; `bun check`: no type errors in 121 files; `bun test`: 263
  pass, 0 fail; `pnpm check:games`: 11 of 11 "All good".
- `pnpm build:games`, `pnpm build:splat`, then piece 1 whole with nothing beside it: **195 of 195 pass**, one run,
  nothing run twice (`piece1.log`). That includes the 14 new cases, the 3 strip cases for Wide world, the two
  changed ones (`core/window-plays-on-a-phone`, `core/phone-asks-to-turn-sideways`) and all 33 strip cases.
- The body's two "the cases can fail" mutations are the builder's; I did not repeat them.
- The preview link (`pr-96-automata-examples-preview`): its front page lists Wide world and `/wide-world/` serves
  this build's `automata.json`. Served; not played by me there.
- The pull request: draft, the attribution lines first, the preview link line in place, last line
  "Requested by **McThayDT**". Both commits McThayDT, each with a `Checked:` line. The live-state file is deleted.

Note on `log.txt`: its "CUT ... hidden" flags are a fault of my script (it clips against a zero-height parent) and
mean nothing; the places and sizes beside them are right and are what this audit uses.

### Left over, for queue rows (none blocks)

- N6: a case that holds "no black corner" for the other ten examples.
- Music and sounds' fill is very dark round a dark game: the owner's look at the slice end.
- Examples CI plays no piece 1 case and no WebKit (Pre-existing).

## Recheck at ba52b61

Line 1 was `c0e535a FAIL: 1 important`. Read: the fix diff c0e535a..ba52b61 only: 05dc8cf (this file, cherry-picked,
McThayDT author and committer) and ba52b61 (the fix). Installed, rebuilt and played at ba52b61.

- **I1, fixed.** `howTo` is one sentence shorter in the six `messages/*.json`; nothing else of the example changed.
  Measured again by `probe.cjs` at 640 by 360, Normal text (`recheck/log.txt`): the menu's list does not scroll;
  "New game" 126,162 388 by 44 and "Settings" 126,211 388 by 44, whole in the game's box 0,52 640 by 212 with 8.7 px
  under the second button. The same numbers in Spanish ("Juego nuevo", "Ajustes"). On the small phone upright, the
  tablet both ways and the computer the menu fits as before.
- **Its check.** `core/wide-world-menu-fits-in-212-box-en` and `-es` (phone profile at 640 by 360: both buttons whole
  in the game's box, and no parent of them scrolls), each with its feature-map row and its id in piece 1. Both pass
  at ba52b61, played by me one at a time. The builder reports both fail on c0e535a's words with "Settings" at
  126,233 388 by 44, which is the place I measured in round 1; I did not replay the old words.
- **Scope.** The diff touches the six message files, `harness/cases/core/wide-world.ts`, `harness/pieces.ts` and
  `docs/superpowers/features.md`, as the finding allowed. No exported symbol changed; Reaches stands.
- Still true, not a finding: at Bigger text 2 forced through the kept settings (no player can reach it in this
  example) the 212 px box's menu scrolls (list 201 px in 163) and "Settings" is cut. For whoever adds an
  accessibility screen here.
- Nits N1 to N6 stand, noted; none was in the fix's scope.

Runs at ba52b61, mine (cloud container, Node 22, Chromium on SwiftShader):

- `pnpm lint`: clean. `bun check`: no type errors in 121 files. `bun test`: 263 pass, 0 fail (it holds the six
  languages' keys, the CJK letters of the new words, the feature map and the pieces list).
- The two new cases: 2 of 2 pass. `probe.cjs` over five sizes, English and Spanish: 20 of 20 looks reach the win
  card, no two controls meet. Piece 1 whole was not run again: the fix changes words only, and it ran 195 of 195 at
  c0e535a.
- CI at ba52b61, every job ended: `plan`, `rules`, `commit-authors`, `static`, `checks`, `games`, `ruken`, `gate`
  (run 49809696214) and `preview` (run 49809696337), all `success`. None plays a piece 1 case, as before.
- The pull request: head ba52b61, draft, the preview link line in place, last line "Requested by **McThayDT**".

Edge cases at ba52b61: the smallest phone's line is now PASS (the menu fits the 212 px box). Leaving mid-request
and the slow and failed files stand as run at c0e535a (the fix does not touch what they exercise). The WebKit line
stands as written: not run here and by no CI job of this repo; assumed to pass, not tested.
