# The ruken job's `pnpm install` stalls on a download until the job's 15 minutes cancel it

Cause: a network dependency, most likely, not proven. `pnpm install --frozen-lockfile` reached 233 of 235 packages
downloaded within 3 seconds, then printed nothing for 14 minutes until the job limit (`timeout-minutes: 15`)
cancelled it. The lockfile resolves every package from the npm registry, and the same commit installed in 4 seconds
in its merge-queue run, which points away from our code. Which package stalled, and where inside pnpm, is not known:
pnpm prints no name for a download in flight, and its own 60-second request limit did not end the stall.

- Seen: `main` push run 46896930763 at 43a7f1b (#57's merge), job `ruken` (143515867642), on an Azure runner
  (westcentralus) in the pinned Playwright container. Install started 13:57:16 UTC, last progress line 13:57:19,
  cancelled 14:11:42. `gate` then failed on `ruken: cancelled`.
- Green: the same commit 43a7f1b in merge-queue run 46896603028: the ruken install took 4 s and the job passed.
  Never rerun to green.
- First time seen: the 19 most recent `ci` runs that installed hold 76 install steps (`checks`, `static`, `games`,
  `ruken`); the other 75 took 2 to 5 seconds (one later ruken install, on #60, took 8). The cancelled runs of PR #58 (46897826694, 46899154674) are not this: a newer
  push replaced them (`cancel-in-progress` on pull requests), and their ruken jobs never started an install.
- Fix: every `pnpm install` step in `ci.yml` is named "Install packages (a stalled download stops here after 3
  minutes)" and carries `timeout-minutes: 3`, so a stall fails in 3 minutes on a step that says what it is, not at
  the job's limit with a bare "cancelled". `tests/workflows/checks.test.ts` checks all four. A stall still turns the
  run red: that is the honest result, and it is not rerun.
- The preview workflow's install (`preview.yml`) gets the same name and limit, so the preview link cannot stall
  either; the test checks it too, and that every step limit sits inside its job's limit.
- pnpm's own fetch limits stay as they are. They are unset here (`pnpm config get fetch-timeout` and `fetch-retries`
  print `undefined`), so pnpm's defaults apply: 60 s per request and 2 retries, 3 minutes at most. The stall lasted 14
  minutes, so those limits never fired on it: the stall was where pnpm's request limit does not reach. Lowering them
  (as Framework #98 did for npm) would not have ended this stall; the step limit does.
- If it stalls again, the next step is to stop the install reaching the registry on every run (a pnpm store cache
  in CI), a CI workflow change of its own.

Recorded: 2026-12-02T14:17:54Z.
