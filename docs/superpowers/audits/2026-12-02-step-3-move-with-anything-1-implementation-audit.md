# Implementation audit: step 3, the input example "Move with anything" (Examples #56), round 1

- Current task: review of Examples #56 at `f9928d8`, round 1 (reviewer: Fable 5.2, medium).
- Last commit: `f9928d8` (the pull request's head; this file is the only thing the reviewer adds).
- Next step: the builder merges on green; the two framework bugs below go to Framework's queue.
- Open decisions: none for the owner.

**Verdict: `f9928d8` PASS** (0 important, 5 nits, 6 pre-existing). Written 2026-12-02 13:14 UTC.

Read from `main` (`8568372`): `REVIEW.md`, `docs/superpowers/features.md`. Read from the pull request: its body, its
acceptance criteria, `## Reaches`, and the whole diff `origin/main...f9928d8` (17 files, +565 -1).

## What ran

| Check | Result at `f9928d8` |
| --- | --- |
| `pnpm install --frozen-lockfile` | done (framework packages at `0.0.1-preview.83.sha-9a45ec5`) |
| `pnpm test` (reviewer's container) | 173 pass, 0 fail, 23 files |
| `pnpm lint` (reviewer's container) | clean |
| CI check runs on GitHub | all 11 completed with success: `gate`, `games`, `checks`, `static`, `ruken`, `fork-guard`, `private-names`, `preview`, `rules`, `plan`, `commit-authors` |
| Harness cases | not rerun by the reviewer; CI's `games` ran them. The reviewer drove the live preview instead (below) |
| Typecheck, `check:games`, `build:games` | not rerun by the reviewer; CI's `checks` and `games` are green |

## Reaches, checked with Graphify (Examples index at `c013779`)

- `harness/pieces.ts` (`pieces`, `piece`, `pieceProblems`): Graphify lists `harness/run.ts` (`main`) and
  `tests/harness/harness.test.ts`. Both are in `## Reaches`. Linked test: `tests/harness/harness.test.ts`, which ran.
- `harness/cases/core/move-with-anything.ts` exports `cases`, read by `harness/cases.ts` by folder; listed.
- `docs/superpowers/features.md` is read by `tests/feature-map.test.ts`; listed. Five new cases, five new rows.
- No caller is left out.

## Acceptance criteria

| # | Criterion | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Keys move it, two looks 3 s apart differ, two Spaces change the colour twice, HUD reads 2 | PASS | Live: x 304 at 0.5 s, 548 at 3.5 s; two Spaces gave `changes` 2, HUD "2"; Space held 1.5 s gave 1 |
| 2 | Scroll moves it, held click pulls it, right click and Control and a click change the colour once, page stays put | PASS | Live: 20 scrolls up moved it 80 px; mouse held at the corner brought it to 604, 324; a right click gave 1 change; `scrollY` 0 |
| 3 | Pad stick moves it, held A changes the colour once | PASS | Live, stand-in pad: stick right 116 px, up 124 px, half push 60 px, d-pad 120 px in 0.5 s; A held 0.6 s gave 1 |
| 4 | Touch: on-screen stick and button show, button changes once, finger pulls, stick pushes | PASS | Live on tablet, small phone upright and sideways: finger pulled it 240 px right and 120 px up; round button 1 change; on-screen stick 220 px |
| 5 | Remap "Change colour" to C; C works, Space does not; "Put the controls back" returns Space | PASS | Live by keys only: row read "Change colour: C"; in play C 1, Space 0; kept after a reload; after putting back Space 1, C 0 |
| 6 | Things in the world, numbers in the store, `startGame`, under 60 lines, readme with both headings | PASS | `main.ts` is 57 lines; `world.spawn`, `query(...).updateEach`, `store.setKey`; `tests/harness/examples.test.ts` passes |
| 7 | CI green and the preview plays it | PASS | 11 of 11 check runs green; the preview's front page links to `/move-with-anything/`, which returns 200 and plays |

## Live walk (the pull request's preview, built from `f9928d8`)

Driven by the reviewer with Playwright on the preview link, not a local build. Every link on the preview's front page
returned 200 (`/move-with-anything/`, `/open-a-window/`, `/page-around-the-game/`, `/splat/`). No console error, failed
request or 4xx in any walk. Shots and logs (`log.json`, `log-2.json`, `log-3.json`):
`/mnt/project-files/audits/move-with-anything-review-1/`. Builder's shots read:
`/mnt/project-files/audits/move-with-anything-screens/`.

- **Computer (1440 by 900), mouse and keys:** menu, play at 0.5 s and 3.5 s (the square moved, the HUD number read at
  both), pause at 0 s and 3 s (tick 839 at both: the loop stands still), Controls, "Move the on-screen buttons", back,
  Resume, Main menu, New game again (the square is back in the middle, yellow, 0 changes).
- **Keyboard only:** Tab and the arrow keys reach every button; focus shows a blue ring (seen in
  `keys-2-controls-focus-change-colour.png`); Enter opens Controls; Escape and Tab cannot be taken while a row waits
  for a key; Escape pauses and Enter resumes. Space on "New game" does not leak into play (0 changes on arrival).
- **Gamepad only (stand-in pad):** the d-pad moves focus, A presses, Start pauses, B goes back, and "Change colour"
  moves to another pad button (row read "Pad 3"; in play that button gave 1, A gave 0) and back.
- **Small phone (375 by 667) upright and sideways (667 by 375), tablet (820 by 1180):** "Turn your screen sideways"
  then "Play upright anyway", menu, play at 0.5 s and 3.5 s, pause button, Controls, "Move the on-screen buttons".
- **Measured:** buttons are 338 to 509 px wide and 60 to 78 px tall, 17 px text on touch and 22 px on the computer;
  small controls are 44 px or more. No two visible controls overlap, except the one under P5. The two overlaps the
  script reported on the sideways phone are rows scrolled out of sight inside the panel, not on screen.

## Findings

No Important finding.

### Pre-existing (the framework at preview.83, not this diff; queue them in Framework)

**P1. A gamepad's A on "New game" or "Resume" also changes the colour.**
UNIT: `@automataframework/shell` and core's input reader. TAG: Pre-existing. REQUIREMENT: gamepad is a game default
(`REVIEW.md`); the readme says "One yellow square". REASON: the press that picks a menu button is still read as a new
press on the first tick of play. EVIDENCE: 6 of 6 runs (A held 60 ms and 150 ms): after New game the game opens with
`changes` 1 and a red square, HUD "1"; after Resume `changes` 2 (`log-3.json`, `pad-leak-new-game-60ms.png`). Space on
"New game" does not do it. EXPECTED: a game opened by pad starts yellow at 0. FIX: in Framework, the reader starts
play with every held button counted as already down; then add "New game by pad arrives with 0 changes" to
`core/moves-by-pad` here. This is the bigger of the two: the owner plays with a gamepad.

**P2. Giving "Change colour" an arrow key breaks "Move" until the controls are put back.**
UNIT: the shell's remapping. TAG: Pre-existing. REQUIREMENT: remapping (`core/remaps-a-button`'s journey).
REASON: taking one of a stick's four keys shifts the others. EVIDENCE: "Change colour" moved to the left arrow, then
in play the left arrow moved the square 0 px and changed the colour, and the **right** arrow moved it 120 px **left**;
after moving "Change colour" on to C the left arrow still did nothing; the row read "Move: Arrows" throughout
(`steal-1-controls-left-arrow.png`, `log-3.json`). "Put the controls back" restores it (120 px left). EXPECTED: a key
a stick uses is refused, or the stick keeps its other three directions and gets the key back when it is freed.
FIX: in Framework's remapping; then a harness step here.

**P3.** A held right click pulls the square toward it (167 px in 0.8 s), since `pointer` counts any mouse button. The
builder named it in the body.

**P4.** The on-screen button reads "C" (the first letter of "Change colour"), which reads like the C key. On a phone,
Controls lists "Arrows" and "Space", keys the phone does not have. The builder named the first in the body.

**P5.** With no graphics card, the "may run slowly" notice covers the HUD and the pause button on the small phone
upright (its close button overlaps the pause button by 40 by 28 px) until it is closed. Framework queue N11.

**P6.** The page's title is the folder name, "move-with-anything", not "Move with anything" (`harness/examples.ts`,
true of every example). The pause button's name reads "Paused" while the game is playing.

### Nits (fixed when the file is next touched)

**N1.** `README.md` says Controls "moves any of them to another key or button" and "Tap a row". Only "Change colour"
can be changed: the "Move" row's "Arrows" chip looks the same but is plain text (a `span`; a click does nothing).
Say that the button can be moved, or wait for the framework to let a stick be moved.

**N2.** Full words in names (owner, 2026-12-02): in `harness/cases/core/move-with-anything.ts`, `n` (the scroll loop),
`a` and `x` (the pad's `hold`), and `cdp`. `main.ts` is clean (`own`, `at`, `look`, `pointing` are words; `x` and `y`
are coordinates).

**N3.** `core/remaps-a-button` ends on the row reading "Change colour: Space" and never plays Space after putting the
controls back. The reviewer did: Space 1, C 0. One more `whileDoing` would close it.

**N4.** `core/moves-by-mouse-and-trackpad` asks the scroll for 10 px where every other move asks for 40 or 60.

**N5.** `automata.json` lists English only, as `open-a-window` does; Spanish is shown by `page-around-the-game`. The
example's own five lines of words would be cheap to add in Spanish when the file is next touched.

## Standing rules

- Create, read, update, delete: a remap is made, read on its row, changed again and removed by "Put the controls
  back"; the case covers all four. PASS.
- Drunk-grandma test: plain words throughout; one main action per screen. PASS (P4 aside).
- No two controls overlap: PASS at the three sizes, P5 aside.
- Keyboard alone, focus visible: PASS.
- Game defaults: touch, gamepad, keys, mouse and trackpad all drive it. PASS (P1 aside).
- Examples use the stack (owner, 2026-12-02): Koota entity with `position`, `shape`, `mover`; count in Nano Stores;
  input through the framework's reader, no window listeners; `startGame`. PASS.
- Patterns named: Command, Update Method, Game Loop, entity-component-system, layered, Adapter, Observer, in the
  readme and the body. PASS.
- No private game name; screens in `public/screens/`, so no content licence is owed. PASS.
- Changed tests named in the body with why (`tests/harness/examples.test.ts`, `harness/pieces.ts`): PASS.

Devices: the owner's Mac, iPad and gamepad are assumed to pass, not tested; the walk used browser profiles and a
stand-in pad.
