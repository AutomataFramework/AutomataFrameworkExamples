# The typecheck and lint in Examples CI

Lane 3: it changes a CI workflow file (`.github/workflows/ci.yml`). Staged: this spec with its plan, a plan audit, the
build, one review, fixes. Merges under the owner's standing merge word (17:21 UTC), as the coordinator ruled.
Expected duration: under 1 hour of build after the plan audit.

## Why

`bun check` failed on `main` for every file and nothing noticed, because no CI job runs it. PR #32 (merged at 49f6e22)
made it real and green and added `pnpm typecheck`. `pnpm lint` (oxlint, `--deny-warnings`) is not run in CI either.
The kit's `release` skill expects lint, typecheck, build and tests to run in CI in parallel, gathered by the one gate.
Until they run there, a type error or a lint error can merge. Both pass on `main` at 49f6e22 today.

## Outcome

Every pull request, merge-queue run and push to `main` that is not docs-only runs `pnpm lint` and `pnpm typecheck`,
and the `gate` fails when either fails.

## Acceptance criteria

1. A test in `tests/workflows/checks.test.ts` fails on `main` today and passes after the change: `ci.yml` has a job
   `static`, beside `checks`, with the same `if: needs.plan.outputs.docs != 'true'`, that installs with
   `pnpm install --frozen-lockfile` and then runs `pnpm lint` and `pnpm typecheck`; and `gate` needs `static`, passes
   it in its env, prints it, and requires it to be `success` when the run is not docs-only and `skipped` when it is.
2. Every `uses:` in the new job is pinned to a 40-character commit, the same ones `checks` uses (the same check as
   `tests/workflows/ruken.test.ts`).
3. Each check fails by itself: on the branch, `pnpm typecheck` exits non-zero when a type error is added to a harness
   file, and `pnpm lint` exits non-zero when an unused variable is added to one (each shown locally, then reverted;
   never pushed).
4. CI on the pull request is green, with the `static` job's log showing both commands ran, and `gate` printing its
   result.
5. Nothing else in `ci.yml` changes: `git diff main -- .github/workflows/ci.yml` shows only the new job, the `gate`
   lines for it (needs, env, echo, the docs rule) and the header comment naming it.

## Boundaries

- A new job, `static`, runs in parallel with `checks`, `games` and `ruken`, and only `gate` collects them, as the kit's
  `release` skill says. It uses the same pinned setup as `checks` (pnpm, Bun 1.4.4, Node 24.21.0) and its own install.
- Lint keeps its current rules and its `ruken/**` ignore; no rule is loosened to get green.
- `.claude/hooks/` stays out of the typecheck (kit code, tested by the `rules` job).

## Plan

| # | Unit | Waits on | Files | Output | Check |
|---|---|---|---|---|---|
| 1 | Failing test | this spec merged | `tests/workflows/checks.test.ts` | a test that reads `ci.yml`: the `static` job's docs condition, install, `pnpm lint` and `pnpm typecheck` after it, no unpinned `uses:`; and `gate`'s needs, env, echo and docs rule for `static` | `bun test tests/workflows/` fails with only the new test failing |
| 2 | The job | 1 | `.github/workflows/ci.yml` | the `static` job beside `checks`; `gate`'s needs, env (`STATIC`), echo and docs rule; the header comment names it | the test from 1 passes; `pnpm lint`, `pnpm typecheck`, `pnpm test` pass |
| 3 | Shown to fail | 2 | none pushed | criterion 3, run locally | each exits non-zero with its added error, zero after the revert |
| 4 | Pull request | 3 | the body | draft PR with `## Lane` 3, criteria, `## Reaches` (`ci.yml`: the new `static` job and `gate`; `tests/workflows/`) | CI green on the head with `static` run; one review; merge on PASS |
