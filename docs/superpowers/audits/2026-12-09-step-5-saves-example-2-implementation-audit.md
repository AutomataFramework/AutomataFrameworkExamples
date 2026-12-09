# Step 5 Saves example (S5-2), implementation audit 2 (recheck of the fixes)

- Current task: the same reviewer's recheck of Examples pull request #73, fix range 386ce44..631067a only.
- Last commit: judged 631067a (the pull request's head); this file is the only thing this commit adds.
- Next step: the builder cherry-picks this file; the reviewer says PASS in words on the new head; then the merge.
- Open decisions: none.

**631067a PASS**

Reviewer: Fable 5.2, medium, the session that wrote audit 1, 2026-12-09 00:21 to 00:26 UTC. Read: the diff
386ce44..631067a (ec5d0bb is audit 1, cherry-picked, author and committer McThayDT; 631067a holds the fixes: three
files, `messages/en.json`, `harness/cases/core/save-and-come-back.ts`, `docs/superpowers/features.md`).

## The three findings

| Finding | Result | Evidence at 631067a |
| --- | --- | --- |
| I1, the menu's line | FIXED | `howTo` is "Collect a star. Reload the page, then press Continue." It is true: a star writes the Autosave, and the menu then has Continue (audit 1's runs). One string changed, nothing else in the example |
| I2, no case saves over a save | FIXED | `core/two-saves-side-by-side-then-one-deleted-*` now plays on, presses the filled Save 2, waits for "Save over Save 2?", checks "Keep it" left the slot's text the same, then "Save over it" and checks the slot holds the square's new place. The `features.md` row and the case's `check` say so. Pass on phone, tablet and computer |
| I3, the hash after a reload | FIXED | `core/star-saves-then-comes-back-*` records `__automata.hash()` when the `:save:auto` key is written, keeps the pause before the reload, and fails unless `loaded` equals it. Pass on the three profiles. It can fail: in audit 1's runs a reload in play, which writes the Autosave again, gave a different `loaded` each time |

N2 is fixed too (`Result`, `across`, `down`). N1, N3 and P1 to P3 stand as notes; none is for this pull request.

## What ran, at 631067a (Node 22.23.5, Chromium 1243 on SwiftShader)

- `pnpm lint` clean; `bun check` no errors in 87 files; `pnpm test` 195 pass, 0 fail; `node harness/run.ts build`.
- The 15 save-and-come-back cases, one by one: 15 of 15.

## CI at 631067a

| Job | Result |
| --- | --- |
| ci (run 48195259966): plan, commit-authors, rules, games, checks, static, ruken, gate | success |
| preview (run 48195259930) | success |
| private-names, fork-guard (`pull_request_target`) | startup_failure, no log; P1 of audit 1, the same on every pull request |

## Edge cases

Nothing in the fix range changes what the game does: one line of words and two test cases. Audit 1's edge-case
lines (leaving mid-save, network gone, the smallest phone, WebKit by Framework CI at aacc992) stand as run at
386ce44. The changed cases ran at the smallest phone (375 by 667): PASS.

## Changed tests

Two cases made stricter, as findings I2 and I3 asked; no assertion was removed or loosened. The pull request body
ends "Requested by **McThayDT**".
