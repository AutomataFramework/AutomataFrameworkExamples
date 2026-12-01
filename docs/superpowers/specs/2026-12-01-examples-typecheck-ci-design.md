# The typecheck in Examples CI

Lane 3: it changes a CI workflow file (`.github/workflows/ci.yml`). Staged: this spec with its plan, a plan audit, the
build, one review, fixes. Merges under the owner's standing merge word (17:21 UTC), as the coordinator ruled.
Expected duration: under 1 hour of build after the plan audit.

## Why

`bun check` failed on `main` for every file and nothing noticed, because no CI job runs it. PR #32 (merged at 49f6e22)
made it real and green and added `pnpm typecheck`. The kit's `release` skill expects lint, typecheck, build and tests to
run in CI as parallel jobs gathered by the one gate. Until the typecheck runs there, a type error can merge again.

## Outcome

Every pull request, merge-queue run and push to `main` that is not docs-only runs `pnpm typecheck`, and the `gate`
fails when it fails.

## Acceptance criteria

1. A test in `tests/workflows/checks.test.ts` fails on `main` today and passes after the change: the `checks` job (which
   the `gate` already needs, and which already installs Bun 1.4.4) has a step that runs `pnpm typecheck`, after
   `pnpm install --frozen-lockfile`.
2. The step's action pins are unchanged: every `uses:` in the job stays pinned to a 40-character commit (the same check
   as `tests/workflows/ruken.test.ts`).
3. The check fails by itself: on the branch, `pnpm typecheck` exits non-zero when a type error is added to a harness
   file (shown locally, then reverted; the reverted commit is never pushed).
4. CI on the pull request is green, with the new step shown running in the `checks` job's log.
5. Nothing else in `ci.yml` changes: `git diff main -- .github/workflows/ci.yml` shows only the added step (and its
   comment line at the top of the file, if the header list of what `checks` runs is updated).

## Boundaries

- One step in the existing `checks` job, not a new job: it already runs on the same runner with Node 24 and Bun 1.4.4,
  so the typecheck adds seconds, and `gate` needs no change.
- Out of scope, reported only: `pnpm lint` also does not run in CI. That is a second problem for its own queue item.
- `.claude/hooks/` stays out of the typecheck (kit code, tested by the `rules` job).

## Plan

| # | Unit | Waits on | Files | Output | Check |
|---|---|---|---|---|---|
| 1 | Failing test | this spec merged | `tests/workflows/checks.test.ts` | a test that reads `ci.yml`, takes the `checks` job and expects `pnpm typecheck` after the install, and no unpinned `uses:` | `bun test tests/workflows/` fails with only the new test failing |
| 2 | The step | 1 | `.github/workflows/ci.yml` | `- run: pnpm typecheck` after `pnpm install --frozen-lockfile` in `checks`; the header comment says `checks` runs the typecheck too | the test from 1 passes; `pnpm lint`, `pnpm typecheck`, `pnpm test` pass |
| 3 | Shown to fail | 2 | none pushed | criterion 3, run locally | `pnpm typecheck` exits non-zero with the added error, zero after the revert |
| 4 | Pull request | 3 | the body | draft PR with `## Lane` 3, criteria, `## Reaches` (`ci.yml` `checks` job, `gate` through it, `tests/workflows/`) | CI green on the head; one review; merge on PASS |
