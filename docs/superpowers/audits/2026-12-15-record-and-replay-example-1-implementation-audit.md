1d0dc6a PASS

Task: the one review of Examples #84 (the Record and replay example, Framework step 8 unit S8-2, criterion 25).
Last commit judged: 1d0dc6a (the recheck, at the end). Next step: the builder cherry-picks this file and merges.
Open decisions: none. Written 2026-12-15 22:02 UTC (`date -u`). Reviewer: Fable 5.2, medium. Changed nothing but
this file.

# Examples #84 at 80b4616: PASS, no Important finding

Lane 2 (`harness/`). Judged against criterion 25 of Framework's
`docs/superpowers/specs/2026-12-09-step-8-record-and-replay-design.md` (read from Framework `main`), the pull request's
own criteria, and boards 1 to 6 of the approved mockup (https://claude.ai/artifact/PgJPmYXJ5LUUBFUuRpTeES, read from
its source `/mnt/project-files/step-8-mockup/index.html`). Six nits and four pre-existing notes, below.

Read from `main` (63a26cc): `REVIEW.md`, `docs/superpowers/features.md`, `docs/superpowers/queue.md`. Read at the
head: the whole diff (31 files), the body, its `## Reaches`, the commits (author and committer McThayDT, a `Checked:`
line, no trailer).

**Two heads.** The review began at 1927433 and every local run below was made there. 80b4616 came while it ran; `git
diff --stat 1927433 80b4616` is one file, `docs/superpowers/live/claude-project-thread-8bp6mk.md`, deleted (4 lines).
No code, test or screen differs, so the runs stand for 80b4616. CI and the live preview were read at 80b4616.

## Criteria (criterion 25)

| Criterion | Result | Evidence |
|---|---|---|
| The square and three gates are Koota entities with `position2D`; gates passed in the store and on the HUD as "Gates n / 3" | PASS | `main.ts` 6-7, 16-21, 41-42; `hud.json`; the HUD read "Gates 0 / 3" live at four sizes and counted 0, 1, 2, 3 in `watches-the-round` |
| `checkpoint()` at each gate; `slowMotion(0.5)` on the 20 ticks before the win | PASS | `main.ts` 43, 46-49; three dots counted live at four sizes; `slow-moment` on three sizes |
| Win card: "Watch the replay" main, then "Play again", "Main menu" | PASS | `win.json`; live at four sizes, in that order, the focus on "Watch the replay" |
| Pause has Settings; Accessibility is the four drop-downs, Game speed under Playing | PASS | `pause.json`, `access.json`; live: four headings, all closed on a first visit, one open at a time |
| Top bar, "Click to try", the controls strip; six languages, only its own words written | PASS | `page.json`; four words in six files; `tests/examples/record-and-replay.test.ts`; the three `controls-strip-record-and-replay-*` cases |
| README: what it shows, only the button, `checkpoint()` and the dots, Game speed, patterns | PASS | read whole; in step 7's form |
| Harness cases on three sizes, each a feature-map row | PASS | 18 + 3 rows in `features.md`, 21 ids in `pieces.ts`; all 21 passed here |
| Any example's screen over criterion 20's line is folded | PASS | Settings for everyone's Controls: live on the phone "Ready-made layouts", then "Tap instead of hold" and "Move the on-screen buttons"; on the computer also "Your keys" (hidden on touch, `has-buttons`). No other example's screen has more than five rows |
| Every example on the new packages | PASS | the four `@automataframework/*` at `0.0.1-preview.187.sha-df54e57`, already on `main`; nothing to move |
| Every example's harness cases run | PASS | piece 1 here: 118 of 119; the one miss is P1 |
| Each changed picture on the screens page | handed on | The body leaves this box open and hands it to the slice end's screens page. The builder's 18 pictures are in `/mnt/project-files/step-8-s8-2-screens/`; mine in `/mnt/project-files/step-8-s8-2-review/`. See N6: none of the builder's show the folded Controls |
| Playable preview link | PASS | first line of the body; the `preview` job; played below |

## What ran (at 1927433, cloud container: Node 22, Chromium on SwiftShader, no graphics card)

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | clean |
| `bun test` | 218 pass, 0 fail (30 files) |
| `pnpm lint` | clean |
| `pnpm typecheck` | no type errors in 102 files |
| `pnpm check:games` | all eight "All good" |
| `pnpm build:games`, `pnpm build:splat` | built |
| `node harness/run.ts --piece 1` (once, no rerun) | 118 of 119. All 18 `core/record-and-replay-*`, the 3 `core/controls-strip-record-and-replay-*`, `core/uses-a-layout`, `core/adds-a-second-key` and `core/easier-jumps-early-and-taps-run` passed. Failed: `core/star-saves-then-comes-back-tablet` (P1) |

## The live preview, driven (https://pr-84-automata-examples-preview.ruken-beta.workers.dev, built from 80b4616)

`/record-and-replay/` at 360 by 640 and 640 by 360 (touch), 810 by 1080 (touch) and 1280 by 720 (keys), by
`live.cjs`; measures in `live/log.json` and `live-phone/`.

