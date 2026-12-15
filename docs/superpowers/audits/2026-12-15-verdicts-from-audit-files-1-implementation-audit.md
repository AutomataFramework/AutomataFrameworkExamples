6ab97ab PASS

Task: review of Examples #83 (unit E, verdicts from audit files), done at 6ab97ab.
Last commit: 6ab97ab (the pull request's head; this file is the only thing added after it), 2026-12-15 20:17 UTC.
Next step: the builder cherry-picks this commit with the McThayDT committer, waits for the checks, marks ready and queues the merge.
Open decisions: none.

# Implementation audit 1: verdicts from audit files, Examples port (unit E)

Reviewer: Fable 5.2, medium, fresh session. Pull request: AutomataFrameworkExamples #83, branch
`claude/project-thread-3x6ww6`, judged at `6ab97ab` (base `a685a4a`, two commits: `534a751` the port, `6ab97ab` the
notes). Lane 3. Source: Framework #210, merge `5bdd393`, against Framework `c5a9657`. `REVIEW.md` and the `review`
skill were read from `main`.

Verdict: PASS, 0 Important, 2 Nits (both carried from the kit, neither new here).

## What was checked

### The port matches Framework's 5bdd393

Blob hashes read with `git rev-parse <commit>:<path>` in both repos.

| File | Examples a685a4a vs Framework c5a9657 | Examples 6ab97ab vs Framework 5bdd393 |
| --- | --- | --- |
| `.claude/hooks/rules.mjs` | same blob `2cdc094` | same blob `3a849eb` |
| `.claude/hooks/rules.test.ts` | same blob `dd934cb` | same blob `c69a59e` |
| `.claude/hooks/kit-match.mjs` | same blob `596b306` | same blob `aa489f4` |
| `.claude/hooks/kit-match.test.ts` | same blob `8ea78a4` | same blob `0053512` |
| `.claude/skills/review/SKILL.md` | same blob `ce792f7` | same blob `9bdb192` |
| `.claude/hooks/rules.json` | differs (Examples' own paths) | the same one hunk as Framework's (`verdictPaths`, 4 lines) |
| `.claude/skills/release/SKILL.md` | differs (Examples' own lines) | the same two lines changed, word for word |
| `.claude/skills/staged-path/SKILL.md` | differs (Examples' own lines) | the same one row changed, word for word |
| `.claude/kit/differences.json` | differs (Examples' own entries) | the two diffs compared with `diff`: equal but for hunk positions and context |

- Examples' own differences are kept: its diff of `rules.json`, `release` and `staged-path` from `a685a4a` holds
  Framework's hunks and nothing else.
- `differences.json`: the two P1 edits (the five old `newestVerdict` lines and the old FAIL line leave the
  `rules.mjs` entry; the `release` entry lists the hooks line as it now reads) and six new entries under the reason
  the brief gives, with `extraKeys: ["prFlow.verdictPaths"]`. The kit pin is untouched (P6).
- Framework #210's other files (its own audit, a flaky note, `history.md`, `queue.md`) are Framework's own and
  rightly not ported. Examples' `history.md` has no "Posting a reviewer's pass line" entry.

### Acceptance criteria

| Criterion | Evidence | Result |
| --- | --- | --- |
| 1 to 10, two I1 | `bun test ./.claude/hooks/` at `6ab97ab`: 131 pass, 0 fail, 747 expects, 4 files (my run) | PASS |
| 11 | `rules.test.ts` diff is 162 added lines, none removed or changed; the old tests pass | PASS |
| 12 | `grep -rniE "pass line\|verdict comment" .claude/skills` finds nothing; rules-length is in the 131 | PASS |
| 13 | Proven by this file's own trip through the gate; not yet at review time | open, by design |
| P7 | The P7 test is in the 131; red on `main`'s `kit-match.mjs` | PASS |
| Port | The table above | PASS |

### Red before, and each guard taken out

Run by hand in the checkout (the hooks refuse git in a scratch worktree), `rules.mjs` restored with `git checkout`
after each and the tree left clean.

- `main`'s `.claude/` under the new `rules.test.ts` and `kit-match.test.ts`: 122 pass, 9 fail. Red: 1, 2, 3, 4, 5,
  5 (P8), 10, P7 and `rules.test.ts matches the kit`. Green before: 6, 7, 8, 9 and both I1. The builder's count and set.
- Fork guard out (`p.isCrossRepository !== false`): test 7 red, 12 pass.
- Author guard out (name and email): test 8 red, 12 pass.
- Audit-only guard out (`changed.length > 0 && changed.every(...)`): both I1 tests red, 11 pass.
- `<main>..<head>` range out (plain `head`): test 6 red, 12 pass.

### Reaches (Graphify, Examples index at a685a4a)

- `gateChecks`: callers `bashChecks`, `apiChecks`, `mcpChecks`. All three are in the body.
- `readPr` (exported): callers `gateChecks`, `previewLinkEdit`. Both are in the body.
- `rulesProblems` (exported): callers `checkRepo`, `kit-match.test.ts`. Both are in the body.
- `fileVerdicts` is new and private, called by `newestVerdict` only. No caller is left out.
- Feature map: no journey, example or screen is touched; nothing for `verify` to drive.

### Standing rules

- Both commits: author and committer McThayDT, a `Checked:` line each, no Claude lines.
- The body has `## Lane` 3, `## Acceptance criteria`, `## Reaches`, the preview link line and the last line
  `Requested by **McThayDT**`. The preview link answers 200.
- No live-state file is on the branch. No picture, copy or screen changed. No private game name.
- `owner-rules.md`: the 11:28 and 11:46 UTC lines are added at the end, in time order.

## Edge cases

- Leaving mid-request: no audit file, or one deleted, gives no verdict and the gate refuses. Ran: test 9 (deleted
  file) and the old no-verdict tests in the 131. PASS.
- Slow or failed network: a pull request that cannot be read is refused ("Could not read the pull request", old
  test, in the 131); a missing head repository over REST reads no file (test 7). PASS.
- Smallest phone: no screen changed; CI `games` and `ruken` ran the unchanged examples green at `6ab97ab`. PASS.
- WebKit: no screen changed; the container has no WebKit, so CI job `ruken` (Playwright image) at `6ab97ab`, green. PASS.

## CI at 6ab97ab

Read from the check runs after every job ended (runs 49636323920 and 49636323647): `plan` success, `checks` success,
`static` success, `games` success, `ruken` success, `rules` success, `commit-authors` success, `gate` success,
`preview` success. None was red, so no log needed reading.

Local, at `6ab97ab`: `pnpm lint` clean; `bun check` no type errors in 97 files.

## Findings

UNIT: `.claude/hooks/rules.mjs`, `fileVerdicts`. TAG: Nit. REQUIREMENT: a check is a test that fails by itself.
REASON: the `verdictPaths` filter on the file list has no test of its own; taking it out turns nothing red because the
audit-only guard shadows it. EVIDENCE: the builder's note in the body, the same as Framework's review of #210.
EXPECTED: a test, or the filter gone. FIX: upstream in the kit (`mcthaydt/claude-md-kit`), not in this port, which is
kit code word for word.

UNIT: `.claude/skills/review/SKILL.md`. TAG: Nit. REQUIREMENT: the skill agrees with itself. REASON: the Files line
still says `<cycle>` counts rounds so two audits never share a name, while the recheck now rewrites line 1 of the same
file. EVIDENCE: the two bullets side by side. EXPECTED: one way to name a recheck. FIX: upstream in the kit; the file
here equals Framework's byte for byte and has no spare row.

No Important finding. No Pre-existing finding.
