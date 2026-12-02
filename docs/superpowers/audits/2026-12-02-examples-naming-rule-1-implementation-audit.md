# Audit 1 of #59 (build skill: names are full words, and say 2D or 3D): 73f8ef2 PASS

- Current task: review of pull request #59 at 73f8ef2, lane 3. Reviewer: Fable 5.2, medium.
- Last commit: 73f8ef2 (the pull request's head; this file is the only thing added after it).
- Next step: none. A recheck only if the head changes by more than a clean merge of `main`.
- Open decisions: none.

Written 2026-12-02 14:20 UTC. `REVIEW.md` and the feature map were read from `main` (d7883eb).

## Verdict

**73f8ef2 PASS.** No Important finding. One Pre-existing finding (the owner-rules file), one note.

## What was checked, and how

| Check | Result | Evidence |
| --- | --- | --- |
| Criterion 1: the skill states both rules, with the owner's dates and where they are checked | PASS | The new bullet under "How code is written" (line 22) gives full words with `Game<GameState>`, not `Game<G>` (2026-12-02 04:55 UTC), and the `2D`/`3D` ending with `shape2D`, `drawSprite2D`, `position2D`, bare only for `screenSize` (2026-12-02 13:06 UTC), then names Framework's two checks. |
| Criterion 2: the skill stays under its limit | PASS | Run here at 73f8ef2: `bun test ./.claude/hooks/` 78 pass, 0 fail; `node .claude/hooks/rules.mjs --check` says "No blank left." The file is 51 lines, 94 rows at 120 columns, against a limit of 100 (it was 90 on `main`). |
| Criterion 3: only `.claude/skills/build/SKILL.md` changes | PASS | `git diff --stat origin/main 73f8ef2`: 1 file, 1 insertion, 0 deletions. No product code or test, as `build` asks of a skill change. |
| Wording against Framework's line | PASS | Framework `main` (89d9d9e), `.claude/skills/build/SKILL.md` line 22: the two rule sentences are the same, character for character. Only the last sentence differs, on purpose: Framework says "The lint rule `full-words` and `tests/dimension-names.test.ts` check them."; here "The framework's own names are checked in Framework (lint rule `full-words`, `tests/dimension-names.test.ts`); an example's own names follow the same rules." |
| The two checks it points at exist | PASS | Framework `main` (89d9d9e): `.oxlintrc.json` loads `scripts/lint-full-words.ts` with `full-words/type-parameter-names` as an error, and `tests/dimension-names.test.ts` is there. |
| Wording against the owner's words | PASS | Framework `docs/superpowers/owner-rules.md` lines 53 and 55 carry both instructions with the same times, the same examples and the same exception (`screenSize`). The bullet adds nothing the owner did not say and drops only the second bare example (`frameStats`) and the Godot comparison. |
| The owner's yes for a rules change | PASS | The two owner instructions (04:55 and 13:06 UTC) are the yes, as the body's Lane section says; Framework #102 carried the same line on the same word. |
| `## Reaches` | PASS | No exported symbol changes; the one file is listed. Graphify holds code only, so there is nothing to ask it about a skill file. |
| Feature map | PASS | No journey is touched. |
| CI at 73f8ef2 | PASS | gate, static, ruken, games, checks, rules, plan, commit-authors, private-names, fork-guard and preview all completed with success (read 14:20 UTC). |
| Standing rules | PASS | One commit, authored by McThayDT with a `Checked:` line; the body ends "Requested by **McThayDT**"; the pull request is a draft; no private game name; no copy a player reads changed. |

## Findings

### 1. This repo's owner-rules file does not hold the two instructions the skill now cites

- UNIT: `docs/superpowers/owner-rules.md`; not in this diff.
- TAG: Pre-existing.
- REQUIREMENT: `CLAUDE.md`, "Owner instructions go to `docs/superpowers/owner-rules.md`, one dated line each, which
  every session loads."
- REASON: the skill gives the dates 2026-12-02 04:55 UTC and 13:06 UTC, but a session in this repo cannot read the
  owner's words for either here.
- EVIDENCE: on `main` (d7883eb) the file's 2026-12-02 lines are 02:25, 03:46 and 13:31 UTC only; a search for
  "full words" and "2D" finds nothing. Framework's file has both, at lines 53 and 55.
- EXPECTED: both dated lines are in this repo's file, worded as in Framework's.
- FIX: a lane 1 pull request that adds the two lines to `docs/superpowers/owner-rules.md`; nothing else. It is kept
  out of #59 because criterion 3 limits #59 to the skill file.

### Note

- No program in this repo checks an example's own names: Framework's lint rule looks at type parameters in Framework,
  and its test at the names a package gives. The bullet says so honestly ("follow the same rules"), and Examples #58
  already moved the examples to the 2D names. A check here would be new work for the queue, not a gap in this change.
