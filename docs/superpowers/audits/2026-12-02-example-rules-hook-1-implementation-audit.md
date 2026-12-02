# Implementation audit 1: hooks and a CI check for the example rules (Examples #61)

- Task: review #61 (lane 3, `.claude/`) at adc5c75.
- Last commit: adc5c75 (the head judged; the two audit files are the only change on top).
- Next step: the builder fixes findings 1 to 4; this reviewer rechecks only the fix diff.
- Open decisions: none for the owner.

**adc5c75 FAIL: 4 important**

Reviewed 2026-12-02 14:24 UTC by a fresh session (Fable 5.2, medium), in a cloud container (Node 22.23.5, Bun 1.4.4).
Read from `main`: `REVIEW.md`, `CLAUDE.md`, the `review` and `release` skills. Code is unchanged since 44d74f2; adc5c75
adds one row to `docs/superpowers/queue.md`.

## What ran, at adc5c75

- `pnpm install --frozen-lockfile`, then `node scripts/example-rules.ts`: "Every example keeps the example rules."
  No false positive on the three current examples.
- `bun test tests/scripts/example-rules.test.ts tests/hooks/example-rules.test.ts tests/examples/rules.test.ts
  tests/examples/layout.test.ts`: 33 pass. `bun test ./.claude/hooks/`: 78 pass.
- CI at adc5c75: all 11 check runs successful (gate, checks, ruken, static, games, plan, rules, commit-authors,
  preview, fork-guard, private-names).
