# Implementation audit 2: recheck of the fixes on Examples #60

- Current task: recheck of #60 at 55f1368, the fix diff only (ff28743 and 55f1368), by the reviewer of audit 1.
- Last commit: 55f1368 (the commit examined; this file is the only thing added on top).
- Next step: the builder takes this file onto its branch and merges on green.
- Open decisions: none.

**55f1368 PASS** (0 important, 1 nit). Reviewer: Fable 5.2, medium. Written 2026-12-02T14:24:48Z.

Read: the diff from 3ebdd62 to 55f1368 without the audit files (3 files: `.github/workflows/preview.yml`,
`tests/workflows/checks.test.ts`, the flaky record). The two other commits in between, 5580fc4 and 545c149, add one
audit file each, and 49ea1c3 is the merge that brought 545c149 in. `ci.yml` is unchanged since 3ebdd62.

## What was checked

| Check | Result | Evidence |
| --- | --- | --- |
| `preview.yml`'s install has the name and the limit (audit 1's pre-existing item) | PASS | One step changed: `name: Install packages (a stalled download stops here after 3 minutes)`, `timeout-minutes: 3`, under the job's 10. Nothing else in the file moved. In preview run 46902104748 at 55f1368 the step ran under its new name in 2 seconds. |
| The test holds `preview.yml` too, and fails on `main`'s | PASS | Own probe with the test's pattern and expectations at 55f1368: `preview.yml` with `main`'s bare install fails ("an install has no name"); with the limit removed it fails. |
| Nit 1 of audit 1 is closed (installs the pattern missed) | PASS | Probe: a bare install straight after a limited one, an install without `--frozen-lockfile`, and one inside a multi-line `run` each fail (5 "pnpm install", not 4); `continue-on-error` on an install fails. |
| Each step limit sits inside its job's limit (plan audit nit) | PASS | Probe: the `preview` job's limit lowered to 3 fails; the `checks` job's lowered to 2 fails. |
| The earlier catches still hold | PASS | Probe: a limit removed, or raised to 10, in `ci.yml` still fails. `bun test tests/workflows/` at 55f1368: 6 pass, 0 fail. |
| Nits 2 and 3 of audit 1 are closed (the record) | PASS | The record now says "a network dependency, most likely, not proven", says pnpm's own 60-second limit did not end the stall, and notes the 8-second install on #60. The body's "Why" says the same. |
| Nothing is retried or loosened | PASS | No retry, no rerun, no cache change, no job limit changed. The test only got stricter; no existing expectation was removed. |
| Identity and body | PASS | ff28743 and 55f1368 are authored McThayDT, each with a `Checked:` line. The body names the preview change, lists both audits, and ends "Requested by **McThayDT**". Still a draft. |
| CI at 55f1368 | see the verdict comment | Read when the verdict was posted, not when this file was written. |

## Findings

UNIT: the pull request body, "Reaches" and "Acceptance criteria". TAG: Nit. REASON: they still name only `ci.yml`;
`preview.yml` is now changed and read by `tests/workflows/checks.test.ts`. EVIDENCE: the body at 55f1368. EXPECTED:
"What changes" does name it, so nothing is hidden. FIX: add `preview.yml` to both when the body is next edited.

## Verdict

55f1368 PASS. Every item audit 1 raised is closed, and the test now refuses each broken copy it let through before.
As before, a real stall ending at 3 minutes was read from the workflow, not watched happen.
