# The typecheck and lint in Examples CI

Lane 3: it changes a CI workflow file (`.github/workflows/ci.yml`). Staged: this spec with its plan, a plan audit, the
build, one review, fixes. Merges under the owner's standing merge word (17:21 UTC), as the coordinator ruled.
Expected duration: under 1 hour of build after the plan audit.

## Why

`bun check` failed on `main` for every file and nothing noticed, because no CI job runs it. PR #32 (merged at 49f6e22)
made it real and green and added `pnpm typecheck`. `pnpm lint` (oxlint, `--deny-warnings`) is not run in CI either. The
kit's `release` skill expects lint, typecheck, build and tests to run in CI, gathered by the one gate. Until they run
there, a type error or a lint error can merge. Both pass on `main` at 49f6e22 today.

## Outcome

Every pull request, merge-queue run and push to `main` that is not docs-only runs `pnpm lint` and `pnpm typecheck`,
and the `gate` fails when either fails.

## Acceptance criteria

1. A test in `tests/workflows/checks.test.ts` fails on `main` today and passes after the change: the `checks` job (which
   the `gate` already needs, and which already installs Bun 1.4.4) has a step that runs `pnpm lint` and one that runs
   `pnpm typecheck`, both after `pnpm install --frozen-lockfile`.
2. The step's action pins are unchanged: every `uses:` in the job stays pinned to a 40-character commit (the same check
   as `tests/workflows/ruken.test.ts`).
3. Each check fails by itself: on the branch, `pnpm typecheck` exits non-zero when a type error is added to a harness
   file, and `pnpm lint` exits non-zero when an unused variable is added to one (each shown locally, then reverted;
   never pushed).
4. CI on the pull request is green, with both new steps shown running in the `checks` job's log.
5. Nothing else in `ci.yml` changes: `git diff main -- .github/workflows/ci.yml` shows only the two added steps (and
   the comment line at the top of the file, if the header list of what `checks` runs is updated).

## Boundaries

- Two steps in the existing `checks` job, not new jobs: it already runs with Node 24 and Bun 1.4.4 and installs the
  dependencies, so lint and the typecheck add seconds, and `gate` needs no change. The kit's "parallel jobs" form is
  not worth a second install for checks this quick; if they grow, they split into jobs then.
- Lint keeps its current rules and its `ruken/**` ignore; no rule is loosened to get green.
- `.claude/hooks/` stays out of the typecheck (kit code, tested by the `rules` job).

## Plan

| # | Unit | Waits on | Files | Output | Check |
|---|---|---|---|---|---|
| 1 | Failing test | this spec merged | `tests/workflows/checks.test.ts` | a test that reads `ci.yml`, takes the `checks` job and expects `pnpm lint` and `pnpm typecheck` after the install, and no unpinned `uses:` | `bun test tests/workflows/` fails with only the new test failing |
| 2 | The steps | 1 | `.github/workflows/ci.yml` | `- run: pnpm lint` and `- run: pnpm typecheck` after `pnpm install --frozen-lockfile` in `checks`; the header comment says `checks` runs them too | the test from 1 passes; `pnpm lint`, `pnpm typecheck`, `pnpm test` pass |
| 3 | Shown to fail | 2 | none pushed | criterion 3, run locally | each exits non-zero with its added error, zero after the revert |
| 4 | Pull request | 3 | the body | draft PR with `## Lane` 3, criteria, `## Reaches` (`ci.yml` `checks` job, `gate` through it, `tests/workflows/`) | CI green on the head; one review; merge on PASS |
