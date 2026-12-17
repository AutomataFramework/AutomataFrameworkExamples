**e6f63b7 PASS**

- Task: one review of Examples #105 (pin 0.0.1-preview.230.sha-ad3360d, One more episode keeps its strip in full screen).
- Last commit: this audit file, on branch claude/project-thread-r9os3b (from main e10c32f).
- Next step: builder cherry-picks this file (McThayDT committer), then ready + auto_merge.
- Open decisions: none.

# Review of Examples #105 at e6f63b7

Reviewer: Opus 5.5, medium. Lane 2. Read `REVIEW.md` and `docs/superpowers/features.md` from `main` (e10c32f), then
the body's criteria, `## Reaches` and the diff `origin/main...e6f63b7` (4 files: `package.json`, `pnpm-lock.yaml`,
`harness/cases/core/pane-examples-upright.ts`, `docs/superpowers/features.md`).

## Acceptance criteria

| Criterion | Evidence | Result |
| --- | --- | --- |
| In full screen, upright and sideways, the part put full screen holds the strip and the strip is whole, both pane examples | Live preview pr-105, `review-105/fs.cjs` (project files): One more episode full = `.episode-page`, holds strip and pane at 320x568 (strip y 472-568), 360x640 (544-640), 640x360 (264-360), 1280x720 (656-720). Change it live full = `.game`, holds strip at all four, as before. New case `fullScreenKeepsStrip` checks containment and wholeness at 360x640 and 640x360. | PASS |
| Leaving full screen puts the page back | Same script: canvas, pane and strip boxes before and after full screen identical at all 4 sizes, both examples (`sameAfter: true` x 8). | PASS |
| Every case of both pane examples passes on the new pin; new check failed first on the old pin | Builder's run, 58 of 58 and the red on preview.228, named in the body. Not rerun here; the live measures above agree with it. | PASS (builder's run) |

Full-screen shots (`pane-examples-upright/sheets/one-more-episode-full-screen.png`, 360x640, 640x360, 1280x720):
game, "Your edition" pane and strip all shown, laid out as on the page; the mockup has no full-screen board, so no
mockup difference. Owner card 00:05 UTC 12-17 ("Yes, like the other examples") is what this delivers.

## Reaches

The pin brings only Framework #251 (`fullscreenPart` in `page/fullscreen.ts`, used by `start.ts`). In Examples only
One more episode passes `StartOptions.strip`, so only its full screen changes; Change it live measured unchanged
(full screen still takes `.game`). Listed callers and tests match. Lockfile diff is the four `@automataframework/*`
versions only.

## Feature map

Both `pane-examples-upright-*` rows gain "still whole in full screen, upright and sideways"; their test is the case
the diff edits. No journey lost its test.

## Edge cases

- Leaving mid-request: no request in this change (pin + full screen). N/A, PASS.
- Slow or failed network: no new fetch. N/A, PASS.
- Smallest phone 320x568: One more episode (capped) full screen holds strip and pane, strip whole (472-568). PASS.
- WebKit: not run; the container has no WebKit and no CI job plays harness cases (known, `examples-repo-gotchas`).

## CI at e6f63b7

gate success, ruken success, games success, static success, checks success, preview success, plan success,
commit-authors success, rules success. 9 of 9 green, none to read.

## Findings

- **Nit** (harness/cases/core/pane-examples-upright.ts): `fullScreenKeepsStrip` clicks `.automata-top-bar button`
  first; a new top-bar button placed first would silently test the wrong button. Expected: find it by its name
  ("Full screen"). Fix when the file is next touched.
- **Nit** (same case): the full-screen check does not assert the pane is whole in full screen for One more episode.
  Measured whole here (e.g. 360x640 pane y 391-544). Add when the file is next touched.

No Important findings.
