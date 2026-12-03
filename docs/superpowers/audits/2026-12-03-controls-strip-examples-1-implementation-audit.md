Current task: review of Examples #65 (CB-2, every example turns on the controls strip), round 1.
Last commit: examined 354343c (2026-12-03 01:33 UTC).
Next step: none on a pass; recheck only a fix diff if the builder sends one.
Open decisions: none.

# Examples #65, implementation audit 1

**354343c PASS** (0 important, 3 nits, 1 pre-existing)

Reviewer: Fable 5.2, medium. Lane 2 (root `package.json`, the lockfile, `harness/`). Base `main` f00b744.
`REVIEW.md` and the feature map were read from `main`. The brief is criterion 17 of Framework's spec
`docs/superpowers/specs/2026-12-02-controls-banner-design.md` (read at Framework `main` 39f0d69) and the
pull request's own criteria.

## What ran, at 354343c

- `pnpm install --frozen-lockfile`: the lockfile is up to date. `pnpm lint`: clean. `bun check`: no type errors
  in 80 files. `pnpm test`: 189 pass, 0 fail (25 files). `pnpm build:games`: the three examples built.
- Harness piece 1 in this container (Chromium on SwiftShader, Node 22): 21 of 24. All nine
  `core/controls-strip-*` cases and the twelve other `core` cases passed. The three `splat/*` cases did not
  start here (the splat spike was not built on this machine, so its page answered with an error); that is this
  machine, not the change, and it does not count as checked by me.
- CI on 354343c (runs 47011732577 and 47011732206): gate, games, checks, ruken, static, plan, rules,
  commit-authors and preview all success. CI's `games` is the run that covers the splat cases.
- Fails by itself: with `controlsBanner` set to `false` in the built copy of Open a window,
  `core/controls-strip-open-a-window-computer` failed with "There are 0 controls strips, not 1."; set back, it
  passes. `tests/harness/frame.test.ts` expects `true` for every example found by `smallExamples()`.
- npm, read at 01:32 UTC: the `preview` dist-tag of `@automataframework/shell` is
  `0.0.1-preview.115.sha-39f0d69`, the version pinned. The lockfile diff moves only the four
  `@automataframework/*` packages and their own entries; the Ruken spike's `preview.16` pin is untouched.
- The live preview (https://pr-65-automata-examples-preview.ruken-beta.workers.dev, built from 354343c per the
  bot comment), driven in Chromium (SwiftShader) at small phone 375x667, tablet 820x1180 (both touch) and
  computer 1440x900, plus the phone held sideways 667x375. Emulated sizes and touch, not real devices: the
  owner's Mac, iPad and gamepad are assumed to pass, not tested. Screens and logs: project files
  `audits/controls-strip-examples-review-354343c/` (`log.json`, `extras-log.json`).
- Commits: 7bbef17 and 354343c, both by McThayDT, each with a `Checked:` line, no co-author or session line.
  The body's last line is "Requested by **McThayDT**".

## Acceptance criteria

- 17a, every page file asks for the strip and the frame test fails for one that does not: PASS. All three
  `public/config/page.json` hold `"controlsBanner": true`; the test reads the page file through
  `automata.json`, as it does for the bar and Click to try.
- 17b, a harness journey shows the strip under the game on the right slide, each example at the three sizes:
  PASS. Nine cases, made from the list of examples; each is in piece 1 and has its row in the feature map.
  They passed here and in CI.
- The other journeys still pass on the new packages: PASS (the twelve other `core` cases here; all of piece 1
  and piece 2 in CI).
- Lint, typecheck, unit tests, the games' build: PASS (above).

## Reaches

Graphify (Examples, index c013779, behind `main`; the files were also read at 354343c). Changed exported
symbols: `pieces` in `harness/pieces.ts`, whose readers are `harness/run.ts` and
`tests/harness/harness.test.ts`, both named in the body; and the new `cases` of
`harness/cases/core/controls-banner.ts`, loaded by `loadCases`, named in the body. No caller of a changed
symbol is left out. `loadCases` itself is unchanged; its fourth reader, `tests/harness/examples.test.ts`, is
not in the body, and it ran and passed in `pnpm test`. The tests the body lists ran (above).

## Feature map

Nine new rows, one per case, under their own heading; `tests/feature-map.test.ts` passes. Every journey that
was on the map at `main` still has its case. No test, golden or `verify` step was removed; `frame.test.ts`
gained one expectation and a longer name, which the body names.

## The live preview, measured

Each example was shot under "Click to try" ("Tap to try" with touch), then about 0.5 s and 3.5 s after the
press. The numbers were the same at all three looks and for all three examples.

