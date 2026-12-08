Task: implementation review of kit v18, Examples #66 (lane 3). Last commit: c293db8 judged. Next step: builder cherry-picks this file, reviewer rechecks the new head. Open decisions: none.

# Kit v18 implementation audit, round 1: Examples #66

Verdict: **c293db8 PASS**. Reviewer: fresh session, Fable 5.2, medium.
Examined: `REVIEW.md` from `main`, the pull request body (criteria, `## Edge cases`, `## Reaches`) and the diff
`origin/main...c293db8671aa8827abb9b72bc8607a93b192feb7`.
Source: `mcthaydt/claude-md-kit`, cloned here, tags `v15` and `v18` (558b682, the tip of its default branch).

Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to the spec
and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or incomplete
integrations. Do your best work.

## What was checked

- Kit carried faithfully: for each kit file, the added and removed lines of the kit's `git diff v15 v18 -- apps/<file>`
  were compared by program with those of this pull request's diff. `.claude/hooks/rules.mjs`, `.claude/hooks/rules.test.ts`,
  the `build` and `staged-path` skills and `REVIEW.md` are identical to the kit's change. `.claude/kit-version.json` is the
  kit's file at `v18` byte for byte (Base 18, Apps 12; it said 8 and 8 before). The `review` skill
  carries the kit's new "Edge cases and CI" line, plus this repo's own Looks apart line folded into the
  walk-file line (wording kept, one "and" dropped), the same edit as Framework; the `rules` job, which runs the
  rules-length test, is green.
- No kit file under `apps/` changed between v15 and v18 other than those; the rest of the kit's diff is `core/`, `games/`,
  `hooks/`, `paste/`, `README.md` and `versions.json`, none of which a repo carries.
- Sonnet: `git grep -il sonnet` at c293db8 finds only `owner-rules.md` lines 9, 36 and the new line 40, `history.md` line 40, the plan audit, and the fixture in
  `tests/scripts/check-commit-authors.test.ts` (a Sonnet co-author line must be refused).
  No role, Settings line, skill, hook or workflow default names Sonnet.
- No workflow, script or settings file here names a model default.
- Owner rule: `docs/superpowers/owner-rules.md` gains exactly one line, dated 2026-12-08 12:20 UTC, quoting "we don't use
  sonnet anymore, we use opus instead" and saying that where a model is needed and Settings names none it is Opus 5.5.
  Every existing line is unchanged. It agrees with Settings in `CLAUDE.md` ("a role not listed is Opus 5.5").
- `docs/superpowers/history.md` gains one Setup line for the update, naming tag `v18` and commit 558b682, which match the kit.
- Commits `origin/main..c293db8`: every one authored by McThayDT, each with a `Checked:` line, no co-author or session
  line (the `commit-authors` job is green).
- `## Reaches`: `rules.mjs` is named only by `.claude/settings.json`, `launch.mjs`, its own test, the `release` skill and
  CI; no product code imports it and no exported product symbol changes. The skills and `REVIEW.md` are read by
  sessions only. Agreed with the body.
- Standing rules in `REVIEW.md`: the diff touches no screen, journey, package or picture, so none of them is in play.
  No private game name is added.

## Edge cases

No product file changes (hooks, skills, rules text, docs), so each case is one line on why it cannot happen, as `build`
allows, with the CI job that ran the product unchanged.

- Leaving mid-request: PASS. No request, page or save is touched by this diff.
- Slow or failed network: PASS. No network call in the product is touched.
- The smallest phone: PASS. No screen or layout is touched.
- WebKit: PASS. No browser code is touched; no browser job is needed for this diff; `games`, `static` and `checks` are green.

## CI at c293db8

Every job had ended when read (runs 48059697484 and 48059697330):

- gate: success
- checks: success
- static: success
- games: success
- ruken: success
- rules: success
- commit-authors: success
- plan: success
- preview: success

## Findings

No Important finding.
