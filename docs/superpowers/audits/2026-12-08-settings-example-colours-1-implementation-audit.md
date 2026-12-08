Current task: review of Examples #69 (the settings example's square wears player 1's palette colour), round 1.
Last commit: examined d5b0ad5 (2026-12-08 15:23 UTC).
Next step: recheck only the pull request's text for I-1 and I-2 when the builder sends it, then the head after the audit cherry-pick.
Open decisions: none of mine. The Colours screen's first swatch on Normal is the owner's to look at (see "Normal").

# Examples #69, implementation audit 1

**d5b0ad5 FAIL: 2 important** (3 nits, 3 pre-existing)

Reviewer: Fable 5.2, medium. Lane 2 (root `package.json`, the lockfile, `harness/`). Base `main` e4acc98.
`REVIEW.md` and the feature map were read from `main`. The brief is the pull request's criteria and the owner's
rules of 2026-12-08: recolour only what matters, Normal looks as before, a reset icon on Controls rows, no needless
captions. Both Important findings are in the pull request's text; the code, the preview and the tests pass.

## What ran, at d5b0ad5

- The diff: 8 files, +100 and -35. The lockfile moves only the four `@automataframework/*` packages from
  `0.0.1-preview.124.sha-88aff33` to `0.0.1-preview.131.sha-5e18964`; the Ruken spike's pin is untouched. Framework
  `main` is 5e18964, and its `packages/shell/src/features/theme/default.ts` has `playerColours` and `lookOf` as the
  body says. One commit, McThayDT as author and committer, with a `Checked:` line and no Claude line.
- `pnpm install --frozen-lockfile`: the lockfile is up to date. `pnpm build:games`: the four examples built, and the
  settings example's script is `index-Cd2rXfte.js`, the same file the preview serves, so the preview is this head.
- Harness piece 1 in this container (Chromium on SwiftShader, Node 22): 36 of 39. All 36 `core/*` cases passed,
  with the new `core/palette-colours-the-square` (10.0 s), the changed `core/colours-and-letters-change-the-menu-*`
  (three sizes), `core/adds-a-second-key`, `core/uses-a-layout` and `core/easier-jumps-early-and-taps-run`. The
  three `splat/*` cases could not start (`net::ERR_HTTP_RESPONSE_CODE_FAILURE`): I did not run `pnpm build:splat`,
  and the diff does not reach the splat spike, so they were not run again.
- The live preview next to main's (`automata-examples-preview.ruken-beta.workers.dev`), walked with real taps,
  clicks and keys at the three sizes, play looked at 0.5 s and 3.5 s in, colours counted from the pictures:

  | Size | Normal | Red is hard to see | Green is hard to see | Blue is hard to see | Normal again |
  |---|---|---|---|---|---|
  | phone 375×667 | `#ffec27` | `#56b4e9` | `#56b4e9` | `#ee7733` | `#ffec27` |
  | tablet 820×1180 | `#ffec27` | `#56b4e9` | `#56b4e9` | `#ee7733` | `#ffec27` |
  | computer 1440×900 | `#ffec27` | `#56b4e9` | `#56b4e9` | `#ee7733` | `#ffec27` |

  The store's colour and the drawn pixels agree at both looks. On the computer the play picture under a palette
  differs from Normal by 4970 px (the 4692 px square and its edge) and by nothing else; 1444 px on the phone and
  7056 px on the tablet. The sky (`#1d2b53`) and the floor (`#5f574f`) keep their pixel counts. No page error.
  On main's preview the square stays `#ffec27` under every palette, so the case would fail there, as the body says.
- Contrast, from the flat colours: the square on the sky is 11.4:1 (yellow), 6.0:1 (blue) and 4.8:1 (orange).
- Reaches (Graphify, Examples at e4acc98): `harness/cases/core/settings-for-everyone.ts` exports only `cases`,
  loaded by `harness/cases.ts`; `harness/pieces.ts` (`pieces`) is read by `harness/run.ts` and
  `tests/harness/harness.test.ts`. See I-1.
- The changed check, read first: the menu case now expects `--player-1` to be `#56b4e9` under "Red is hard to
  see". That follows `lookOf`: the theme's own palette lies over the shell's `#0072b2`. Measured on the preview.

## Normal, next to main

Pictures of the same screen on main's preview and this one, Normal on, compared pixel by pixel:

| Screen | phone | tablet | computer |
|---|---|---|---|
| Menu | 0 px | 0 px | 0 px |
| Play at 0.5 s and at 3.5 s | 0 px | 0 px | 0 px |
| Pause | 0 px | 0 px | 0 px |
| Settings | 0 px | 0 px | 0 px |
| Controls | 0 px | 0 px | 46216 px (the reset icons) |
| Colours | 2590 px | 2409 px | 1263 px (the swatches) |

- Controls, computer: "Put Walk back", "Put Jump back" and "Put Run back" are now 44×44 px round-arrow buttons with
  no words and no tooltip (`title` is empty); the name stays as the label a screen reader says. "Put the controls
  back" keeps its words. The phone and tablet show no key rows, so nothing changed there.
- Colours: each row's first swatch is now the example's own colour. On Normal it went from the shell's blue
  `#2f5bff` to the square's yellow `#ffec27` (the menu's `--player-1` reads the same). The swatch now matches the
  square. It is the one pixel change with Normal on; not a finding, named for the owner's look.

## CI at d5b0ad5 (every job, read once all had ended)

