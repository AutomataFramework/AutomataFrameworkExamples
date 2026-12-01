# Implementation audit: Examples feature map, its test, and the `serve.ts` tidy (round 1)

- Current task: the one lane 2 review of pull request #41, done.
- Last commit: reviewed `c328c5a` (branch `claude/project-thread-sjy34j`), against `main` at `5f7b485`.
- Next step: none for the reviewer; the builder may take the nits when those files are next touched.
- Open decisions: none.

Reviewer: Fable 5.2, medium. Time: 2026-12-01T21:22:57Z. Graphify index: `ce98603`.

## Verdict

`c328c5a PASS`: 0 Important, 3 Nit, 0 Pre-existing.

The pull request's own criterion 4 (the `ci.yml` header spec's plan audit) is a separate audit and is not judged
here. This review covers the feature map, its test, the `serve.ts` change and the queue rows.

## What was read

`REVIEW.md` and `docs/superpowers/owner-rules.md` from `main` (`5f7b485`); `main` has no feature map yet, which is what
this pull request adds. Then the body's acceptance criteria and `## Reaches`, and the diff of all 5 files at `c328c5a`.

## Acceptance criteria

| # | Criterion | Result | Evidence |
| --- | --- | --- | --- |
| 1 | The test fails with no `features.md` and passes here; its fixture names each fault | Met | With the map moved away: 1 pass, 1 fail (`expect(existsSync(path)).toBe(true)`). At `c328c5a`: passes. |
| 2 | Every harness case (16) has exactly one row | Met | 16 ids under `harness/cases/` (5 in `1a`, 11 in `ruken`), 16 rows, each id once, each in the file its row names. |
| 3 | `serve.ts` prints as before; typecheck and lint pass with no `!` | Met | `node harness/ruken/serve.ts` printed the room address and both pass links; `pnpm typecheck` and `pnpm lint` clean. |
| 4 | The spec's plan passes its audit | Not judged | A plan audit, run apart from this review. |
| 5 | CI is green | Met | All 10 check runs on `c328c5a` succeeded, `gate` and `ruken` included. |

## Reaches

- Graphify: nothing imports `harness/ruken/serve.ts`; it imports `harness/ruken/play.ts` (`BUILT`, `PASSES`,
  `startRoom`) and `harness/ruken/stand-in.ts`. This matches the body. No exported symbol changes.
- Graphify: `loadCases` is called by `harness/run.ts`, `tests/harness/examples.test.ts` and
  `tests/harness/harness.test.ts`. The new test is a fourth caller and changes none of them.

## Checks run at `c328c5a`

- `pnpm test`: 127 pass, 0 fail, 18 files.
- `pnpm typecheck`: no type errors in 57 files. Changing `PASSES[1]` to `PASSES[2]` in `serve.ts` made it fail
  (TS2493), so the typecheck does cover the file and the tuple type is what makes the `!` needless. Put back.
- `pnpm lint`: clean.
- Tried to break the map: a deleted row is named ("The case ruken/loads-on-tablet has no row on the feature map.").
  A row pointed at another file in the same folder, and a row written twice, are not caught (nits 1 and 2). Put back.
- Each journey's words were compared with its case's `check` line: all 16 say the same thing in plain words.
- Standing rules: no private game name, plain words, commits by McThayDT with a `Checked:` line each, the body ends
  "Requested by **McThayDT**", and no live-state file is left on the branch.

Not run: the browser harness (`pnpm harness`), since no case or game changed; CI's `games` and `ruken` jobs ran it.

## Findings

### 1

- UNIT: `tests/feature-map.test.ts` (`mapProblems`)
- TAG: Nit
- REQUIREMENT: the map's own promise, "each row names the harness case that proves its journey".
- REASON: a row may name any file in the case's folder, not the file that holds the case.
- EVIDENCE: with the `ruken/pad-moves-and-adds` row pointed at `harness/cases/ruken/saves.ts`, the test reported
  nothing for that row.
- EXPECTED: the test names a row whose file does not export its case.
- FIX: check each row's file against the cases that file exports. Touch only `tests/feature-map.test.ts`.

### 2

- UNIT: `tests/feature-map.test.ts` (`mapProblems`)
- TAG: Nit
- REQUIREMENT: criterion 2, "exactly one row".
- REASON: the test does not notice a case with two rows.
- EVIDENCE: with the `ruken/loads-on-computer` row written twice, the test reported nothing for it.
- EXPECTED: the test names a case that has more than one row.
- FIX: add a "has two rows" sentence for repeated ids. Touch only `tests/feature-map.test.ts`.

### 3

- UNIT: `tests/feature-map.test.ts` (`rowsOf`)
- TAG: Nit
- REQUIREMENT: none broken today; a trap for a later row.
- REASON: a row whose journey starts with "Journey" or "-" is taken for a header and dropped, and a `|` inside a
  journey shifts its cells.
- EVIDENCE: the filter `!/^\|\s*(Journey|-)/` and the plain `split('|')`.
- EXPECTED: only the real header and rule lines are skipped.
- FIX: match the header and rule lines whole. Touch only `tests/feature-map.test.ts`.
