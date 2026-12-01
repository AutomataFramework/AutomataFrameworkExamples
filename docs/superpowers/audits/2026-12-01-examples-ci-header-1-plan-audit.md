c328c5a PASS

- Task: plan audit of `docs/superpowers/specs/2026-12-01-examples-ci-header-design.md` (PR #41, head c328c5a).
- Last commit: this audit file, on `claude/project-thread-zrm6cn` (off `main` 5f7b485).
- Next step: none; the builder writes the `ci.yml` edit in its own pull request.
- Open decisions: none.

# Plan audit: the `ci.yml` header comment (cycle 1)

Audited 2026-12-01 21:22 UTC. Spec and plan at c328c5a; `ci.yml`, `REVIEW.md`, `owner-rules.md` and `build` read
at `main` 5f7b485 (c328c5a does not touch them). Reviewer: plan audit, lane 3.

Prompt: Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to
the spec and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or
incomplete integrations. Do your best work.

## What I ran

- Took the plan's 7-line YAML block out of the spec, put it in place of lines 1-6 of `main`'s `ci.yml` in a scratch
  copy, and measured it.
  - Line lengths of the new header: 110, 110, 109, 113, 112, 110, 31. All at or under 120.
  - Criterion 1 (`sed -n 1,7p | awk 'length > 120'`) on the scratch copy: prints nothing. Line 8 is `name: ci`, so the
    1-7 range covers exactly the new header.
  - Criterion 3: every added or removed line in `diff main-ci.yml scratch-ci.yml` starts with `#`.
  - `yaml.safe_load` of `main`'s `ci.yml` and of the scratch copy: equal (`True`). The workflow does not change.
- Criterion 2 against the jobs: `checks` and `static` have `if: needs.plan.outputs.docs != 'true'`; `games` and
  `ruken` have `needs.plan.outputs.docs != 'true' && ...`. Those are the four jobs the new header names. `rules`,
  `commit-authors`, `plan` and `gate` have no docs condition, and the header does not claim they skip. Accurate.
- The "since #35" claim: `static` and its gate line came in with 10b3735, which is not an ancestor of `8958c0b^1` and
  is reached first by the #35 merge (8958c0b). Correct.
- Tests that read `ci.yml` (`tests/workflows/checks.test.ts`, `tests/workflows/ruken.test.ts`) cut jobs out by
  `\n  <name>:\n`. A `#` comment at column 0 cannot match that, so the header change cannot move them. Both are named
  in criterion 3.
- Graphify (Examples, index ce98603): `.github/workflows/ci.yml` has no neighbor files; its symbols are the jobs. The
  index predates `static`, so the two test files above were found by text search instead. Nothing imports a comment.
- `build` line 48: a CI workflow edit lands in a pull request with no product code and no tests. The spec puts the
  edit in its own pull request (criterion 5, Boundaries) and PR #41 carries only the spec. Consistent.
- Lane and merge: lane 3 (CI workflow file). Merge under the 2026-11-27 04:32 and 2026-12-01 17:21 UTC owner lines
  (merge once reviews pass and CI is green). The spec still needs its one review and green CI on the edit PR; it says
  so.
- A ci.yml-only pull request is not docs-only (`ci.yml` fails `^(CLAUDE\.md|docs/.+\.md)$`), so criterion 4 runs the
  full CI, which is what a workflow change should get.

## Findings

No Important findings.

1. UNIT: plan header text. TAG: Nit. REQUIREMENT: the Outcome (a reader is told what the workflow does).
   REASON: the header lists `checks`, `static`, `commit-authors` and `gate` but not `rules`, which `gate` needs and
   which runs on every run, docs-only ones too. EVIDENCE: `gate: needs: [rules, plan, checks, ...]`; the `rules` job
   has its own comment above it, and `main`'s header leaves it out too (pre-existing gap, not made worse).
   EXPECTED: optional. FIX: if a line is free, add "`rules` checks the kit's hooks and rules files on every run" to the
   header, kept under 120 columns; `ci.yml` header only.
2. UNIT: criterion 3 wording. TAG: Nit. REQUIREMENT: a check a program can judge. REASON: `git diff` output lines start
   with `+#`/`-#` and hunk headers start with `@@`, so "shows only lines that start with `#`" is loose as written.
   EXPECTED: "every added or removed line in the diff is a comment". FIX: none needed to build; read it that way.

## Verdict

c328c5a PASS. The plan meets all five criteria as written, keeps the workflow identical when parsed, and stays inside
its boundaries. The builder may write the edit.
