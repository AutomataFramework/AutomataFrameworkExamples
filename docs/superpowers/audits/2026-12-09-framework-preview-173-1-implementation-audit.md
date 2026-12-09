- Current task: the one review of Examples #78 (move to framework preview 173, the top bar fix), round 1.
- Last commit: f0532d5 (the head judged), 2026-12-09 14:53 UTC.
- Next step: the builder posts the verdict line and queues the merge; nothing is owed by this reviewer.
- Open decisions: none.

# Framework preview 173: implementation audit 1

**f0532d5 PASS**

Reviewer: Fable 5.2, medium. Pull request: AutomataFrameworkExamples #78, lane 2 (root `package.json`). Read from `main`
(b42122e): `REVIEW.md`, `docs/superpowers/features.md`. Everything below ran at f0532d5 in a cloud container (Node 22,
Chromium on SwiftShader).

## What was checked

- **Only the bump.** `git diff origin/main...f0532d5`: 2 files, `package.json` (4 lines each way) and `pnpm-lock.yaml`
  (24 each way). Every changed line swaps `0.0.1-preview.171.sha-df27703` for `0.0.1-preview.173.sha-8856a73` on
  `@automataframework/2d`, `core`, `shell` and `tools`. No other package, version or line moves. No `preview.171` is
  left in either file. The Ruken spike stays on preview 16. One commit on the branch, authored by McThayDT, with its
  `Checked:` line and no forbidden trailer.
- **The lockfile matches.** `pnpm install --frozen-lockfile` passes at f0532d5. The four `integrity` hashes in the
  lockfile equal `npm view <package>@0.0.1-preview.173.sha-8856a73 dist.integrity` from the registry, all four.
- **The version is the fix.** Framework 8856a73 is the merge commit of Framework #191 ("The top bar's name wraps at a
  space instead of cutting a word") and is Framework `main`'s head.
- **Reaches.** No exported symbol changes, so there are no callers to list. Graphify (index at b42122e) shows the four
  packages named only in root `package.json` and `knip.json`; the spike pins its own versions.
- **Feature map.** After `pnpm build:games` and `pnpm build:splat`, `node harness/run.ts` passes 83 of 83 cases (80 in
  the full run; the 3 splat cases failed there only because the spike was not built, and pass once it is). Every
  journey on the feature map still has its test and the test passes on preview 173.

## CI at f0532d5

All 9 jobs ended and are green (runs 48326933142 and 48326933091): `plan`, `commit-authors`, `rules`, `static`,
`checks`, `games`, `ruken`, `preview`, `gate`: success.

## Edge cases

- Leaving mid-request: no request code changes. The save and load journeys in the harness run above pass. PASS.
- Slow or failed network: `ruken/alone-then-try-again` passes in the harness run and in CI's `ruken` job. PASS.
- The smallest phone: the phone cases of every example pass in the harness run. PASS.
- WebKit: a cloud container has none, and this repo's CI plays Chromium only. Not run. The top bar change itself was
  not rechecked here. No Examples code changes, so this is noted, not a finding.

## Findings

### 1. The body says CI's browser journeys cover the examples; they do not

- UNIT: pull request body, `## Reaches`.
- TAG: Nit.
- REQUIREMENT: Report honestly (`CLAUDE.md`).
- REASON: CI plays only the Ruken piece in a browser; the `games` job runs `pnpm check:games` and `pnpm test`, no
  harness case of an example.
- EVIDENCE: `.github/workflows/ci.yml`, jobs `games` and `ruken`.
- EXPECTED: Reaches names what really played them: `node harness/run.ts`, run by hand (83 of 83 in this audit).
- FIX: one sentence in the body. No file changes.

### 2. No CI job plays the examples' harness cases

- TAG: Pre-existing (also finding 1 of the step 6 music-and-sounds audit). A version move can break a journey and CI
  stays green. Not caused by this change.

## Not judged here

The criterion "The preview shows the fixed top bar" is left to the step 6 Sound design round, as the body says.
