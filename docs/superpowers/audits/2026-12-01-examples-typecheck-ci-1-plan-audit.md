Current task: plan audit of the Examples CI lint and typecheck spec (PR #34), round 1, recheck done.
Last commit examined: 9159bcb (fix), after bdeb4e0 (spec), against main 49f6e22.
Next step: none; the plan audit passes and the build may start once the spec merges.
Open decisions: none.

# Plan audit 1: lint and the typecheck in Examples CI

**bdeb4e0 FAIL: 1 important**

Audited: `docs/superpowers/specs/2026-12-01-examples-typecheck-ci-design.md` at bdeb4e0 (PR #34, branch
`claude/project-thread-fwktwc`), against `main` at 49f6e22: `.github/workflows/ci.yml`, `package.json`,
`tsconfig.json`, `tests/workflows/ruken.test.ts`, `REVIEW.md`, the `release`, `review` and `this-repo` skills,
`docs/superpowers/history.md` and `docs/superpowers/owner-rules.md`. Reviewer: Opus 5.5 (the coordinator's pick for
this audit; Settings names Opus 5.5, medium, for plan audits).

Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to the
spec and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or
incomplete integrations. Do your best work.

## What was checked, and how

| Check | Result | Evidence |
|---|---|---|
| `pnpm lint` passes on main | PASS | 49f6e22, local: exit 0, oxlint JSON: 0 diagnostics, 60 files, 96 rules |
| `pnpm typecheck` passes on main | PASS | 49f6e22, local Bun 1.4.4: exit 0, "No type errors in 55 files" |
| Criterion 3 is achievable (each check fails by itself) | PASS | an unused `const` and `const x: number = "x"` appended to `harness/cases.ts`: lint exit 1, typecheck exit 1; file restored, `git status` clean |
| `checks` job has what the steps need | PASS | ci.yml `checks`: pnpm setup, Bun 1.4.4, Node 24.21.0, `pnpm install --frozen-lockfile`, then `pnpm test`; oxlint and `bun check` both come from that install |
| `gate` needs no change for steps in `checks` | PASS | `gate` already needs `checks` and fails unless it is `success` (or `skipped` on docs-only) |
| Docs-only runs skip both | PASS, as intended | `plan` sets `docs=true` only when every file is `CLAUDE.md` or `docs/*.md`; `checks` is then skipped |
| `.claude/hooks/` stays out of the typecheck | PASS | `tsconfig.json` `include` has no `.claude`; the `rules` job tests the hooks |
| Lint keeps its rules and `ruken/**` ignore | PASS | the plan changes no lint config; `package.json` `lint` script unchanged |
| Pin check matches the existing one | PASS | `tests/workflows/ruken.test.ts` `pinned()` rejects any `uses:` not ending in a 40-hex SHA; the plan reuses the same check |
| Merge permission for a lane 3 CI file | PASS | `history.md` Standing permissions: merging, lane 3 included, once required reviews pass and CI is green; `owner-rules.md` 2026-12-01 17:21 UTC line |
| Steps against the kit's CI rule | **FAIL** | finding 1 |
| Graphify reach | Noted | Examples is indexed (index commit 5e88b61, a branch commit, not 49f6e22). `ci.yml` is not code Graphify indexes, and `graphify_tests_for tests/workflows/ruken.test.ts` returns no links, so reach was read by hand: the `checks` job, `gate` through it, `tests/workflows/`. The plan's `## Reaches` row names the same three. |

## Findings

### 1. Important: lint and the typecheck run in series inside `checks`, against the `release` rule

- UNIT: the spec's Boundaries (first bullet), Plan row 2, criterion 1 and criterion 5.
- TAG: Important.
- REQUIREMENT: `release` skill, "Making CI fast": "Lint, typecheck, build and tests run in parallel; only the final
  gate job waits, to collect them." CLAUDE.md: where a repo's habits and the rules differ, the rules win; a rules
  change needs the owner's yes.
- REASON: the plan knowingly sets this rule aside ("The kit's 'parallel jobs' form is not worth a second install"),
  which a session cannot waive.
- EVIDENCE: spec at bdeb4e0, Boundaries bullet 1 and Plan row 2 put `- run: pnpm lint` and `- run: pnpm typecheck`
  as steps after the install in the `checks` job, in series with `pnpm test` and the content-licence check.
- EXPECTED: lint and the typecheck run in their own job, in parallel with `checks`, and `gate` collects it.
- FIX (choose one; only the spec file changes in this round):
  - A (recommended): one new `static` job (or a `lint` and a `typecheck` job) beside `checks`: `needs: plan`, the
    same `if: needs.plan.outputs.docs != 'true'`, the same pinned checkout/pnpm/Bun 1.4.4/Node 24.21.0 setup and
    `pnpm install --frozen-lockfile`, then `pnpm lint` and `pnpm typecheck`. `gate` adds it to `needs`, to its `env`
    and echo line, and to the same docs rule as `checks` (`skipped` on docs-only, else `success`). Rewrite criterion 1
    (the test finds that job, both commands after the install, and the job in `gate`'s `needs` and in its script),
    criterion 5 (the diff shows the new job, the `gate` lines and the header comment), the Boundaries bullet and
    Plan rows 1, 2 and 4 (`## Reaches`: the new job and `gate`). Both commands took under 1 s locally, so the job's
    time is its setup; it runs beside `checks`, so it does not lengthen the run.
  - B: keep the steps in `checks` and put the exception to the owner as one decision card first. Not recommended:
    it asks the owner about a step, and A meets the rule at no cost to the run's length.

### 2. Nit: criterion 5 says "the comment line at the top"

The header comment that says what `checks` runs spans lines 3 to 4 of `ci.yml`, and under fix A the header also
names the new job and `gate`'s list. Say "the header comment" so the diff check is not read as one line.

## Recheck

The builder sends the fix commit to this thread. This auditor reads only the spec diff from bdeb4e0 and posts a new
verdict line on #34.

## Recheck at 9159bcb

**9159bcb PASS**

Read only the spec diff `bdeb4e0..9159bcb`. Finding 1 is fixed: the spec now plans a `static` job beside `checks`
with the same docs condition, the same pinned setup and its own install, then `pnpm lint` and `pnpm typecheck`, and
`gate` gets `static` in its needs, env, echo and docs rule. Criteria 1, 2, 4 and 5, the Boundaries bullet and plan
rows 1, 2 and 4 all match it, and nothing in them still names steps in `checks`. Finding 2 is fixed: criterion 5 says
"the header comment". New Nit, not blocking: line 11 of the spec now runs to 129 columns where the rest wraps at 120.