| Job | Run | Result |
|---|---|---|
| plan | 48088830032 | success |
| commit-authors | 48088830032 | success |
| rules | 48088830032 | success |
| static | 48088830032 | success |
| checks | 48088830032 | success |
| games | 48088830032 | success |
| ruken | 48088830032 | success |
| gate | 48088830032 | success |
| preview | 48088806589 | success |
| run 48088806408 (the `opened` run): gate | 48088806408 | failure; its seven other jobs cancelled |

I read the failed `gate` log: every job it waits for reads "cancelled", because the `edited` run 48088830032
replaced the `opened` run 10 seconds later (`cancel-in-progress`). Nothing failed on its own. The `games` log shows
`pnpm check:games` and `pnpm test` only: no job ran a `core/*` harness case (P-2).

## Edge cases

- **Leaving part-way:** ran at the three sizes. "Blue is hard to see" picked, then a reload before going back to
  play: the menu's `--player-1` is `#ee7733` and the square is `#ee7733` 0.1 s into play and 3 s later. PASS.
- **Slow or failed network:** ran on the computer. At 400 ms a request and 50 kB/s with nothing cached, the menu
  came after 18.2 s and the square was `#56b4e9` at once with "Red" saved. With `config/theme.json` held 4 s the
  game waits on "Loading" and never shows the shell's blue. With the file refused the page says "automata.json,
  line 11: config/theme.json is not there. Put config/theme.json in the game's folder, or take it out of
  automata.json." PASS.
- **Smallest phone (375×667 upright):** ran, table above: the palette is picked by touch from the pause button and
  the square changes. Jump and Run still overlap in play (P-1, the same on main). PASS for this change.
- **WebKit:** did not run. This container has no WebKit and no job in this repo's CI runs one (P-3). NOT RUN.
- **Keyboard alone (computer):** Tab reaches "Click to try"; arrows and Enter go New game, Escape, Settings,
  Colours, "Blue is hard to see"; Escape three times is back in play with the square `#ee7733`. The focus ring
  shows on the row (seen in a picture). PASS.

## Important

**I-1.** UNIT: the pull request's text, `## Reaches`.
TAG: Important.
REQUIREMENT: `REVIEW.md`, Order 2: "every changed exported symbol's callers are listed ... A caller left out is
Important."
REASON: `pieces` in `harness/pieces.ts` changed, and its two readers are not in `## Reaches`.
EVIDENCE: Graphify at e4acc98: `harness/pieces.ts` is imported by `harness/run.ts` (`piece`, `pieceProblems`) and
`tests/harness/harness.test.ts` (`pieces`, `pieceProblems`). The section names neither file.
EXPECTED: `## Reaches` names `harness/pieces.ts`, read by `harness/run.ts` and `tests/harness/harness.test.ts`
(which ran in `checks` and `games`: "every case sits in exactly one piece").
FIX: the pull request's text only.

**I-2.** UNIT: the pull request's text, `## Edge cases` and `## Reaches`.
TAG: Important.
REQUIREMENT: `CLAUDE.md`, Report honestly: "Say what ran, what did not and why."
REASON: the text says twice that CI runs the harness; no CI job runs a `core/*` harness case.
EVIDENCE: "assumed to pass, not tested here (CI runs the harness)" and "so CI runs the whole harness".
`.github/workflows/ci.yml` at d5b0ad5: `games` runs `pnpm check:games` and `pnpm test`, `ruken` runs piece 2. The
`games` log of run 48088830032 names no case. The new case passed only in the builder's run and in this review.
EXPECTED: the text says the browser cases ran in the builder's session and in this review (piece 1, 36 `core/*`
cases at d5b0ad5), that CI does not run them yet, and that the small phone and tablet were walked in this review.
While there, the line count: `main.ts` is 58 by the test's own count (57 by `wc -l`), not 59.
FIX: the pull request's text only.

## Nits

- **N-1.** `examples/core/settings-for-everyone/main.ts`, `spawn`: the square is made `#ffec27` and takes the
  palette's colour one tick later. With a palette on, a new game is yellow for one tick (about 14 ms, measured:
  tick 0 `#ffec27`, tick 1 `#56b4e9`). `spawn` could read `playerColours.get()[0]` too.
- **N-2.** `core/palette-colours-the-square` reads the square's colour from the store and compares an 8×8 px
  corner of the sky. It would pass if the square were drawn in another colour or the floor changed. Reading the
  square's and the floor's pixels would be harder to fool (they were read by hand in this review).
- **N-3.** Orange on the floor is 2.5:1 and blue 3.1:1. The square only touches the floor along its bottom edge
  and stands against the sky, so nothing is lost today; worth a look if the square ever overlaps the floor.

## Pre-existing (not this change; already known from audit 2026-12-08-settings-example-1)

- **P-1.** On the small phone held upright, Jump and Run overlap in play: Jump at 283,427 and Run at 230,458, each
  80 px across, centres 61 px apart. The same on main's preview. The shell's first places.
- **P-2.** CI does not run harness piece 1, so the browser cases pass only where a session runs them.
- **P-3.** This repo has no WebKit run, in CI or in a cloud session.

## Verdict

**d5b0ad5 FAIL: 2 important.** The change does what the owner asked: only the square changes with the palette,
Normal is pixel for pixel as before outside the Colours swatch, and the reset icons carry no caption. The two fixes
are to the pull request's text (I-1, I-2); no file changes, so the head stays d5b0ad5.