- Not run again here: `pnpm lint`, `bun check`, the whole `pnpm test` (CI's `static` and `checks` ran them green).
- A probe script drove `.claude/hooks/example-rules.mjs` as Claude Code does, on throwaway repos and on this one. Its
  results are quoted in the findings.
- Speed, measured: a write to an example's `main.ts` 135 to 138 ms; a write outside `examples/` 65 ms; Stop over all
  three examples 155 to 163 ms. Fast enough, well under the 15 s and 30 s limits.
- Graphify (index c013779): `scripts/check-private-names.ts` is imported only by its own test, as `## Reaches` says.
  `tests/examples/layout.test.ts` is not indexed; a text search finds no other reader of the moved functions.

## What holds

- Criteria 5, 6, 7 and 8. Messages name the rule, the file and line, and the fix. Private names show only as a number.
- Identity: all four commits are authored and committed by McThayDT, each with a `Checked:` line; the body ends with
  "Requested by **McThayDT**"; the live-state file is gone.
- Files outside the repo, other tools, and files outside `examples/` are not judged (but for private names); a file
  that does not parse and unreadable input are refused in both modes; `stop_hook_active` lets a Stop go.
- The observe note is in the form `rules.mjs` reads back at PostToolUse (`rules.mjs:700`).

## Findings

### 1. The hook never runs in this project's cloud threads

- UNIT: `.claude/settings.json`, `.claude/hooks/example-rules.mjs`. TAG: Important.
- REQUIREMENT: acceptance criteria 1 and 3; `release`, Setup check (sessions that start one folder above the repo).
- REASON: builder threads start in `/home/user`, above the repos. Their hooks come from `~/.claude/settings.json`,
  which runs only the launcher, and the launcher runs only each repo's `rules.mjs` (`launch.mjs:66`). The repo's own
  `settings.json` entry for `example-rules.mjs` is not read there. Run directly from above, the hook also judges
  nothing: its root is the git top folder of `CLAUDE_PROJECT_DIR`, which is not a repo.
- EVIDENCE: probe A, enforce mode, `CLAUDE_PROJECT_DIR` and `cwd` set to the folder above the repo, a Write to
  `examples/core/sample/main.ts` with `let i = 0` (two broken rules): `status 0`, nothing on stderr, no observe note.
  This container's `~/.claude/settings.json` lists only `kit-rules-launch.mjs` for PreToolUse and Stop.
- EXPECTED: the same write is refused in enforce (noted in observe) from a session started above the repo.
- FIX: have the launcher's path reach it, for example `rules.mjs` runs the repo's extra hooks named in `rules.json`
  on the same input, or the launcher does; and find the repo from `tool_input.file_path` when there is one. A test
  drives it with `CLAUDE_PROJECT_DIR` set to the parent folder. Files: `.claude/hooks/` (rules.mjs or launch.mjs,
  example-rules.mjs, rules.json), `tests/hooks/example-rules.test.ts`. `launch.mjs` and `rules.mjs` are kit files, so
  the generic part also goes on the upstream list.

### 2. In enforce, a new example made of two files cannot be written at all

- UNIT: `scripts/example-rules.ts` (`fileProblems`, lines 470 to 475). TAG: Important.
- REQUIREMENT: acceptance criterion 2 ("A good write goes through"); the brief ("nothing that blocks good work").
- REASON: each write of a code file also runs the whole-example checks (`stackExampleProblems`) against the files on
  disk. For a new example whose `main.ts` imports a second file, neither file can be written first.
- EVIDENCE: probe C, enforce, a good two-file example. `things.ts` first: `status 2`, "it never calls startGame".
  `main.ts` first: `status 2`, "its things are not entities". With `things.ts` already on disk, `main.ts`: `status 0`.
- EXPECTED: each good file goes through; the example as a whole is judged when it is whole (Stop and CI).
- FIX: `fileProblems` leaves `stackExampleProblems` out for a write, or runs it only when the example already kept
  it before this write (so a write can still not take `startGame` away). Stop's `sweep` and CI keep the whole-example
  check. Add the two-file case to `tests/hooks/example-rules.test.ts`. Files: `scripts/example-rules.ts`, that test.

### 3. A missing framework is not refused in observe, against criterion 4

- UNIT: `scripts/example-rules.ts` (`fileProblems` line 468, `sweep` line 508). TAG: Important.
- REQUIREMENT: acceptance criterion 4 ("a missing framework is refused in every mode"); the body ("A hook that cannot
  judge ... no framework installed ... refuses in every mode").
- REASON: a missing framework comes back as an ordinary problem of the `stack` rule, so observe lets it through.
- EVIDENCE: probe B, observe, no `node_modules`: a Write to `examples/core/sample/main.ts` gives `status 0` and an
  observe note; Stop gives `status 0` and a "would have refused" message. In enforce both give `status 2`. No test
  covers a missing framework (`tests/hooks/example-rules.test.ts` tests bad input and a file that does not parse).
- EXPECTED: `status 2` in both modes, with the "run pnpm install --frozen-lockfile" fix, for a write under
  `examples/` and for Stop; a write outside `examples/` still goes through (it does today).
- FIX: throw from `fileProblems` and `sweep` when `frameworkAt` gives null, so the hook's catch refuses it, and keep
  CI's sweep failing on it; add the case in both modes to the hook test. Files: `scripts/example-rules.ts`,
  `.claude/hooks/example-rules.mjs` if the message moves, `tests/hooks/example-rules.test.ts`.

### 4. The names rules refuse ordinary local names, and tell the writer to do the wrong thing

- UNIT: `scripts/example-rules.ts` (`codeProblems`, `dimensionProblem`, `fullWordProblem`). TAG: Important.
- REQUIREMENT: acceptance criterion 2; the owner's rule (13:06 UTC: a thing that exists in 2D and in 3D says which).
  CI blocks on this from the merge, so a wrong refusal stops a person's pull request today.
- REASON: rule 2 is applied to every name in a file: parameters, loop variables and locals. A string, the page's
  body or a line of words is not a thing with a 2D and a 3D form. The Framework's own test
  (`tests/dimension-names.test.ts`) holds only the names a package exports. Rule 3 calls `_` a single letter.
- EVIDENCE: probe D, each added to a good example, all `status 2`:
  `(text: string) => text.trim()` gives "a text can be 2D or 3D ... (text2D)";
  `const body = document.body` gives "(body2D)"; `const label = "Play"` gives "(label2D)";
  `for (const line of lines)` gives "(line2D)"; `const LINE_WIDTH = 2` gives "(LINE_WIDTH2D)";
  `[1, 2].map((_, index) => ...)` gives `"_" is a single letter`.
  `shapeCount` is told to become `shapeCount2D`, while `shape2DCount` passes.
- EXPECTED: rule 2 holds the names an example gives its things: trait names and its top-level declarations
  (functions, constants, types), not parameters and locals; `_` passes rule 3; the fix line does not print a name
  like `LINE_WIDTH2D`.
- FIX: record in `factsOf` whether a name is top level or a trait name and apply `dimensionProblem` only to those;
  let `_` through `fullWordProblem`; word the fix as "say 2D or 3D in the name" when the word is not last. Add these
  cases to `tests/scripts/example-rules.test.ts`. Files: `scripts/example-rules.ts`, that test.

## Nits

- Private names: with no `PRIVATE_NAMES` and no `private-names` file the hook checks nothing and says nothing
  (probe E: `status 0`, silent). CI's `private-names` job is the real gate; the hook could say once that it has no list.
  In a worktree the hook looks for `private-names` in the worktree's own git folder, not the shared one.
- A JSON file under `public/` that does not parse is let through unjudged (probe G), while a TypeScript file that
  does not parse is refused.
- `.tsx` files are parsed as plain TypeScript, so one with JSX would be refused as "does not parse". None exist.
- A test file inside an example would be held to the stack rule (top-level `let`). None exist; tests live in `tests/`.
- Rule 2 for imports switches on from `core` alone but then applies to every `@automataframework/` package.
- `docs/superpowers/queue.md` was written by the builder, and the commit does not say it wrote it for the coordinator.
- The `this-repo` skill does not yet name `example-rules.mjs` or `scripts/example-rules.ts`.

## For the recheck

Send the fix commit. I read only the fix diff, rerun the probe cases A to D and post a new verdict line.
