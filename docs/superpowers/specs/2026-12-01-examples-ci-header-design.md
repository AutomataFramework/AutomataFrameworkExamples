# The `ci.yml` header comment

Lane 3: it changes a CI workflow file (`.github/workflows/ci.yml`). Staged: this spec with its plan, a plan audit, the
build, one review, fixes. Merges under the owner's standing merge word (17:21 UTC). Comment-only: no job, step, key or
value changes. Expected duration: 15 minutes of build after the plan audit.

## Why

The header comment of `ci.yml` on `main` (5f7b485) has two faults. Line 2 is 130 columns, past the 120 the repo keeps
to. It says a docs-only pull request "skips `checks`", but since #35 the `static` job is skipped too (and `games` and
`ruken` always were), so a reader is told less than the workflow does.

## Outcome

The header says which jobs a docs-only pull request skips, and every line of it fits in 120 columns.

## Acceptance criteria

1. `sed -n 1,7p .github/workflows/ci.yml | awk 'length > 120'` prints nothing (it prints line 2 on `main` today).
   Longer lines further down (an image digest, the `gate` script) are code, not the header, and stay.
2. The header names every job a docs-only run skips: `checks`, `static`, `games` and `ruken`, matching each job's
   `if: needs.plan.outputs.docs != 'true'`.
3. Nothing but comment lines changes: `git diff main -- .github/workflows/ci.yml` shows only lines that start with `#`,
   and `pnpm test` (which includes `tests/workflows/checks.test.ts` and `tests/workflows/ruken.test.ts`) passes.
4. CI on the pull request is green.
5. The pull request changes no product code and no tests (`build`: a change does not quietly edit its own check).

## Plan

One unit, one file. Replace lines 1-6 of `.github/workflows/ci.yml` with:

```yaml
# The merge gate on GitHub's runners, which are free on this public repo. `plan` decides which checks a change
# needs: a pull request that changes only Markdown people read (CLAUDE.md and docs/) skips `checks`, `static`,
# `games` and `ruken`. `checks` runs the Node tests and the content-licence check, `static` runs lint and the
# typecheck beside it, `commit-authors` checks the names and words of a pull request, and `gate` is the one check
# `main` requires: it passes only when every job that applies ran and passed. The private-names check is its own
# workflow (`private-names.yml`), because it needs a secret that a fork's pull request must never reach. Every
# action is pinned to a commit.
```

Then run criteria 1-3 locally, push, open the pull request as a draft, and watch CI.

## Boundaries

- No check is added for the 120-column limit here: the build rule keeps CI workflow edits and test edits in separate
  pull requests, and a length test can follow on its own if the owner wants one.
- `deploy.yml`, `private-names.yml` and every other workflow stay as they are.
