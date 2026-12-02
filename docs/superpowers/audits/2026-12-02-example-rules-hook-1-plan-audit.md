# Plan audit 1: hooks and a CI check for the example rules (Examples #61)

- Task: audit the plan of #61 (lane 3, `.claude/`), then review its build.
- Last commit: adc5c75 (the head judged; this file is the only change on top).
- Next step: the builder fixes the two plan gaps below; this auditor rechecks what changed.
- Open decisions: none for the owner.

**adc5c75 plan FAIL: 2 important**

Audited 2026-12-02 14:24 UTC by a fresh session (Fable 5.2, medium). The plan is the pull request body at adc5c75
("What changes", "Acceptance criteria", "Reaches"): #61 is on the short path, so its plan lives in the body. Read from
`main`: `REVIEW.md`, `CLAUDE.md`, the `review`, `release` and `staged-path` skills.

## What holds

- The owner asked for it (2026-12-02 13:38 UTC), so a lane 3 change to `.claude/` has its yes.
- One implementation for the hook and CI (`scripts/example-rules.ts`), with the layout rule moved, not copied.
- Observe first, then enforce, as `release` ("The hooks") says for a new hook check; the queue row for the flip is there.
- The six rules match the owner's rules in project memory (folders 13:31, 2D and 3D 13:06, full words 04:55, our
  stack 04:09 to 05:2x, top bar and Click to try 13:05, private names).
- Rules 2 (imports) and 5 wait for a framework that has them, so nothing is asked of an example it cannot yet do.
- `## Reaches` is right: Graphify (index c013779) shows `scripts/check-private-names.ts` imported only by its own test.

## Findings

### P1. The plan never says how the hook runs in a session that starts one folder above the repo

- UNIT: the plan ("What changes", the `.claude/settings.json` wiring). TAG: Important.
- REQUIREMENT: acceptance criteria 1 and 3; `release`, Setup check ("where sessions start one folder above the repo").
- REASON: this project's cloud threads start in the folder above the four repos. There the repo's
  `.claude/settings.json` is not the session's settings; the user-level launcher (`.claude/hooks/launch.mjs`) runs
  only `rules.mjs` of each repo. The plan wires the new hook only in the repo's settings, so no builder thread runs it.
- EVIDENCE: `launch.mjs:66` spawns `rules.mjs` and nothing else; the implementation audit, finding 1, shows the run.
- EXPECTED: the plan names how the new hook is reached from above (through `rules.mjs` or the launcher), with a test.
- FIX: add that step and its criterion to the body; files: the pull request body, then as finding 1 of the build audit.

### P2. Whole-example checks on every single write cannot hold while an example is being made

- UNIT: the plan (rule 4, "PreToolUse ... judges it before it lands"). TAG: Important.
- REQUIREMENT: acceptance criterion 2 ("A good write goes through").
- REASON: "calls startGame" and "things are entities" are true of an example, not of a file. Judged at each write,
  the first file of any example made of two files is refused in enforce, whichever comes first.
- EVIDENCE: the implementation audit, finding 2.
- EXPECTED: the plan says which checks are per file (each write) and which are per example (Stop and CI only).
- FIX: say so in the body; files: the pull request body, then as finding 2 of the build audit.

## Notes (not blocking)

- The plan's "fail closed ... no framework installed ... in every mode" is not what was built (build audit, finding 3).
- Rule 2 is planned for "names an example makes"; the Framework's own test holds only exported names to it. The plan
  should say which names an example "makes" (build audit, finding 4).
