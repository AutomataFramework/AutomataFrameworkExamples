Task: review Examples #70 (K-E of the kit v18 alignment) at 905515b.
Last commit: 905515b (the head judged); this file is the only thing this branch adds.
Next step: the builder cherry-picks this file; the reviewer then confirms the new head in words.
Open decisions: none.

# Kit v18 alignment, K-E: implementation audit, round 2 of the topic (round 1 of this pull request)

**905515b PASS** (0 important, 1 nit)

Reviewer: a fresh thread on Fable 5.2, medium, 2026-12-08 16:56 UTC (`date -u`). Pull request: Examples #70, head
905515b, base `main` e4acc98, lane 3. Brief: Framework
`docs/superpowers/specs/2026-12-08-kit-v18-alignment-design.md` (read from Framework `main`), sections "Acceptance
criteria", "K-E, K-D, K-S" (X1 to X5) and "Review focus". `REVIEW.md` and the `review` skill were read from Examples
`main`. Nothing was changed but this file.

Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to the
spec and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or
incomplete integrations. Do your best work.

## What was checked, and how

Each line was run in this session against a checkout of 905515b, Framework at 0022990 and a fresh clone of
`mcthaydt/claude-md-kit` at tag `v18` (`git rev-parse HEAD`: 558b6826e62b1893c9358493c04b3118226fa722).

