2305fc6 PASS

- Task: review Examples #90 (step 10 unit S10-2, `examples/core/one-more-episode`), lane 2, round 2 of at most 2.
- Last commit: 2305fc6 rechecked (2026-12-16 07:39 UTC by this container's `date`); f733054 examined first.
- Next step: the builder cherry-picks this file; a clean pick of an audit file keeps the PASS.
- Open decisions: none of the owner's. What is left over is listed at the end, for queue rows.

# One more episode example: implementation audit 1

Reviewer: Fable 5.2, medium. Judged against Framework
`docs/superpowers/specs/2026-12-16-step-10-episodes-and-editions-design.md` criterion 9, the owner-approved mockup
board 1 (https://claude.ai/artifact/SRraQVtwDXDZWBHakpi9q6) and `REVIEW.md` read from `main` (0f8f1f1).
Evidence (pictures, the scripts that made them): `/mnt/project-files/step-10-s10-2-review/` and, for the scripts,
this audit's "How it was run".

## What holds

Criterion 9, part by part, at f733054:

- Entities, store and HUD ("Stars n" and the episode's name): `main.ts`; harness `seen-apart` on three sizes. PASS.
- `content/episodes.json` (Morning out, Night locked, Winter coming soon; Standard opens nothing, Deluxe opens
  Night), a `level` file an episode with its schema, marked with its `episode`: unit tests; in a run Night's file
  was asked for 0 times before Night started and once when it did. PASS.
- Three stars finish an episode, each star a `checkpoint()`, `carry` hands the stars on: harness
  `deluxe-plays-night` ("Stars 3", a different sky, reload and Continue keep it). PASS.
- The pane is page code beside the game (under it upright), "Your edition", two buttons as one choice
  (`aria-pressed`, a group named by the label), one line, "Break my newest save". PASS, measured below.
- Picking the other edition is kept and starts the page again, saves kept: `standard-stops-at-night`. PASS.
- "Break my newest save" from play: the page leaves, the leave Autosave is written, the next start cuts it in half,
  Continue asks "Autosave is damaged", "Not now" leaves the menu, "Load the earlier save" plays on: harness
  `break-offers-earlier`, and my own run at one star (earlier save read back with 1 star). PASS from play.
  **Not always: I2.**
- With nothing saved it says "Nothing is saved yet. Collect a star first." and the page stays. PASS. **But: I1.**
- Top bar, "Click to try", controls strip, six languages (same keys in all six; CJK letters in the shell's cuts),
  README in step 9's form with every part the criterion lists. PASS.
- Harness cases, each a feature-map row, three sizes: 27 rows, 27 cases, all in piece 1. I ran all 27 at f733054
  on Chromium (SwiftShader): **27 of 27 pass.**
- Playable preview link: in the body (`pr-90-automata-examples-preview`), `preview` job green. PASS.

Measured (boxes in CSS px, my run):

| Size | Game's box | Pane | Buttons | Pane scrolls |
| --- | --- | --- | --- | --- |
| Small phone 360 by 640 | 360 by 203 at y 52 | y 351, 290 high, under the strip | 160 by 48, 160 by 48, 328 by 48 | no |
| Sideways 640 by 360 | 377 by 212 | x 377, 263 wide | three of 242 by 48 | no |
| Tablet 810 by 1080 | 810 by 456 | y 572, under the strip | 377 by 48, 377 by 48, 762 by 48 | no |
| Computer 1280 by 720 | 883 by 604 | x 883, 397 wide | 170 by 48, 170 by 48, 348 by 48 | no |

In Spanish the same boxes hold; "Romper mi partida más nueva" takes two lines in the sideways pane inside its 48 px;
the "nothing saved" line is two lines and stays on the page at all four sizes. No two controls overlap.

## Findings

### I1. After a mouse click on "Break my newest save" with nothing saved, the keys are dead

- UNIT: `examples/core/one-more-episode/pane.ts` (the `keydown`/`keyup` listener and the break button's click).
- TAG: Important.
- REQUIREMENT: standing rules "everything works with the keyboard alone" and the drunk-grandma test (nothing that
  needs explaining); criterion 9's "with nothing saved it says ... and does nothing".
- REASON: the click leaves focus on the button, the pane swallows every key while focus is in it, and the words it
  just showed tell the visitor to collect a star. The arrows then do nothing until they press Escape or click the
  picture, and nothing says so.
- EVIDENCE: computer, New game, click the break button: focus "Break my newest save"; ArrowRight held 0.5 s: the
  square did not move (`moved: false`). After Escape it moved. On the menu the same click leaves ArrowDown and
  Enter dead: the menu's focus never moves and the screen stays "menu". The harness case `keys-alone` only covers
  focus that came from Tab.
- EXPECTED: after a press by mouse or finger that does not start the page again, the game has the keys back.
  Focus that came from Tab stays where it is (so the visible focus and Escape still work as the criterion says).
- FIX: in the break button's click, when nothing was saved and the press was a pointer's (`event.detail > 0`),
  blur the button. A harness step for it in `keys-alone` or `break-with-nothing-saved` (computer: click, then an
  arrow walks the square). Files: `pane.ts`, `harness/cases/core/one-more-episode.ts`.

### I2. With one star saved and the game not in play, the break leaves nothing to offer, and Continue is gone

- UNIT: `examples/core/one-more-episode/visitor.ts` (`askToBreak`, `breakIfAsked`).
- TAG: Important.
- REQUIREMENT: criterion 9: "so there is always one to offer".
- REASON: the earlier save exists only if the slot was written twice. From play the leave Autosave is the second
  write. From the menu (and, by the code, any screen where leaving does not autosave) one star is one write: the
  break cuts the only save and nothing earlier is kept.
- EVIDENCE: computer, New game, one star (storage: `save:auto` reads, 1 star, no `:before`), Escape, Main menu,
  Leave, "Break my newest save": after the new start `save:auto` does not read, there is no `:before`, and the
  menu shows New game and Settings only: no Continue, no question, no word about a damaged save. Picture
  `computer-one-star-break.png`. The visitor's one save is lost and the button showed them nothing. (From play at
  one star it works: `:before` holds 1 star and "Load the earlier save" plays it.)
- EXPECTED: whenever the button breaks a save, Continue then offers the earlier one; or the button says why it
  will not break yet and breaks nothing.
- FIX (the builder picks how; the pane still never reaches into the game): in `breakIfAsked`, at the start and so
  after any leave Autosave has landed, break only when the newest slot's `:before` reads; when it does not, leave
  the save whole and have the pane say a plain line at that start, such as "Collect one more star first."
  Add the unit test (one save, no `:before`: nothing broken) and a harness step (one star, menu, break: Continue
  still plays). Files: `visitor.ts`, `pane.ts`, `messages/*.json` if words are added,
  `tests/examples/one-more-episode.test.ts`, the harness case file, `features.md` if a row is added.

### I3. The live-state file is still in the pull request, and the body's piece 1 result is still owed

- UNIT: `docs/superpowers/live/claude-project-thread-6kd66d.md`; the pull request body, "Checks".
- TAG: Important.
- REQUIREMENT: `CLAUDE.md` "Live state in a file" (deleted before the review or the merge); `REVIEW.md` Order 2
  (the tests listed ran).
- REASON: f733054 is the commit that adds the live file. The body says of the full piece 1 run for the pin bump
  "running now; its result goes here before review", and no result is there. CI does not stand in for it: this
  repo's `games` job runs `check:games` and the unit tests only (its log names no harness case), so nothing in CI
  played any example on `0.0.1-preview.217.sha-6fe6b5d`.
- EVIDENCE: `git show --stat f733054`; the body as read during this review; `games` job 153227380975's log.
- EXPECTED: the file deleted in the last commit before the recheck; the body carries the piece 1 count.
- FIX: delete the file; put the piece 1 result in the body before the last push (a body edit after it wipes the
  preview link line). My own piece 1 run at f733054 is under "CI and runs" below and may be quoted.

### Nits (fixed when the file is next touched; none blocks)

- N1 `harness/cases/core/one-more-episode.ts`, `standard-stops-at-night`: it ends at the "Play next episode"
  button. The criterion says the third star "leads on to Night"; one more press and a read of `episode` would say it.
- N2 `pane.ts`: the "Nothing is saved yet. Collect a star first." line stays after a star is collected (read after
  one star: still there), until the next press or start. Clear it on the next save, or after a few seconds.
- N3 `pane.ts`, sideways: when that line appears the three buttons move up 21 px (the column is centred), so a
  second tap can land on another button. Keep room for the line, or align the column to the top there.
- N4 Against the mockup, for the owner's look at the slice end, not wrong by the criterion: on the computer the
  pane is 397 px wide (drawn 320) and the picture 883 by 497 with 54 px black bands (drawn 960 by 540); the top
  bar and the strip span only the game's column (drawn across the whole page); upright the strip sits between the
  game and the pane (drawn under the pane); the stars are circles (drawn as stars).
- N5 `screens/hud.json`: the episode's name is an `"icon"` item whose value is a word. It reads well; the body
  already names the cleaner Framework row.

### Notes for the slice-end walk (criterion 11; not judged here)

- A gamepad cannot reach the pane as far as the code shows (plain page buttons, outside the shell's focus). The
  walk's pad-only pass of the pane needs an answer before it starts.
- A thumb on the drawn on-screen stick, pushed right for 1.5 s: on the small phone the square ended at (212, 215),
  sideways at (304, 328), neither straight right. A finger held on the picture pulls the square to it as the README
  says. The same `walk` is in four other examples, so this is not this change's; the touch-only walk should look.
- With Night's file failing to load, the page shows the framework's own "automata.json, line 1: content/night.json
  is not there..." words, as the spec says it will ("today's missing-file words").

## Reaches

Graphify at 0f8f1f1 (the base): `harness/pieces.ts` is read by `harness/run.ts` (`main`) and
`tests/harness/harness.test.ts`, as the body lists; `tests/harness/examples.test.ts` lists the new example. The
example's files and its case file are new. The pin bump reaches every example, as the body says. No caller is left out.

## Edge cases

- **The person leaves mid-request.** The break from play: the leave Autosave lands first, then the cut, and the
  earlier save plays (harness `break-offers-earlier` on three sizes, 2 stars; my run at one star, 1 star). The ask
  is used once (unit test; my second break only halved the already broken text). PASS, with I2 for the break
  pressed out of play.
- **A slow or failed network.** Run: Night's level file held 2 s after "Play next episode": "Loading", then Night
  with "Stars 3". Aborted: the framework's missing-file words, the store still Morning with 3 stars
  (`computer-night-file-slow-*.png`, `computer-night-file-failed-*.png`). PASS.
- **The smallest phone.** Measured at 360 by 640 and in the 212 px box (640 by 360), English and Spanish, with the
  "nothing saved" line showing: table above. PASS.
- **Safari's engine.** Not run: this repo's harness is Chromium only and no CI job here runs WebKit
  (Pre-existing). The shell's question and card ran on the tablet WebKit profile in Framework #234's browser job.
  The pane's own code (a `MutationObserver`, `location.reload`, `localStorage`, the leave Autosave before the
  break) has not met WebKit: assumed to pass, not tested, until the owner's iPad walk.

## CI and runs (f733054)

CI: `plan`, `rules`, `commit-authors`, `static`, `checks`, `games`, `ruken`, `preview` and `gate` all ended
`success`. None plays the piece 1 harness cases (I3).

Mine, in a cloud container, Chromium on SwiftShader:

- `bun test tests/examples/one-more-episode.test.ts tests/harness`: 40 pass, 0 fail.
- The 27 `one-more-episode` cases: 27 of 27 pass.
- Piece 1, every example on the new pin (`node harness/run.ts --piece 1`): still running when this file was
  committed, 29 cases ended and all 29 passed. Its full count goes in this file's recheck section.

## How it was run

`node harness/run.ts build`, the built `examples/core-one-more-episode/dist` served on 127.0.0.1, driven with the
container's Playwright by four scratch scripts (clicks, taps through CDP touch events, keys, `localStorage` reads,
bounding boxes, a routed `content/night.json`). Pictures: `/mnt/project-files/step-10-s10-2-review/`.

## Recheck at 2305fc6

Line 1 was `f733054 FAIL: 3 important`. Read: the fix diff 13726e9..2305fc6 only (13726e9 is this file,
cherry-picked). Rebuilt and played at 2305fc6.

- **I1 fixed.** `pane.ts` blurs the break button after a pointer's press that does not start the page again
  (`event.detail > 0`). By a real click on the computer: on the menu ArrowDown then moves the menu's focus ("New
  game"); in play ArrowRight walks the square. By keys (Tab to the button, Enter) the focus stays on it, so the
  visible focus and Escape work as before. Harness `break-with-nothing-saved` now ends with that walk.
- **I2 fixed.** `breakIfAsked` cuts the newest save only when its `:before` reads, and gives back `'not-asked'`,
  `'broken'` or `'kept-no-earlier'`; `main.ts` hands that to `openPage`, and the pane says "Nothing was broken.
  Collect one more star first, so there is an earlier save to go back to." (six languages). New unit test (no
  `:before`, and one that does not read: the save is whole, the ask is used). New harness case
  `break-needs-an-earlier-save` on three sizes, each a feature-map row and in piece 1: one star, Main menu, Leave,
  break: the save's text is unchanged, the line shows, Continue plays 1 star. The line measured whole at all four
  sizes in English and Spanish (three lines in the sideways pane, y 198 to 253 of 360; the pane does not scroll).
- **I3 fixed.** The live-state file is deleted in 2305fc6. The body carries piece 1 at f733054's code: 170 of 173,
  the 3 `splat/shows-on-*` cases failing for a splat build not made, 173 of 173 after `pnpm build:splat`. My own
  piece 1 run at f733054 agrees: 170 of 173, the same 3, each `ERR_HTTP_RESPONSE_CODE_FAILURE` (I ran `build`,
  which does not build the splat spike, and did not run `build:splat`). The fix touches only this example, its
  cases and its tests, so that run stands for the other examples.
- N1 fixed (the case plays on into Night with 3 stars). N2 fixed (the line clears on the shell's `saved` event;
  the harness reads it empty after a star). N3 fixed (the sideways pane is aligned to the top, so a line under the
  buttons cannot move them: y 34, 90, 144 measured with the line showing; read in the CSS, not measured without it).

Runs at 2305fc6, mine: `bun test tests/examples/one-more-episode.test.ts tests/harness
tests/feature-map.test.ts`: 43 pass, 0 fail. The 30 `one-more-episode` harness cases: 30 of 30 pass (Chromium,
SwiftShader). CI at 2305fc6: `plan`, `rules`, `commit-authors`, `static`, `checks`, `games`, `ruken`, `preview`
and `gate` all `success`; the body's last line and its preview link line are in place.

Edge cases at 2305fc6: leaving mid-request, the smallest phone and the break paths are re-run above. The slow
and failed file runs and the WebKit line stand from f733054: the fix does not touch what they exercise.

### Left over, for queue rows (none blocks)

- The owner's look at the slice end (N4): computer pane 397 px wide and picture 883 by 497 against the mockup's
  320 and 960 by 540; top bar and strip span only the game's column; upright the strip sits between game and pane;
  stars are circles; and, new with N3's fix, the sideways pane is top-aligned where the mockup centres it.
- N5: a HUD item that shows a word by its name (Framework), so the episode's name need not sit in the store.
- `README.md` line 14 runs past 120 columns after the fix: wrap it when the file is next touched.
- Examples CI plays no piece 1 harness case and no WebKit; both are by hand today (Pre-existing).
- For the slice-end walk: a gamepad cannot reach the pane; a thumb on the drawn stick does not walk straight.
