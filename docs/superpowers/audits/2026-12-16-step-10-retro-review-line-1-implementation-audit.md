**9b2aa83 PASS**

- Current task: one review of Examples #92 (lane 3, docs and rules), Opus 5.5 medium, thread "Review the Examples short-box review line".
- Last commit: this audit file, on branch `claude/project-thread-j6na8c` (from the PR head 9b2aa83).
- Next step: the builder cherry-picks this file; I recheck only a fix, if one comes.
- Open decisions: none.

# Examples #92: the short-box review line, review round 1

Examined: head `9b2aa83` on `claude/project-thread-3n22mf`, against `main` `60f0ec2`. Reviewed 2026-12-16 10:58 UTC.
Rules read from `main`: `REVIEW.md`, the `review` skill. Plan: Framework's step 10 retrospective,
`audits/2026-12-16-step-10-episodes-and-editions-retrospective.md`, "Rule change" (already checked by #237's review;
taken as the plan audit, per the coordinator's brief). Owner's yes: card 2026-12-16 10:52 UTC, "Yes, add the line".

## Acceptance criteria

| # | Criterion | Evidence | Result |
|---|---|---|---|
| 1 | `REVIEW.md` Lessons holds the one line, with trigger paths, what to look for and the failure | `REVIEW.md:41` names the paths (`examples/*/*/main.ts`, `pane.ts`, `screens/`, `content/`, a pin bump), the looks (212 px box 640 by 360, upright small phone, Normal and Bigger text 2, dyslexia letters, en/es, whole inside each clipping box, clear of HUD chips) and the failure (design round I1, I2; #90's review at Normal only) | PASS |
| 2 | `kit-match.test.ts` and `rules-length.test.ts` pass; `kit-match` red without the entry | `bun test` on the four `.claude/hooks/*.test.ts` at 9b2aa83: 131 pass, 0 fail. With `differences.json` from `main`: `kit-match` 1 fail, "REVIEW.md:40", "REVIEW.md:41" (run here, then restored) | PASS |
| 3 | `owner-rules.md` holds the owner's dated answer | last line: "2026-12-16 10:52 UTC, card ... 'Yes, add the line'", naming the retro file | PASS |

## Plan match

The `REVIEW.md` and `differences.json` hunks are byte for byte the retro's tested diff
(`/mnt/project-files/step-10-retro/examples-review-short-box-line.diff`, read side by side), and the line's text is the
retro's "Rule change" paragraph with only "Failure behind it" shortened and "It mirrors Framework" left to the body.
It matches Framework `REVIEW.md:48`'s short-box line in box, sizes, letters and languages, and adds the upright small
phone and the HUD chips, which are the two places I1 and I2 were seen.

## Reaches

Docs and rules only. Graphify (Examples, indexed at 60f0ec2 = `main`): `.claude/hooks/kit-match.mjs`, which reads
`.claude/kit/differences.json`, has one dependent, `kit-match.test.ts`; no code, export or journey changes. The body
says the same.

## Standing rules

- Identity: commit 9b2aa83 authored and committed by McThayDT; no co-author or session trailer; `Checked:` line present.
- Body ends "Requested by **McThayDT**". Lane 3 stated, owner's yes named.
- Trigger paths exist: `examples/core/*/main.ts` (10), `pane.ts` (2), `public/screens/` (10), `public/content/` (3).

## Edge cases

Not a product change: no screen, network or browser path. Leaving mid-request, slow network, smallest phone, WebKit:
none apply; no journey changes. CI below covers the browser jobs at this commit.

## CI at 9b2aa83

gate success, games success, static success, checks success, ruken success, preview success, plan success,
commit-authors success, rules success. All nine ended green.

## Findings

No Important.

- **Nit** N1. UNIT: `REVIEW.md:41`. REASON: `screens/` and `content/` sit under `public/` in every example; the bare
  names still match as path parts, but `public/screens/`, `public/content/` would name them as a diff shows them.
  FIX: when the line is next touched (or pruned), spell them as `public/screens/`, `public/content/`. Never blocks.