| Check | How | Result |
| --- | --- | --- |
| Pinned kit equals the kit at v18 | `cmp` of each `.claude/kit/**/*.kit` with `apps/<path>` in the clone | 19 of 19 the same, 0 different; `source.json` names v18 and 558b682 |
| Pinned kit equals Framework 0022990 | `diff -r .claude/kit` between the two checkouts | only `differences.json` differs (expected, it is the repo's own list) |
| Hook files equal Framework 0022990 | `diff -r -q .claude/hooks` between the two checkouts | only `rules.json` differs; `rules.mjs`, `rules.test.ts`, `permissions.test.ts`, `kit-match.mjs`, `kit-match.test.ts`, `check.mjs`, `launch.mjs`, `rules-length.test.ts` are byte for byte the same |
| `rules.json` against Framework's | `diff` | `flakyCap.featurePaths` is this repo's (`examples/**`, `harness/**`, `src/**`), and no newline ends the file (Nit 1) |
| Every check on enforce | read `rules.json` at 905515b: 18 checks | all 18 `enforce`; `watching` in `differences.json` is `[]` |
| Hook tests | `bun test ./.claude/hooks/` at 905515b | 117 pass, 0 fail, 709 expects, 4 files |
| No blank left | `node .claude/hooks/rules.mjs --check` from the checkout | "No blank left." |
| `verify` has no blank | read the file; kit-match case "verify matches the kit" (it reports any `<...>` kit blank left) | no blank; the file is unchanged by this pull request and was already filled |
| The four D2 steps | the real `rules.mjs` at 905515b, fed PreToolUse input for this repo's own paths | below |
| The kit-match test goes red on drift | ten scratch copies of 905515b, one change each | below |
| Rows | `rules-length.test.ts` (part of the 117) | passes; the limits in the test are unchanged (160, 100, 40, 200, 80, 90, 80, 60, 60) |
| `owner-rules.md` (G14) | for each Framework line the spec names for Examples (31, 38, 40, 42 to 46, 55 to 57, 73, 79, 82, 85 to 88 at 45437ff), its date stamp searched in the pull request's file | 18 of 18 there; the 2026-12-08 15:15, 15:16, 15:17, 15:33 and 15:35 (D2) lines are there too |
| Files the unit must not touch | `git diff --stat origin/main...905515b` | no `.github/workflows/`, `this-repo` skill, `queue.md` or `progress.md`; `review` and `verify` untouched, as X1 and X3 say |
| Identity | `git log` of the 4 commits | each authored and committed by McThayDT, each with a `Checked:` line, no co-author or session trailer; body ends "Requested by **McThayDT**" |
| Live state | the last commit | the live-state file is gone at 905515b |

### The four D2 steps (the real hook, `bypassFlags` on enforce)

Let through (exit 0): `gh api -X POST repos/AutomataFramework/AutomataFrameworkExamples/pulls/70/ccr/convert_to_draft`;
`.../pulls/70/ccr/comments/123/resolve`; `.../pulls/70/requested_reviewers -f "reviewers[]=mcthaydt"` with `-X POST`
and with no `-X`; `.../pulls/70/comments/123/replies -f body=Fixed`.

Still refused (exit 2, naming `bypassFlags`): `-X DELETE .../requested_reviewers`; `-X PATCH .../pulls/70 -f
state=closed` ("Only the title and body..."); `-X POST .../pulls/70/reviews -f event=APPROVE`; `-X PUT
.../pulls/70/update-branch`; `-X POST .../git/refs`; `git commit --no-verify`.

### The kit-match test on drift (`bun test ./.claude/hooks/kit-match.test.ts` in a scratch copy)

| Change made to the copy | Result | What it named |
| --- | --- | --- |
| none (control) | 30 pass, 0 fail | |
| G1 sentence cut from `CLAUDE.md` | 1 fail | `CLAUDE.md:25:` and the line |
| "Never force-push." to "Rarely force-push." in `CLAUDE.md` | 1 fail | `CLAUDE.md:46:` and the line |
| "one pull request" to "two pull requests" in `staged-path` (G8) | 1 fail | `.claude/skills/staged-path/SKILL.md:29:` |
| one unlisted line added to `rules.mjs` | 1 fail | `.claude/hooks/rules.mjs:11: const drift = 1;` |
| `checked` set back to `observe` | 1 fail | "checked is on observe, not enforce" |
| an unlisted key added to `rules.json` | 1 fail | "sneaky is not in the kit and not listed" |
| an unlisted line added to `REVIEW.md` | 1 fail | `REVIEW.md:40:` |
| the first `verify` blank put back | 1 fail | "blank left: <the product in one line>" |
| a stale line added to `differences.json` | 1 fail | "CLAUDE.md adds: - A stale listed line." |
| `kit-version.json` base 18 to 17 | 2 fail | the file, and the version case |

So review focus 1 holds: a changed word is caught, not only a cut sentence.

## Criteria

1. Kit match test, run by the `rules` CI job (`ci.yml` 218 to 219), no network (it imports only `node:fs` and
   `node:path`), red by itself: met (tables above).
2. G1, G2, G3, G5, G6, G8, G9 closed with the kit's own sentences (read in the diff and held by the test); `--check`
   prints "No blank left.": met.
3. Every check `enforce`, `watching` empty, hook tests pass: met.
4. P1: `planAudit` (the two paths) and `previewLink` (marker `<!-- automata-preview-link -->`, the marker test reads
   `scripts/preview.ts`) with Framework's tests: met.
5. `owner-rules.md`: met.
6. Rules length: met, no limit raised.
7. The body lists each remaining difference with its reason and each gap closed; every `reason` in
   `differences.json` names an owner rule with its date or P1/P2 with its owner card (review focus 2): met.

`## Reaches`: Graphify (index at e4acc98) gives `rules.mjs` no caller in code (two weak name matches in
`spikes/splat`). Its readers by path, found with a search: four hook entries in `.claude/settings.json` (164 to 181)
and `ci.yml` 218 to 219. The body names them. No journey on the feature map is touched.

Review focus 4 (`rules.mjs` the same in every repo): byte for byte Framework's at 0022990. Review focus 3 (the
blocking hooks do not stop the builder's own finish) cannot be judged yet: the pull request is still a draft. It is
checked at the recheck of the final head: no check may be set back to `observe` on the way.

## Edge cases

- Leaving mid-request: PASS. The Stop hook lets go on `stop_hook_active`; `rules.test.ts` covers it and ran here
  (117 pass).
- Slow or failed network: PASS. The kit-match test reads only files in the repo; it ran here in scratch copies that
  are not git checkouts and have no remote. A hook that cannot read GitHub refuses in words (`previewLink` "Could not
  read the pull request"), covered by `rules.test.ts`, which ran.
- The smallest phone: PASS, not reached. No screen, example or harness file changes (`git diff --stat`); the CI jobs
  `games` and `ruken` at 905515b are green (their logs were not read: which cases a sized run chose is not claimed).
- WebKit: PASS, not reached, for the same reason; this container has no WebKit, and the CI jobs `games` and `ruken`
  at 905515b are the browser jobs, both green.

## CI at 905515b (every job ended before this verdict)

Run 48110983358: `gate` success, `checks` success, `ruken` success, `games` success, `static` success, `rules`
success, `plan` success, `commit-authors` success. Run 48110983404: `preview` success. None was not green, so no log
needed reading. The preview job's link line is atop the body.

## Findings

UNIT: `.claude/hooks/rules.json`. TAG: Nit. REQUIREMENT: X1's "byte for byte" spirit; Framework's file ends with a
newline. REASON: the last line has no newline. EVIDENCE: `git diff origin/main 905515b -- .claude/hooks/rules.json`
ends "\ No newline at end of file". EXPECTED: one newline at the end, as on `main` and in Framework. FIX: add the
newline when the file is next touched; only `.claude/hooks/rules.json`.

Not a finding, said once: the kit-match test compares the repo with the pinned copy, so it cannot see a pinned copy
that was itself changed. That is the spec's design (no network); a kit update must `cmp` the pin with the kit's tag,
as this review did.
