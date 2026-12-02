- Current task: plan audit, round 1, of Examples #60 (a stalled `pnpm install` stops after 3 minutes), lane 3.
- Last commit examined: 3ebdd62 (PR head); rules read from `main` at d7883eb.
- Next step: the builder takes the Nits when the files are next touched; no recheck needed (no Important).
- Open decisions: none.

# Plan audit: CI install-stall fix (Examples #60), round 1

**3ebdd62 PASS** (0 Important, 2 Nits, 1 Pre-existing)

Audited 2026-12-02T14:21:20Z by a fresh session (Opus 5.5, medium), from `REVIEW.md` and the `review` skill on
`main` d7883eb, the plan in the PR body, and the diff `main...3ebdd62`.

Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to the
spec and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or
incomplete integrations. Do your best work.

## What was checked

| Check | Result | Evidence |
| --- | --- | --- |
| Every `pnpm install` in `ci.yml` is named and limited | PASS | `git grep "pnpm install"` at 3ebdd62: 4 hits in `ci.yml` (lines 104, 127, 146, 174), each with the name "Install packages (a stalled download stops here after 3 minutes)" and `timeout-minutes: 3`. |
| Limits fit the job limits | PASS | Job limits: `checks` 10, `static` 10, `games` 15, `ruken` 15 minutes. 3 minutes leaves at least 7 minutes for the rest of each job; the green `ruken` job (143531074050) took 62 s in all, its install 8 s (14:20:02 to 14:20:10). |
| A stall fails loudly and clearly | PASS | A step-level `timeout-minutes` ends that step as a failure, so the job reads "failure" on a step whose name says a download stalled, and `gate` prints `ruken: failure` instead of `ruken: cancelled` after 15 minutes. |
| Nothing retried or loosened | PASS | No `continue-on-error`, no retry loop, no rerun; `--frozen-lockfile` kept; no job limit raised. The flaky record says "Never rerun to green". |
| The new test fails by itself | PASS (by reading, not run) | Against `main`'s `ci.yml` the regex still finds 4 installs (the `name:` group is optional), and each `- run: pnpm install` step lacks `name: Install packages`, so the first `expect` fails. The run against `main`'s file was refused by the rule hooks (see below), so this rests on reading the regex. |
| The new test passes at the head | PASS | `bun test tests/workflows/checks.test.ts` at 3ebdd62: 3 pass, 0 fail. |
| Test is hard to fool | PASS | The count is pinned to 4, so a new unnamed install, or one with `timeout-minutes` placed before `run:`, changes the match count and fails the test. |
| Flaky record | PASS | `docs/superpowers/flaky/2026-12-02-ruken-install-stall.md` names run 46896930763, commit 43a7f1b, both results (stall; 4 s green in 46896603028) and a `Cause:` line. Open flakes on `main`: 0, so 1 after merge, under the cap of 5. |
| `## Reaches` | PASS | `ci.yml` is read only by `tests/workflows/checks.test.ts` and `tests/workflows/ruken.test.ts`; no exported symbol changes. No journey or screen is reached. |
| Lane and permission | PASS | Lane 3 (a CI workflow file). Merge falls under the standing merging permission in `docs/superpowers/history.md` (lane 3 included, once required reviews pass and CI is green). One review still owed. |
| CI | PASS | At 3ebdd62 the latest `ci` run (46901167366) is green: `gate`, `checks`, `static`, `games`, `ruken`, `rules`, `commit-authors`, `plan`. The other set of cancelled runs at the same commit is an earlier run replaced by a newer one. |

## Matches the Framework fix (#98)?

The same class of stall (a registry download that hangs silently until the job limit) gets the same shape of fix:
a limit well inside the job, a failure that names what stalled, no rerun. Two differences, both fine for this plan:

- Framework bounds each command at 90 s; here the whole install step is bounded at 3 minutes. An install takes 2 to
  8 s, so 3 minutes is over 20 times the slowest seen and still fails 12 minutes sooner than before.
- Framework lowered npm's `fetch-timeout` from 300 s to 30 s. pnpm already defaults to a 60 s `fetch-timeout` with 2
  fetch retries, and the stall outlasted both by 13 minutes, so lowering it here is not shown to help. That reason
  is not written down (Nit 1).

## Findings

1. UNIT: PR body / flaky record. TAG: Nit. REQUIREMENT: consistency with Framework #98, which the coordinator named.
   REASON: neither says why pnpm's own fetch timeout is left as it is when Framework lowered npm's. EVIDENCE: no
   `fetch-timeout` in `.npmrc`, `package.json` or `ci.yml`; the record's "Fix:" line names only the step limit.
   EXPECTED: one line saying pnpm's default 60 s fetch timeout with 2 retries already applied and did not end this
   stall. FIX: one line in `docs/superpowers/flaky/2026-12-02-ruken-install-stall.md`, next time it is touched.
2. UNIT: `tests/workflows/checks.test.ts`. TAG: Nit. REQUIREMENT: Framework #98's criterion 4 checked its limit
   against the job limit read from `ci.yml`. REASON: the new test checks "at most 3 minutes" but not that it is below
   its own job's limit, so a job cut to 3 minutes would pass. EVIDENCE: the test reads only the step's
   `timeout-minutes`. EXPECTED: each install's limit is less than its job's `timeout-minutes`. FIX: use the file's
   `job()` helper per job in the same test, when the file is next touched.
3. UNIT: `.github/workflows/preview.yml` line 54. TAG: Pre-existing. REQUIREMENT: the playable preview link on every
   PR (owner rule). REASON: the preview job's `pnpm install --frozen-lockfile` has no step limit, so the same stall
   would hold the preview link for its job's 10 minutes and end "cancelled". It is outside this plan's brief (the
   `ci.yml` installs) and not part of `gate`. EXPECTED: the same named, 3-minute install step. FIX: a separate lane 3
   change to `preview.yml` only; queued, not added to this PR.

## Not run, and why

- The new test against `main`'s `ci.yml` was not run: putting `main`'s file into a scratch worktree outside the repo
  was refused by the rule hooks ("The rule hooks of <scratch worktree> were not run for this call"). It was not worked
  around; the result above rests on reading the regex against `main`'s file. The builder's PR body says it ran and
  failed there.
