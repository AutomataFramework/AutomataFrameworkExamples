# Implementation audit 1: a stalled package install stops after 3 minutes (Examples #60)

- Current task: independent review of #60 at 3ebdd62 (lane 3, a CI workflow file).
- Last commit: 3ebdd62 (the commit examined). The branch head when this was committed was 5580fc4, which adds only the
  plan audit file to 3ebdd62; this file sits on top of that.
- Next step: the builder takes this file onto its branch; the same reviewer rechecks any fix.
- Open decisions: none.

**3ebdd62 PASS** (0 important, 3 nits, 1 pre-existing). Reviewer: Fable 5.2, medium. Written 2026-12-02T14:21:34Z.

Read from `main` (d7883eb): `REVIEW.md`, `build`, `.github/workflows/ci.yml`, `.github/workflows/preview.yml`,
`.claude/hooks/rules.json`. Read at 3ebdd62: the diff of 3 files (50 added, 4 removed), `ci.yml` whole, the flaky
record. Compared with Framework #98 (its diff and its audit). The feature map has no journey this change touches.

## What was checked

| Check | Result | Evidence |
| --- | --- | --- |
| Every `pnpm install` in `ci.yml` is named and limited | PASS | 4 install steps (`checks`, `static`, `games`, `ruken`), each `name: Install packages (a stalled download stops here after 3 minutes)` with `timeout-minutes: 3`. A text search finds no other install in `ci.yml`. |
| The new test fails on `main` and passes here | PASS | Own probe, the test's pattern and expectations run on both files: `main`'s `ci.yml` fails ("an install has no name"), the pull request's passes. `bun test tests/workflows/checks.test.ts tests/workflows/ruken.test.ts` at 3ebdd62: 4 pass, 0 fail. |
| The test catches a loosened limit | PASS | Probe on broken copies: limit removed from `ruken` fails; limit raised to 10 fails; name removed fails; the limit written above `run` fails (3 installs found, not 4). Three copies it does not catch are the nits below. |
| A stall fails at the limit, on a named step | PASS, not run | Not run here: making an install stall needs a workflow change of its own. Read from the workflow: a step's `timeout-minutes` ends that step as failed, so the job is `failure`, not `cancelled`, and `gate` exits 1 on anything but `success`. 3 minutes is under every job's own limit (10, 10, 15, 15). The run at 3ebdd62 shows GitHub accepted the key and prints the new name on all four steps. |
| Nothing is retried or loosened | PASS | No `continue-on-error`, no retry loop, no rerun, no cache added. Job limits, `gate`, `plan` and every other step are unchanged. No existing test is changed; one `describe` is added. |
| The limit leaves room for a good install | PASS | In run 46901167366 the four installs took 3, 4, 4 and 8 seconds (`static`, `games`, `checks`, `ruken`). The limit is 180 seconds. |
| CI is green at 3ebdd62 | PASS | Run 46901167366: `plan`, `rules`, `checks`, `static`, `games`, `ruken`, `commit-authors` and `gate` all `success`; `private-names`, `fork-guard` and `preview` too. The earlier run 46901159292 was replaced by the newer one (cancelled), not failed. |
| The flaky record is true | PASS | Read from GitHub: run 46896930763 at 43a7f1b, job `ruken` 143515867642, Azure westcentralus; install began 13:57:16, last line "downloaded 233, added 234" of 235 at 13:57:19, "The operation was canceled" at 14:11:42. Merge-queue run 46896603028 at the same commit: install 13:55:33 to 13:55:37, job `success`. Has a `Cause:` line, both results, the fix and the next step. Not recounted: the 76 install steps in 19 runs. |
| Reaches | PASS | Graphify (index c013779): `tests/workflows/checks.test.ts` has 0 neighbour files and exports nothing. A text search finds `ci.yml` read only by `checks.test.ts` and `ruken.test.ts`. No journey or screen. |
| A workflow change carries no product code | PASS | The diff is `ci.yml`, one added test of that workflow, and the record. No existing test changed. |
| Identity and body | PASS | One commit, authored McThayDT, with a `Checked:` line and no co-author. The body starts with the two attribution lines and ends "Requested by **McThayDT**". Draft. |
| It mirrors Framework #98 where sensible | PASS | Same shape: a limit well under the job's, a failure that names itself, a test that reads the limit from the workflow, a flaky record in the same form, and the same "next step is a cache". #98 also shortened npm's own download wait; that is not copied here, and need not be (see the second nit). |

## Findings

UNIT: `tests/workflows/checks.test.ts`, the install pattern. TAG: Nit. REQUIREMENT: criterion 2 (every install is
limited). REASON: the pattern counts only `run: pnpm install --frozen-lockfile` as a step's whole command, and each
match swallows the line break the next one needs. EVIDENCE: probe, three broken copies pass: a bare install placed
straight after a limited one; a fifth `run: pnpm install` with no `--frozen-lockfile`; `continue-on-error: true` on an
install. EXPECTED: today's file is right, and a new job with a bare install after `setup-node` is caught (5, not 4).
FIX: when next touched, count every `pnpm install` in the file and refuse `continue-on-error` on those steps. Files:
`tests/workflows/checks.test.ts`.

UNIT: `docs/superpowers/flaky/2026-12-02-ruken-install-stall.md` and the body's "Why". TAG: Nit. REQUIREMENT: report
honestly. REASON: the cause is written as a fact ("a network stall on one registry download"); the log shows only
silence after "downloaded 233, added 234" of 235. pnpm's own wait for a stalled download is 60 seconds by default, and
it did not end this one, so a download is likely but not proven. EVIDENCE: the job log, 13:57:19 to 14:11:42. EXPECTED:
"most likely, not proven", as #98's record says. FIX: when next touched, add those words. Files: the record.

UNIT: `docs/superpowers/flaky/2026-12-02-ruken-install-stall.md`, "First time seen". TAG: Nit. REASON: "the other 75
took 2 to 5 seconds", and the `ruken` install at 3ebdd62 took 8. EXPECTED: harmless against a 180 second limit. FIX:
none needed.

UNIT: `.github/workflows/preview.yml` line 54. TAG: Pre-existing. REASON: its `pnpm install --frozen-lockfile` has no
limit of its own, so a stall there waits out the job's 10 minutes. EVIDENCE: the file on `main`. EXPECTED: out of this
pull request's scope (it names `ci.yml`), and `preview` is not part of `gate`, so it never blocks a merge. FIX: for
the queue: the same name and limit on that step, and the test widened to read both files. Files: `preview.yml`,
`tests/workflows/checks.test.ts`.

## Verdict

3ebdd62 PASS. The limit is in place on all four installs, the test holds it there, nothing is retried or loosened,
and CI is green. What is not proven is the cause, and that a stall ends as a named failure was read from the workflow,
not watched happen.
