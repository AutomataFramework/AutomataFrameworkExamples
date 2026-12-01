# Implementation audit 1: lint and the typecheck in Examples CI

- Task: the one lane 3 review of pull request #35 against the spec merged in #34 (ce98603).
- Last commit: 9741a38 (the head reviewed; base ce98603). Written 2026-12-01 18:39 UTC.
- Next step: none for the reviewer. The builder commits this file; the pull request merges on its green CI.
- Open decisions: none.

Reviewer: Fable 5.2, medium. Read from `main`: `REVIEW.md`, `CLAUDE.md`, the `review` skill, the spec
(`docs/superpowers/specs/2026-12-01-examples-typecheck-ci-design.md`). Read at 9741a38: the diff (2 files, +68 -6),
the whole of `.github/workflows/ci.yml`, `tests/workflows/checks.test.ts`, `tests/workflows/ruken.test.ts`.

## Verdict

**9741a38 PASS.** 0 Important, 2 Nit, 1 Pre-existing.

## Acceptance criteria

| # | Criterion | Result | Evidence (all run by the reviewer at 9741a38, Bun 1.4.4) |
|---|---|---|---|
| 1 | The test fails on `main` and passes after | PASS | With `main`'s `ci.yml` under the new test: 0 pass, 2 fail. At the head: `bun test tests/workflows/` 4 pass, 0 fail. The test asserts the docs condition, `needs: plan`, the locked install before `pnpm lint` and `pnpm typecheck`, and `gate`'s needs, env, echo and docs rule. |
| 2 | Every `uses:` in `static` is pinned, same commits as `checks` | PASS | The four `uses:` lines in `static` are identical to those in `checks` (checkout 3d3c42e, pnpm ea17c68, setup-bun 0c5077e, setup-node 8207627). The test's `pinned()` is the same check as `ruken.test.ts`. |
| 3 | Each check fails by itself | PASS | Reproduced: a type error added to `harness/ready.ts` makes `pnpm typecheck` exit 1 (TS2322, line 87); an unused variable there makes `pnpm lint` exit 1 (`no-unused-vars`). Both exit 0 after the revert. Nothing pushed. |
| 4 | CI green, `static` ran both, `gate` prints it | PASS | Run 46716560925 on 9741a38: plan, rules, checks, static, games, ruken, commit-authors, gate all `success`; private-names and fork-guard `success`. `static` log: `oxlint --deny-warnings --ignore-pattern 'ruken/**'`, "Found 0 warnings and 0 errors."; `bun check`, "No type errors in 56 files". `gate` log: "checks: success, static: success". |
| 5 | Nothing else in `ci.yml` changes | PASS | The diff holds only the header comment (4 lines), the `static` job (20 lines), and `gate`'s needs, `STATIC` env, echo and docs rule. |

## Boundaries

- `static` needs only `plan`, so it runs beside `checks`, `games` and `ruken`; only `gate` collects them. Same pnpm, Bun 1.4.4 and
  Node 24.21.0 as `checks`, with its own install. PASS.
- `package.json` is untouched: lint keeps its rules and its `ruken/**` ignore. PASS.
- No change to what the typecheck covers. PASS.

## What the criteria missed (exploratory)

- The new test was broken six ways and caught each (1 pass, 1 fail every time): `pnpm lint` removed, `pnpm typecheck` removed,
  `static` dropped from `gate`'s needs, the `STATIC` gate rule removed, the docs condition removed from `static`, one action
  unpinned.
- The new test runs in CI: the `checks` job log lists `tests/workflows/checks.test.ts` (125 pass, 0 fail).
- `gate` logic: on a code run `STATIC` must be `success`; on a docs-only run it must be `skipped`; a failed, cancelled or
  timed-out `static` fails the gate. A merge-queue run and a push to `main` are never docs-only, so `static` always runs there.
- `static` gets no secret and no write right: the workflow's `contents: read`, and `persist-credentials: false`.
- Reaches: no exported symbol changes (the test file exports nothing; a workflow file is not indexed by Graphify), so there are
  no callers to list. `## Reaches` in the body names both files. No journey is touched.
- Identity: both commits are authored and committed by McThayDT with the noreply address, each has a `Checked:` line, no
  co-author or session trailer. The body ends "Requested by **McThayDT**". The live-state file is gone at the head.

## Findings

UNIT: `.github/workflows/ci.yml` header comment, line 2. TAG: Nit. REQUIREMENT: the body's criterion 5 wording ("rewrapped to
120 columns"). REASON: the comment was only partly rewrapped; line 2 is still 130 columns, as it is on `main`. EVIDENCE:
`awk 'length>120' .github/workflows/ci.yml` prints line 2 (130) at the head and on `main`. EXPECTED: the header comment within
120 columns, or the body not claiming it. FIX: rewrap line 2 when the file is next touched; `ci.yml` only.

UNIT: `.github/workflows/ci.yml` header comment. TAG: Nit. REQUIREMENT: the comment describes the workflow. REASON: it says a
docs-only pull request "skips `checks`"; it now skips `static` too, and already skipped `games` and `ruken`. EVIDENCE: lines
1 to 2 at the head against the `if:` of `static`. EXPECTED: the comment names what a docs-only run skips. FIX: one phrase in the
comment when the file is next touched; `ci.yml` only.

UNIT: `docs/superpowers/features.md`. TAG: Pre-existing. REQUIREMENT: the `review` skill names the feature map as the review
rubric, read from `main`. REASON: the file does not exist on `main`. EVIDENCE: `git show origin/main:docs/superpowers/features.md`
fails with "path does not exist". EXPECTED: the feature map exists, one line per journey with its test. FIX: queue it;
`docs/superpowers/features.md` only. It does not affect this pull request, which touches no journey.
