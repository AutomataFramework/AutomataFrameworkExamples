153ab31 PASS

Task: the one review of Examples #87 (the Change it live example, Framework step 9 unit S9-2, criterion 16).
Last commit judged: 153ab31 (the recheck, at the end). Next step: the builder cherry-picks this file and merges.
Open decisions: none. Written 2026-12-16 01:39 UTC, recheck 01:50 UTC (`date -u`). Reviewer: Fable 5.2, medium.
Changed nothing but this file.

# Examples #87 at 2452acb: FAIL, one Important finding (fixed at 153ab31, see the recheck)

Lane 2 (`harness/`, root `package.json`). Judged against criterion 16 of Framework's
`docs/superpowers/specs/2026-12-09-step-9-content-files-design.md` (read from Framework `main`), the pull request's
own criteria, board 1 of the approved mockup (https://claude.ai/artifact/Npx9wMqGZxuxMDLC9A6pWY, as the spec's
layout sketch describes it) and `REVIEW.md` from Examples `main`.

The example itself is good: every criterion I could drive holds, at five sizes. One thing blocks: what the pane
does when a ready-made file does not arrive, or arrives late.

## What was read and run

- The diff `origin/main...21ad901` (34 files), whole. `git diff 21ad901 2452acb` is three doc files from `main`
  (#86's audit, a flaky record, `queue.md`); none of the pull request's files moved, so what ran at 21ad901 stands
  for 2452acb.
- `pnpm install --frozen-lockfile`, then `bun test` at 21ad901 and again at 2452acb: 230 pass, 0 fail.
- `pnpm build:games` at 21ad901: all 9 examples built.
- The 18 `core/change-it-live-*` cases and the 3 `core/controls-strip-change-it-live-*` cases, on the container's
  Chromium (SwiftShader), at 21ad901: 21 of 21 pass.
- The live preview (https://pr-87-automata-examples-preview.ruken-beta.workers.dev/change-it-live/) driven with
  Playwright at 360 by 640, 375 by 667, 640 by 360, 820 by 1180 and 1440 by 900
  (`/mnt/project-files/step-9-s9-2-review/live.cjs`): boxes measured, each file picked, six kinds of typed text, a
  press in the pane, keyboard focus, failed, slow and left network, Spanish.
- Graphify (index at 46159d6): `harness/cases/core/controls-banner.ts` exports only `cases` and imports
  `ready.ts`, `cases.ts`, `examples.ts`, `profiles.ts`, as `## Reaches` says. No other changed file exports a
  symbol with a caller outside the new example. No caller is left out.

## CI at 2452acb

Every job ended, all green: `commit-authors`, `plan`, `rules`, `checks`, `static`, `games`, `ruken`, `gate`
(run 49693937764) and `preview` (run 49693937617). No job of the pull request plays harness cases; the 21 cases
above ran here.

## Criterion 16, piece by piece

| Piece | Result | Evidence |
| --- | --- | --- |
| Square and stars are Koota entities with `position2D`; stars caught in the store; HUD "Stars n / m" | PASS | `main.ts`; HUD read "0 / 3", "1 / 9", "1 / 5" live |
| `level` kind, schema in `content/kinds/level.json` with the ranges and `examples` | PASS | the file; "count 99" answered `"count" is 99, but the most it can be is 12.` |
| Systems read the level each tick; `reload` keeps the square and the caught stars, fits the stars | PASS | `busy-day` cases; live: square stayed, "1 / 9" with eight out |
| Pane beside the game when wide and sideways, under it upright; never over it | PASS | measured, table below |
| Drop-down of four files, text with line numbers, the line under it | PASS | live at five sizes |
| Mistake: "Line 7:", core's sentence, "The game keeps the last good file.", line marked and in view | PASS | `mistake-named` cases; live |
| Typing 9 for the speed is taken | PASS | `typed-speed` cases |
| Top bar, "Click to try", controls strip; six languages | PASS | strip cases; Spanish pane words live; unit test of the six key sets |
| With keys alone the drop-down, the text and the game are each reached | PASS | `keys-alone` cases; focus ring `solid 3px rgb(143,168,255)` on the drop-down |
| README: what it shows, the schema, `reload`, `npm run dev`, patterns | PASS | read |
| Harness cases at three sizes, each a feature map row | PASS | 21 rows, 21 cases, `pieces.ts` |
| "the game's three listed level files" | differs, accepted | N2 |

Measured boxes on the live preview (x, y, width, height in px). No pair of pane, game box, top bar, drop-down,
text and line meets at any size, and nothing is off the page.

| Size | Game box | Pane | Drop-down | Text | Line |
| --- | --- | --- | --- | --- | --- |
| 360 by 640 | 0, 52, 360, 203 | 0, 351, 360, 290 | 8, 360, 344, 48 | 8, 416, 344, 172 | 8, 595, 344, 37 |
| 375 by 667 | 0, 52, 375, 211 | 0, 359, 375, 308 | 8, 368, 359, 48 | 8, 424, 359, 190 | 8, 622, 359, 37 |
| 640 by 360 | 0, 52, 377, 212 | 377, 0, 263, 360 | 386, 8, 246, 48 | 386, 64, 246, 224 | 386, 296, 246, 56 |
| 820 by 1180 | 0, 52, 820, 461 | 0, 577, 820, 603 | 14, 592, 792, 48 | 14, 652, 792, 465 | 14, 1129, 792, 37 |
| 1440 by 900 | 0, 52, 994, 784 | 994, 0, 446, 900 | 1009, 14, 417, 48 | 1009, 74, 417, 763 | 1009, 849, 417, 37 |

Play was looked at twice, 3 s apart, at each size: the square went from x 300 to x 600 with the right arrow held.

## The points the coordinator asked to weigh

- **Ready-made levels unlisted under `public/ready-made/`.** Right call. Core refuses text whose id is another
  file's (typed live: `"id": "other"` is named on line 3 and nothing changes), so one `level` in the game and three
  texts of it is the simple shape. The unit test sends each one through `replaceContent`, so a broken ready-made
  file fails `bun test` even though `automata check` never reads it. The spec's words differ: N2.
- **`tests/harness/examples.test.ts`, the `startGame` line.** Fine. The new pattern takes only the old line or
  `const { changeContent } = startGame(game`; the old examples still match the old form, and `run(game)` is still
  refused.
- **`controls-banner.ts`, the strip's bottom.** Fine. For a root that is the body it still compares against the
  window's height, as before, so the 24 older cases judge what they judged; for this example it compares against
  the game column's bottom. The other measures (height 96 or 64, under the canvas, bar over it) are untouched.
- **Top bar over the game column only.** Not blocking: N1.
- **`rooms` schema for music-and-sounds.** Fine. The `games` job ran `automata check` on it green, and the schema
  says what `rooms.json` holds, no more.

## Finding

### I1

UNIT: `examples/core/change-it-live/pane.ts` (`read`, `textOf`, the drop-down's `change` listener).
TAG: Important.
REQUIREMENT: `build`'s quality bar (a core journey with its error and recovery states; a slow or failed network),
which `REVIEW.md` makes Important when it fails; and the pull request's own criterion "Picking or typing a file
changes the running game at once".
REASON: when a ready-made file fails to arrive, or two arrive out of order, the drop-down, the text and the game
stop agreeing, the pane still says "All good.", and picking again never mends it.
EVIDENCE: on the live preview at 360 by 640, with `page.route('**/ready-made/**', ...)`:
- Request aborted (offline), then "Busy day" picked: the drop-down shows "Busy day", the text is still Calm night,
  the HUD is still "0 / 3", the line says "All good. The game is using this now.", and the page throws
  `TypeError: Failed to fetch` twice, uncaught. With the network back, picking Calm night and then Busy day again
  changes nothing: `texts` keeps the failed promise for good.
- Answer 500 with the body "Internal error": that body is put in the text box as if it were the level and named
  as a mistake on line 1. With the network back, picking Busy day again shows the same body: the bad answer is
  kept too (`fetch(...).then((answer) => answer.text())` never looks at `answer.ok`).
- Busy day slowed by 3 s, Giant square picked meanwhile: 4.5 s later the drop-down shows "Giant square" while the
  text has `"size": 28` and the HUD "0 / 9", which is Busy day. The later answer of the earlier pick won.
EXPECTED: after any pick, the drop-down names the file whose text is shown and the game uses. A file that does
not arrive is never called "All good": either the pick goes back to the file shown, or the line says so in the
game's own plain words. A failed read is not kept, so picking again works once the network is back. No uncaught
error. A harness case (Playwright's `route` can abort and delay) holds it.
FIX: in `pane.ts` only: treat `!answer.ok` and a thrown fetch as a failed read, drop it from `texts`, ignore an
answer whose pick is no longer the one chosen, and on a failed read put the drop-down back or say it. May also
touch `messages/*.json` (only if a new line of words is added, in all six), `harness/cases/core/change-it-live.ts`,
`harness/pieces.ts` and `docs/superpowers/features.md` for the new case, and the README if it names the line.

## Nits (do not block)

- **N1, top bar.** On the computer the top bar is 994 px wide over the game column, not the page's 1440 px as board
  1 draws it; sideways it is 377 of 640 px and still holds the name and three icons. It reads cleanly, and the
  shell lays the bar in the root it is given, so a full-width bar is a Framework row, as the body says. The
  picture differs from the approved mockup, so it is the owner's to see on the slice's screens page (`visual-check`).
- **N2, the spec's words.** Criterion 16 says "the game's three listed level files". Two are unlisted, for the
  reason above. One line of the spec should say so at the slice's end, so the walk does not trip on it.
- **N3, README line 8.** "The square stays where it is" holds unless the new square is too big for where it
  stands: at x 600, picking Giant square (120 px) moved it to x 520 so it fits, and it caught a star there
  ("1 / 5"). Right behaviour; the README could say "unless it no longer fits".
- **N4, `send`.** While `changeContent` answers an empty list it asks again every 200 ms with no end. It ended at
  once in every run here; a bound, or a comment on why none is needed, would do.
- **N5, line numbers.** Each file ends with a newline, so the box numbers an empty line 16.

## Pre-existing (Framework, not this pull request)

- **P1.** Core's sentence for a changed id reads `content/level.json says it is "level" "other", but automata.json
  lists it as "level" "level".` Two quoted words side by side with no "kind" or "id" beside them is hard to
  follow. A Framework row.
- **P2.** In Spanish the line reads "Línea 7: "speed" should be a number... El juego sigue con el último archivo
  bueno.": core's sentences are English only, as the spec says. Noted for the design round.

## Edge cases

- Leaving mid-request: PASS. With Busy day slowed, the page was left 0.2 s after the pick and come back to: the
  cover shows again, no page error (`live.cjs`, `leave`).
- Slow or failed network: FAIL. I1 (`live.cjs`, `failed`, `error-500`, `slow`).
- The smallest phone: PASS. Driven at 360 by 640 and at 640 by 360, smaller than the harness's 375 by 667, where
  all seven phone cases also passed: nothing meets, nothing is off the page, the drop-down is 48 px high.
- WebKit: not run. This container has no WebKit, and no job of this repo plays cases on it (the harness runs on
  Chromium). Assumed to pass, not tested. The pane uses a plain `select`, `textarea`, flex and `dvh`, nothing
  WebKit lacks.

## Recheck at 153ab31

The line before: `2452acb FAIL: 1 important`. Read: `git diff 13654df 153ab31` only (13654df is this audit,
cherry-picked onto 2452acb): `pane.ts`, one new word in the six `messages/` files, one new case at three sizes,
its three ids in `pieces.ts` and three rows in `features.md`. Nothing outside I1's bound.

- **I1: fixed.** `read` rejects on a thrown fetch and on `!answer.ok` and forgets the failed read; the pick's
  listener drops an answer whose pick is no longer chosen, and on a failed read puts the drop-down back to the
  file shown and says "That file did not open. Try again." (`didNotOpen`, in all six languages; typing or a good
  pick clears it).
- The same three drives as before, on the live preview built from 153ab31, at 360 by 640 (`live.cjs`): request
  aborted, then Busy day picked: drop-down "Calm night", text Calm night, HUD "0 / 3", the line "That file did
  not open. Try again.", no page error; network back and picked again: "0 / 9", "All good.". A 500: the same.
  Busy day slowed 3 s with Giant square picked meanwhile: drop-down "Giant square", the text's size 120, HUD
  "0 / 5".
- `core/change-it-live-file-did-not-come-{phone,tablet,computer}` holds it (abort, a 500, the pick again, a slow
  pick overtaken): 3 of 3 pass here. With the other 18 Change it live cases and the 3 strip cases: 24 of 24, on
  the container's Chromium, at 153ab31.
- `bun test tests/examples tests/harness` at 153ab31: 65 pass, 0 fail (the six key sets and the CJK letters
  among them).
- CI at 153ab31, every job ended, all green: `commit-authors`, `plan`, `rules`, `checks`, `static`, `games`,
  `ruken`, `gate` (run 49695786277) and `preview` (run 49695786380).
- Edge cases now: slow or failed network PASS (above). Leaving mid-request PASS (driven again, no page error).
  The smallest phone PASS (the drives above are at 360 by 640). WebKit: as before, assumed to pass, not tested.
- One new nit, **N6**: the first read of `content/level.json` in `fillPane` has no catch, so if it fails the pane
  stays empty with an uncaught error. The game needs that same file to start at all, so a person would not get
  this far. N1 to N5 stand as notes.