- **Play, seen 0.5 s and 3.5 s apart:** the square at y 155 to 158 (tick 31 or 32), then y 0 (tick 214 or 215), under
  "Gates 0 / 3", at all four sizes.
- **The win card:** three buttons in order, no overlap, none clipped; 323 by 60 on the phone, 388 by 44 in the 212 px
  box.
- **The replay, seen 0.5 s and 3.5 s apart:** tick 31 or 32, then 213 to 215, at Normal; three dots; it ended on its
  last tick with `same: true` and the play button named "Watch again"; closed, the screen is `win` with the round's
  hash at all four sizes.
- **The bar and the picture:** phone, picture bottom 339, bar top 347.5; 212 px box, 208 and 212 (bar 48 tall, inside
  the box's 264); tablet, 729.6 and 738; computer, 592 and 600. They never meet. No two controls overlap; the
  smallest is 44 by 44.
- **Keys alone (computer):** Enter on the focused "Watch the replay" opens the replay, Space holds it (the tick
  stands), Tab shows a blue ring on the cross, Escape closes to the win card with the focus on "Watch the replay".
- **Accessibility:** four headings closed (60 tall on the phone and tablet, 44 in the 212 px box, 77 on the
  computer); each opens and closes the others. Where my measure found Back's box over a row, the picture shows the
  list fading out above Back (it scrolls under it), not two controls meeting.
- **Settings for everyone's Controls** (`controls.cjs`): folded as criterion 20 says, on the phone, the 212 px box
  and the computer. No console error.
- No console error on any size, but P4.

## CI at 80b4616 (read after every job had ended)

| Run | Jobs | Result |
|---|---|---|
| ci 49656041186 | plan, rules, commit-authors, static, checks, games, ruken, gate | success, all eight |
| preview 49656041086 | preview | success |

At 1927433 the same nine were green too (ci 49652629736, preview 49652629615). `private-names` and `fork-guard` do not
start on pull requests (queued on `main` since #73).

## Reaches, checked with Graphify (index at 63a26cc, the branch's base)

- `smallExamples()`: callers are `harness/run.ts` (`buildSmallExamples`, `main`), `harness/cases/core/controls-banner.ts`,
  `tests/examples/layout.test.ts`, `tests/harness/examples.test.ts`, `tests/harness/frame.test.ts`. All five are in
  the body.
- `missingLetters` moved from `tests/examples/say-hello.test.ts` to `tests/examples/letters.ts`: its one caller was
  the test itself; both tests import the new file. The body names the move.
- The tests listed ran, here (above) and in CI. No caller is left out.

## Changed tests, read first

- `settings-for-everyone.ts`: five `openSection` lines, each before a press on a row now inside a drop-down. No
  measure changed; the three cases passed.
- `say-hello.test.ts`: the same three checks, through the shared `letters.ts`.
- `tests/harness/examples.test.ts`: one id added to the list.

## Edge cases

- Leaving mid-request: PASS. The page loaded again 0.7 s into a playing replay, at four sizes: the menu comes back,
  no bar is left, no page error (`live.cjs`, `reloadMidReplay`).
- Slow or failed network: PASS. With the network off after the load, a whole round, its replay to the last tick
  (`same: true`), Settings and every drop-down worked at four sizes (`offline`). Nothing is fetched after the load.
  But P4.
- The smallest phone: PASS. Driven at 360 by 640 and at 640 by 360, smaller than the harness's 375 by 667, where all
  seven phone cases also passed.
- WebKit: not run here (the container has none) and this repo's CI has no WebKit job (queued, P2). The shell's replay,
  speed and drop-down journeys ran on WebKit in Framework's CI at df54e57, the commit these packages were built from:
  `browser 1 of 10` to `browser 10 of 10` and `browser-all`, all success. PASS on that evidence; this example on
  WebKit: assumed to pass, not tested.

## Against the mockup

Boards 1, 3, 4 and 6 match: the dimmed cover, the win card's one new main button, the bar (two lines on the phone,
one elsewhere, 48 px in the 212 px box, the two save buttons beside the cross), and the four drop-downs. Boards 2 to
4 differ in the game's own picture, N1.

## Findings

No Important finding.

UNIT: `examples/core/record-and-replay/main.ts` 11, 17-19. TAG: Nit (N1). REQUIREMENT: the Gauntlet bar (the screens
match the mockup's boards); `REVIEW.md`, a changed picture has the owner's approval. REASON: the flag is drawn as a
red block 28 by 20 with no pole, while what wins is a box 28 by 64, so the square can win in the empty space under
the block; the gates are filled bars where boards 2 to 4 draw outlined gates and a flag on a pole. `position2D(flag)`
is also handed a width and a height it has no use for. EVIDENCE: `live/tablet-06-win.png` (the square under the
block); `live/computer-10-keys-replay-paused-focus.png`; `mock/mock-01.jpg`. EXPECTED: what wins is what is seen, and
it reads as a flag. FIX: a pole (one more thin rectangle the height of the box) and `position2D({ x, y })`; the look
of the gates only if the owner asks after the step 8 screens page, as with say-hello's stars. `main.ts` only (the
round in the case file may need its last point checked).

UNIT: `docs/superpowers/features.md` 166. TAG: Nit (N2). REASON: a blank line splits the controls strip's table, so
the three new rows are drawn outside it. EVIDENCE: lines 165 to 169. EXPECTED: one table. FIX: delete line 166.

UNIT: `examples/core/settings-for-everyone/README.md` 9-13, 42-45. TAG: Nit (N3). REASON: it still says the Controls
screen is a `layouts` list then a `controls` list; it is now two drop-downs and a `"from": "tap"` list. EVIDENCE: the
file beside `controls-screen.json`. EXPECTED: the README says what the file holds. FIX: those lines only.

UNIT: `harness/cases/core/record-and-replay.ts` 158 and `settings-for-everyone.ts` 149. TAG: Nit (N4). REQUIREMENT:
DRY; Framework criterion 20 ("one helper, `openSection`"). REASON: `openSection` is written twice, with `reaches`,
`press` and `choose` beside it. EXPECTED: one helper every case file imports. FIX: move it to a shared harness file
when either is next touched.

UNIT: the pull request body, `## Checks`. TAG: Nit (N5). REQUIREMENT: report honestly. REASON: it says piece 1's
result "is posted as a comment below"; the only comment is the preview job's. EVIDENCE: the issue's comments at
22:00 UTC. EXPECTED: the result in the body. FIX: one line in the body, for instance "piece 1: 118 of 119 at 1927433
(the reviewer's run; the miss is the queued Saves flake)".

UNIT: the step 8 screens page. TAG: Nit (N6). REQUIREMENT: criterion 25, each changed picture on the screens page.
REASON: the builder's 18 pictures show only the new example; Settings for everyone's Controls changed too. EVIDENCE:
`/mnt/project-files/step-8-s8-2-screens/`. EXPECTED: the folded Controls on the page. FIX: the slice end takes
`controls-*.png` from `/mnt/project-files/step-8-s8-2-review/live/` or shoots its own.

UNIT: `examples/core/save-and-come-back`. TAG: Pre-existing (P1). REASON: `core/star-saves-then-comes-back-tablet`
failed once with "A new game wrote the Autosave before any star", the flake recorded in
`flaky/2026-12-15-star-saves-first-star-under-square.md` and queued. This change does not touch that example. Seen
here on the tablet; the record names the phone and its siblings. FIX: its queue row.

UNIT: the Examples harness. TAG: Pre-existing (P2). REASON: no example runs on WebKit. FIX: its queue row.

UNIT: Framework, the test API. TAG: Pre-existing (P3). REASON: the builder's own find: after a win on a tick that
asked for `slowMotion`, `speed()` still reads 0.5 on the win card. Nothing plays then. FIX: a Framework queue row.

UNIT: the preview Worker. TAG: Pre-existing (P4). REASON: on my first load at 360 by 640 one file answered 500 and the
game never became ready (60 s); the second run, minutes later, loaded clean, as did the other three sizes. Seen
once; cause not found. EXPECTED: a failed file is asked for again or said plainly. FIX: none here; a note for the
preview's row.

## Verdict

`80b4616 PASS`. The example does what criterion 25 asks at every size, its 21 cases and the three changed cases pass,
CI is green at the head, and the live preview plays as the cases say. N2, N3 and N5 are one small edit each and worth
doing before the merge; none blocks. N1 is the one a person will notice.

## Recheck at 1d0dc6a

Old line 1: `80b4616 PASS`. Written 2026-12-15 22:09 UTC (`date -u`). Read only `git diff 80b4616 1d0dc6a`: this
audit file as cherry-picked (bcc122c, the same 177 lines) and the fix commit 1d0dc6a, docs only, by McThayDT.

- N2, fixed: `docs/superpowers/features.md` loses the blank line; the three Record and replay strip rows are in the
  strip's table.
- N3, fixed: `examples/core/settings-for-everyone/README.md` lines 9-13 and 42-46 now say the Controls screen is two
  drop-downs ("Ready-made layouts", "Your keys", "Your buttons" after a pad), with Tap instead of hold and "Move the
  on-screen buttons" as plain rows. That is what `controls-screen.json` holds and what I saw live.
- N5, fixed: the body says piece 1 ran locally at 1927433, 119 of 119 (the builder's run; mine was 118 of 119, P1).
- N1 and N4 are in the body for later. N6 is not in the body; the slice end's screens page still owes the folded
  Controls picture.
- No code, test, case or screen file changed, so nothing was run again.

CI at 1d0dc6a, read after every job had ended: ci 49658973153 (plan, rules, commit-authors, static, checks, games,
ruken, gate) success, all eight; preview 49658874787 success. An earlier ci run at the same commit, 49658874668, was
cancelled 30 s in when the second began: rules, static, checks, games and ruken read "cancelled", and its gate
"failure" on the one step "Every check that applies ran and passed", because those it waits on were cancelled. No
check failed. `private-names` and `fork-guard` did not start (`startup_failure`), as before.

`1d0dc6a PASS`.