| Size | Top bar | Game picture | Strip | Ends at page bottom | Slide in use |
| --- | --- | --- | --- | --- | --- |
| Small phone 375x667 | 0 to 52 | 206 to 417 | 571 to 667 (96 px) | yes | Touch |
| Phone sideways 667x375 | 0 to 52 | 52 to 279 | 279 to 375 (96 px) | yes | Touch |
| Tablet 820x1180 | 0 to 52 | 353 to 815 | 1116 to 1180 (64 px) | yes | Touch |
| Computer 1440x900 | 0 to 52 | 52 to 836 | 836 to 900 (64 px) | yes | Keyboard and mouse |

- One strip, a region named "Controls", at every size. The page does not scroll (its size equals the screen's).
- No two controls overlap (every shown button and link measured against every other) at any size or look.
- No hint is cut: the hint line's full width equals its shown width every time.
- No page errors on any of the 12 pages.
- Hints seen: "Tap a button" on a menu with touch; "Use the buttons on the screen" in play with touch;
  "Move ↑ ↓, Choose Enter" on a menu and "Pause Esc" in Open a window on the computer.
- Looks apart: in Open a window on the computer the three balls are in different places at 0.5 s and 3.5 s
  (`open-a-window-computer-2-after-0.5s.png`, `-3-after-3.5s.png`), and the strip is the same both times.

More, on Move with anything:

- Computer, in play: the strip reads "Move Arrows or Two-finger scroll, Change colour Space or Right click,
  Pause Esc"; with the right arrow held the square went from the middle to the right edge between the two
  looks (`extra-computer-2-play-0.5s.png`, `extra-computer-3-play-3.5s.png`). Escape pauses and the strip
  reads "Move ↑ ↓, Choose Enter, Back Esc". The strip stayed 64 px at 836 px through all of it, so the game
  never resized.
- Tablet held sideways (1180x820): it opens on Touch over the example's own menu; a key press moves it to
  Keyboard and mouse within 0.6 s, and a touch moves it back.

Not checked by me: Spanish (the phone has no language question on this path), the gamepad slide, a swipe, the
Previous and Next buttons. Those are criteria 6 to 14 of the Framework unit, judged in Framework #129.

## Findings

No Important finding.

UNIT: `harness/cases/core/controls-banner.ts`, the list of cases. TAG: Nit. REQUIREMENT: criterion 17 ("for
each example"). REASON: the cases are made only for examples whose id starts with `core/`, while
`frame.test.ts` covers every example; an example in a later group (2D, 3D) would be made to ask for the strip
but would get no case showing it. All three examples today are `core`, so nothing is missed now. EVIDENCE:
`.filter((example) => example.id.startsWith('core/'))`, and `slice: 'core'`. EXPECTED: every example gets its
strip case, in its own slice. FIX: when the first example outside `core` is added, make the cases per group;
only `harness/cases/`, `harness/pieces.ts` and the feature map.

UNIT: `harness/cases/core/controls-banner.ts`, the phone and tablet cases. TAG: Nit. REQUIREMENT: criterion 17
("the strip under the game"). REASON: both touch profiles are held upright, so what the case sees after the
press is the "Turn your screen sideways" question with the strip under it, never the example's own screen. The
strip, its height, its place and its slide are still checked, so the criterion holds; the reviewer saw the
example's own screens by hand (above). EVIDENCE: `move-with-anything-tablet-3-after-3.5s.png`. EXPECTED: one
touch case looks again after "Play upright anyway". FIX: one more look in `stripStaysUnderGame` for touch
profiles, when the file is next touched.

UNIT: the pull request body, `## Checks`. TAG: Nit. REQUIREMENT: report honestly. REASON: "harness piece 1 (24
of 24 ... in a container)" depends on the splat spike being built first, which `pnpm build:games` alone does
not do; a reader who runs the two commands named gets 21 of 24. EVIDENCE: this audit's run. EXPECTED: the body
names the splat build, or says which cases ran. FIX: one line in the body; no file.

UNIT: Framework shell, the strip under "Tap to try" (not in this diff). TAG: Pre-existing. REQUIREMENT:
Framework spec criterion 9, "Before the first screen (under 'Click to try') it shows what the first screen
will." REASON: in Open a window with touch held upright (small phone and tablet), the strip under "Tap to try"
reads "Use the buttons on the screen", but the first screen after the tap is the "Turn your screen sideways"
question, where it changes to "Tap a button". Held sideways it is right. EVIDENCE:
`open-a-window-phone-1-first.png` against `open-a-window-phone-3-after-3.5s.png`; `log.json`,
`open-a-window-phone` and `open-a-window-tablet`, `first.hint` against `early.hint`. EXPECTED: under the
cover the strip shows the hint of the screen that will really come first. FIX: Framework,
`packages/shell/` where the strip works out the first screen, with a case; nothing in this pull request.

## For later, not this pull request

CB-3 (the Site's frame) follows this merge; the frame's height with the bar and the strip is judged there.
