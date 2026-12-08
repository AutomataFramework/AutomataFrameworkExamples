Current task: review of Examples #67 (S4-3, the Settings for everyone example), round 1.
Last commit: examined 37d70b6 (2026-12-08 13:01 UTC).
Next step: recheck only the fix diff for I-1 when the builder sends it, then the head after the audit cherry-pick.
Open decisions: none of mine. P-1 and P-2 need queue rows (the coordinator's).

# Examples #67, implementation audit 1

**37d70b6 FAIL: 1 important** (4 nits, 6 pre-existing)

Reviewer: Fable 5.2, medium. Lane 2 (root `package.json`, the lockfile, `harness/`). Base `main` b191f61.
`REVIEW.md` and the feature map were read from `main`. The brief is criterion 25 of Framework's spec
`docs/superpowers/specs/2026-12-03-step-4-accessibility-and-settings-design.md` (read at Framework `main` 3b1e200)
and the pull request's own criteria.

## What ran, at 37d70b6

- `pnpm install --frozen-lockfile`: the lockfile is up to date. `pnpm lint`: clean. `bun check`: no type errors in
  83 files. `pnpm test`: 191 pass, 0 fail (25 files). `pnpm build:games`: the four examples built.
- Harness piece 1 in this container (Chromium on SwiftShader, Node 22): 38 of 38. The first run gave 35 of 38: the
  three `splat/*` cases could not start because the splat spike was not built on this machine. After
  `pnpm build:splat` I ran only those three again and each passed. All 11 new cases and the three
  `core/controls-strip-settings-for-everyone-*` cases passed in the first run.
- The live preview (`https://pr-67-automata-examples-preview.ruken-beta.workers.dev`, picked from its list as a
  person would), on the small phone, the tablet and the computer, looked at twice in play, 0.5 s and 3.5 s in:

  | Size | Cover | Skip words at 0.5 s, 2.5 s | Moved on by itself | Jumps, HUD | Ticks a second | Buttons 3 s after a touch |
  |---|---|---|---|---|---|---|
  | phone 375×667 | "Tap to try" | no, yes | 3978 ms | 0 to 1, "0" to "1" | 62 | 0.3 |
  | tablet 820×1180 | "Tap to try" | no, yes | 3970 ms | 0 to 1, "0" to "1" | 62 | 0.3 |
  | computer 1440×900 | "Click to try" | no, yes | 3977 ms | 0 to 1, "0" to "1" | 61 | no touch |

  Nothing ticks under the cover (tick 0 after a second). The top bar has the name, Full screen, Mute and See the
  code. No page error and no failed request at any size.
- Driven by hand on the built example (Playwright, real taps, clicks and keys):
  - Keyboard alone, computer: Tab reaches "Click to try"; after the splash times out the focus is on "New game";
    arrows walk the menu, Settings and the 13 parts of Controls, each taking the focus (`:focus-visible`); the
    ring was seen in one picture, on the menu's Settings, and not measured on the other parts; Enter
    flips the letters switch; right arrow flips the layout; Enter on "Use this layout" says "Now using Letter
    keys."; D walked 60 px and K jumped once; Escape steps back and pauses, with the focus on Resume.
  - Touch, on 375×667, 667×375 and 820×1180: the on-screen stick walked 59 px in 20 ticks, Run held with it 119 px,
    a tap on Jump jumped once, the pause button paused.
  - A pad (stand-in): d-pad and A work the menu; the stick walked 63 px, X with it 126 px, A held jumped once,
    Start paused, B went back; the picker's preview then reads "Left stick, D-pad, A button, X button".
  - Sections follow the device: the computer's Settings has no slider and its Controls has no "Move the on-screen
    buttons"; the phone and tablet have both, show no key caps, and leave "Letter keys" out of the picker.
  - Made, read, changed and removed by hand: a second key (X added, "Put Jump back" removes it: Space jumps, X
    does not, also after a reload); a layout (Letter keys, back to Normal: K no longer jumps); the on-screen
    buttons (moved and saved, kept across a reload, "Put them back" then Save returns them); the slider (30, kept
    across a reload: 0.31 in play).
- Owner rules: the square and the floor are Koota entities (`walker`, `jumper`, `position2D`, `shape2D`), the
  count is in the store, input comes only from `stick`, `isDown` and `takePress`; names are full words; the two
  traits with a 2D and 3D form carry `2D`; `config/` and `screens/` are used as ruled (no `content/`, it has
  none); the header and "Click to try" are on; the preview link is in the body and works. No private game name,
  no Claude trailer: both commits are McThayDT's with a `Checked:` line, and the live-state file is gone.
- Reaches (Graphify, Examples at b191f61): `harness/pieces.ts` is read by `harness/run.ts` (`piece`,
  `pieceProblems`) and `tests/harness/harness.test.ts`; `harness/cases/core/controls-banner.ts` and the new case
  file export only `cases`, loaded by `harness/cases.ts`. The body names these or their tests, and they ran.
- npm: `0.0.1-preview.124.sha-88aff33` installed for the four `@automataframework/*` packages; Framework `main`
  88aff33 is after #136 and #137. The lockfile diff is 56 lines in `pnpm-lock.yaml` only; the Ruken spike is
  untouched. `@fontsource/opendyslexic` 5.3.0 is the version the spec names.
- The changed checks, read first: the strip case's new branch is exercised both ways by the new example (empty
  line at 0.5 s while the splash holds, a hint required at 3.5 s once it may be skipped); `.first()` in
  `remaps-a-button` and the Done button's removal follow S4-1 as the body says.

## CI at 37d70b6 (every job, read at 13:00 UTC)

