4d69e5c PASS

Task: the one review of Examples #85 (Record and replay: the flag gets a pole; step 8 design round F2, #84 review N1).
Last commit judged: 4d69e5c. Next step: the builder cherry-picks this file and merges; the design round takes its last
look at the flag on the preview. Open decisions: none. Written 2026-12-15 23:44 UTC (`date -u`). Reviewer: Fable 5.2,
medium. Changed nothing but this file.

# Examples #85 at 4d69e5c: PASS, no Important finding

Lane 2 (`harness/`: one new case on three sizes and its piece lines). Judged against the pull request's own criteria
and finding F2 of Framework `audits/2026-12-15-step-8-record-and-replay-design-round.md`. Two nits and one pre-existing
note, below. Read from `main` (6036a69): `REVIEW.md`, `features.md`, `queue.md`. Read at the head: the whole diff
(5 files, +48 -4), the body, `## Reaches`, both commits (author and committer McThayDT, a `Checked:` line, no trailer).
No live-state file is left on the branch.

Not done here: I did not open the mockup's own source. That the pole and cloth match boards 2 to 4 is the design
round's last look, on this preview; what I judged is that a flag on a pole is drawn and that only what is drawn wins.

## Criteria

| Criterion | Result | Evidence |
|---|---|---|
| A grey pole 4 by 64 and a red cloth 28 by 20 at its top; only those two win; `position2D` gets only `{ x, y }` | PASS | `main.ts` 11, 19-20, 47. Live on the preview, `state().entities` at three sizes: pole (588, 220) 4 by 64 `#c2c3c7`, cloth (588, 220) 28 by 20 `#ff004d`, each `position2D` holding x and y only. Seen as a flag on a pole in the 1280 by 720 picture |
| A case on three sizes walks the gates, goes under the cloth clear of the pole, still shows play, then wins on the pole | PASS | `flag-wins-where-drawn-phone`, `-tablet`, `-computer` passed here (11.2 s, 10.6 s, 10.1 s). By the numbers: held at (612, 264) the square is 596 to 628 by 248 to 280, 4 px right of the pole and 8 px under the cloth, inside the old 28 by 64 box; the walk in passes below the pole's foot (the square's top at 314, the foot at 284) and only rises once its left edge is at 596 |
| The case fails on the old box | PASS | With `pole` put back to 28 by 64 in a scratch edit (restored after) and the example rebuilt: `Standing under the cloth, clear of the pole, the shell shows "win", not "play".` |
| Every existing record-and-replay case still passes | PASS | Piece 1 here: all 18 old `core/record-and-replay-*` and the 3 `core/controls-strip-record-and-replay-*` passed. The usual round first meets the flag on the same tick as before (the pole's left edge is the old box's left edge), so `watches-the-round` still ends on the round's own hash |
| `main.ts` under 60 lines | PASS | 58 |
| The playable preview link | PASS | Line 3 of the body; https://pr-85-automata-examples-preview.ruken-beta.workers.dev/record-and-replay/ played at three sizes |

## Reaches

Graphify (Examples, index at 6036a69, the base): `examples/core/record-and-replay/main.ts` exports nothing and no file
imports it; it imports `@automataframework/core` and `@automataframework/2d`. The body says the same. The case file
exports only `cases`, read by the harness; `pieces.ts` and `features.md` gain the three ids. Nothing left out.

## What ran (all at 4d69e5c)

| Check | Result |
|---|---|
| `node harness/run.ts --piece 1`, once (Chromium on SwiftShader) | 118 of 122. Failed: `core/star-saves-then-comes-back-phone` (P1) and the three `splat/shows-on-*` (`ERR_HTTP_RESPONSE_CODE_FAILURE`: the splat spike is not built in this container, as the body also says; this diff does not touch it) |
| The new case against the old box | Fails, as above |
| Preview, 375 by 667, 1024 by 768, 1280 by 720: play at 0.5 s and 3.5 s | Play at both looks, the entities read at each size |
| CI, every job at 4d69e5c | `plan`, `rules`, `commit-authors`, `checks`, `static`, `games`, `ruken`, `gate`, `preview`: all success (runs 49673342545 and 49673342448) |

## Edge cases

- Leaving mid-request: PASS, nothing to leave. The diff adds no request; the round is won and the win card reached in
  the new case with no network call of the example's own.
- Slow or failed network: PASS for this change. Same reason; the preview loaded and played over the real network.
- The smallest phone: PASS. The new case on the phone profile; the preview at 375 by 667.
- WebKit: not run here (the container has none) and no CI job plays an example on WebKit (queue row, #79 review P2).
  The change is two rectangles and one more box test, with no browser API.

## Standing rules

A changed picture: the flag now follows the mockup the owner approved; the step 8 screens page shows it to them.
Feature map: three rows for three ids, and `tests/feature-map.test.ts` is green in CI. No copy, control or input changed.

## Findings

UNIT: the pull request body, `## Checks`. TAG: Nit (N1). REQUIREMENT: report honestly. REASON: it says "CI runs the
whole piece", but no workflow runs the harness page cases. EVIDENCE: `ci.yml` 132-153, `games` runs `pnpm check:games`
and `pnpm test` only, and no other workflow calls `harness/run.ts` with a piece. EXPECTED: the body says piece 1
runs only locally (118 of 122 here, the four misses named above). FIX: one line in the body.

UNIT: `examples/core/record-and-replay/main.ts` 11 and 51-52. TAG: Nit (N2). REQUIREMENT: keep it simple. REASON: two
constants share a line and the blank line before `const game` went, to hold the count. EVIDENCE: the diff.
EXPECTED: one constant a line. FIX: when the file is next touched, if the count allows; `main.ts` only.

UNIT: `core/star-saves-then-comes-back-phone`. TAG: Pre-existing (P1). REASON: the queued flake ("A new game never
starts on a star"). EVIDENCE: in piece 1 it failed with `Autosave's card says "Autosave Stars 2 ...", not "Stars 1"`;
run alone once to tell a flake from a break, it passed. This diff does not touch that example. FIX: its queue row;
add this "Stars 2" sighting to `flaky/2026-12-15-star-saves-first-star-under-square.md`.