| Job | Run | Result |
|---|---|---|
| plan | 48063682278 | success |
| commit-authors | 48063682278 | success |
| rules | 48063682278 | success |
| static | 48063682278 | success |
| checks | 48063682278 | success |
| games | 48063682278 | success |
| ruken | 48063682278 | success |
| gate | 48063682278 | success |
| preview | 48063682260 | success |

None is red, so no log needed reading. See P-2: none of these jobs runs harness piece 1.

## Edge cases

- **Leaving part-way:** ran. A reload while Jump waits for a key leaves "Jump: Space, Add a key"; a reload in the
  button editor before Save keeps nothing (stick back at 71,830 from a draft at 145,851); a reload mid-jump
  starts clean (on the ground, 0 jumps); the browser's Back steps Controls, Settings, menu, and in play opens
  pause with the tick held (8 then 8, 0.7 s apart). PASS.
- **Slow or failed network:** ran on the small phone. With every request held 400 ms and the font 2.5 s: the page
  says "Loading", the menu comes, no font file is asked for before the switch and two after, no word is cut and
  no two parts overlap. With the font files refused: the switch still shows, the words stay in the plain font
  (both faces "error"), nothing is cut. With the network gone after load, play goes on (tick 1 to 38). PASS.
- **Smallest phone (375×667 upright, 667×375 sideways):** ran. Every screen is reachable and plays by touch.
  Upright in play, Jump and Run overlap (P-1). Sideways, Settings shows 55 px of a 311 px list (P-3). PASS for
  this change; the two defects are the shell's.
- **WebKit:** did not run. This container has no WebKit and no job in this repo's CI runs one, so there is no job
  to name (P-5). The shell's own journeys run under WebKit in Framework's CI (`phone-webkit`). NOT RUN.

## Important

**I-1.** UNIT: `harness/cases/core/settings-for-everyone.ts`, `docs/superpowers/features.md`.
TAG: Important.
REQUIREMENT: `REVIEW.md`, standing rules: "Every journey creates, reads, updates and deletes what a person can
make in it, and the journey tests cover all four."
REASON: the new journeys make a second key and a layout choice and read them, but no case removes either.
EVIDENCE: `core/adds-a-second-key` ends after Space and X both jump; `core/uses-a-layout` ends under "Letter keys";
no case in the file presses "Put Jump back", "Put the controls back" or goes back to "Normal". Step 3's
`core/remaps-a-button` does cover its undo. By hand both work (above), so this is a missing test, not a bug.
EXPECTED: `core/adds-a-second-key` goes on: "Put Jump back", the line reads "Jump is back to how it came.", and in
play Space jumps and X does not. `core/uses-a-layout` goes on: back to "Normal" with "Use this layout", and K no
longer jumps. Their feature-map rows say so.
FIX: those two cases and their two rows only. No example file changes.

## Nits

- **N-1.** `examples/core/settings-for-everyone/public/config/controls.json`: criterion 25 names the layouts
  "Normal, Arrow keys, Easier"; the example has "Normal, Letter keys, Easier", because its Normal is already the
  arrow keys (as Framework's own `layouts.spec.ts` does). Sensible, but the body should name the difference.
- **N-2.** `messages/en.json`, `normalSays`: "The keys the game came with." shows on a phone that has no keys and
  over a pad's buttons. "How the game came." fits all three.
- **N-3.** `messages/`: the game's own words are English only (as step 3's example); a Spanish browser gets the
  shell in Spanish and these 12 words in English. Add `es.json` when the folder is next touched.
- **N-4.** No case in this example measures the sections that follow the device, the slider or "Move the
  on-screen buttons" (criterion 25 asks no case for them; checked by hand above). Add one when the file is next
  touched.

## Pre-existing (not this change; for the queue)

- **P-1. On the small phone held upright, Jump and Run overlap in play.** `REVIEW.md`: "No two controls overlap,
  on any screen, at any size in the device matrix." Measured at 375×667, locally and on the live preview: Jump at
  283,427 and Run at 230,458, each 80 px across, centres 61 px apart, boxes overlapping 28×49 px; a tap in the
  middle of the overlap is inside both circles and goes to Run. The cause is the shell's first places
  (Framework `packages/shell/src/features/touch-controls/layout.ts`, `firstPlaces`: 0.86 and 0.72 of the width
  are 52 px apart at 375). A game's files cannot place the buttons, so this example cannot fix it; it is the
  first example with two buttons, so the first to show it. No overlap at 667×375 (13 px gap) or 820×1180 (35 px).
  Expected: a Framework row, fixed before the core examples go live, with a measured check on the small phone.
- **P-2. CI does not run harness piece 1.** `.github/workflows/ci.yml`: `games` runs `pnpm check:games` and
  `pnpm test`; `ruken` runs piece 2; nothing runs `node harness/run.ts --piece 1`. So the 38 browser cases,
  these 11 among them, pass only where a session runs them (the builder at d8f4550, this review at 37d70b6).
- **P-3. On the phone held sideways (667×375), Settings shows 55 px of its 311 px list** (the game box is 227 px
  of the 375, between the top bar and the controls strip). It scrolls, but one row shows at a time. The body
  reports it; a shell layout matter.
- **P-4. The picker and the caps say "ShiftLeft"**, a key's code name, where a person would read "Left Shift"
  (the drunk-grandma rule). The shell's key names.
- **P-5. This repo has no WebKit run**, in CI or in a cloud session, so `REVIEW.md`'s WebKit line can never name a
  job here.
- **P-6.** By keyboard, "Click to try" is the seventh Tab stop, after the top bar and the strip, with one stop that
  has no name before it. The shell's page.

## Verdict

**37d70b6 FAIL: 1 important.** The example itself does what criterion 25 asks, on the three sizes and on the live
preview. One fix: I-1, two harness cases and their rows.
