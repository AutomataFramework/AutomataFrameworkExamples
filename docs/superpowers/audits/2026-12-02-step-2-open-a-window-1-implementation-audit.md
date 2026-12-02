# Implementation audit: step 2, open-a-window on the stack (Examples #54), round 1

- Current task: review of Examples pull request #54, round 1, at `2e236e9` and then at its new head `3f5eb93`.
- Last commit: this audit file, on `claude/project-thread-1vx4or` (the pull request's head is `3f5eb93`).
- Next step: the builder merges on green; N0 is a one-line fix to the text, N1 to N5 are fixed when their files are next touched.
- Open decisions: none.

**Verdict: `3f5eb93` PASS.** Written 2026-12-02 11:38 to 11:45 UTC. Reviewer: Fable 5.2, medium.

The example is built on the stack as the owner asked, it plays on the live preview at all three sizes, and its names
and patterns hold. The review began at `2e236e9`, where CI was red (I1). The builder pushed `3f5eb93` while the review
ran; it fixes I1, and everything below was run again there. No Important finding is open; five nits are noted.

At `3f5eb93` (one commit over `2e236e9`: the four screen files move from `public/content/` to `public/screens/`,
with `automata.json` and the readme following): `node scripts/check-content-license.ts` passes (171 files),
`pnpm lint`, `pnpm typecheck`, `pnpm test` (173 pass) and `pnpm check:games` pass, CI is green (`gate`, `checks`,
`static`, `games`, `ruken`, `preview` and the rest, latest runs), and the live preview was walked again at all three
sizes with the same results (pictures in `live-3f5eb93/`).

## What was read and run

Read from `main` (`38b56a0`): `REVIEW.md`, `docs/superpowers/features.md`, `docs/superpowers/owner-rules.md`. Read
from Framework: `docs/superpowers/specs/2026-12-02-back-on-track-design.md` (step 2 and its patterns row). Then the
pull request body and the whole diff at `2e236e9` (36 files; the lockfile was not read line by line).

Run in a cloud container at `2e236e9`, after `pnpm install --frozen-lockfile`:

| Check | Result |
| --- | --- |
| `pnpm lint` | pass |
| `pnpm typecheck` | pass, 71 files |
| `pnpm test` | 173 pass, 0 fail |
| `pnpm check:games` | pass ("All good. The game is ready to play.") |
| `pnpm build:games` | pass |
| `pnpm check:ruken` | pass (20 files; "is what a fresh build makes") |
| `node scripts/check-content-license.ts` | **fail** (I1) |
| `pnpm harness --piece 1` | not run: the container's browser is not the version the harness pins. CI's `games` job passed at `2e236e9`. |
| `pnpm test:ruken` | not run here, for the same reason. CI's `ruken` job passed at `2e236e9`. |

CI at `2e236e9`: `static`, `games`, `ruken`, `preview`, `private-names`, `commit-authors`, `rules`, `plan`,
`fork-guard` pass; **`checks` and `gate` fail**.

Graphify (Examples index at `38b56a0`, the base): `harness/newcomer.ts` had no importer, and its only imports were
`harness/ready.ts` and `harness/cases/1a/starter.ts`; `harness/run.ts` is imported by nothing, and `makeStarter` and
`games` were private to it. A search of the head for `newcomer`, `create-automata`, `examples/starter`, the old
example names and `1a/` finds only test fixtures and the archive. `## Reaches` is complete.

## The live preview, played

`https://pr-54-automata-examples-preview.ruken-beta.workers.dev`, Chromium, at small phone (375 by 667, touch),
tablet (820 by 1180, touch) and computer (1440 by 900). The front page says "Pick an example" and lists "Open a
window" and "Splat". Each size was looked at about 0.5 s into play and 3 s later, then paused, looked at twice 3 s
apart, resumed, and looked at twice again. Numbers are read from the shell and match the pictures.

| Size | Play at 0.5 s | 3 s later | Paused, twice 3 s apart | Resumed, twice 3 s apart | 8 s later |
| --- | --- | --- | --- | --- | --- |
| Small phone | Seconds 1, tick 68 | Seconds 4, tick 251 | tick 309 both times | Seconds 5, then 8 | Seconds 16 |
| Tablet | Seconds 1, tick 67 | Seconds 4, tick 250 | tick 254 both times | Seconds 4, then 7 | Seconds 15 |
| Computer | Seconds 1, tick 107 | Seconds 4, tick 290 | tick 290 both times | Seconds 5, then 8 | Seconds 16 |

- All three balls moved between every pair of looks and held still while paused. Every place read was inside 320 by
  180 (the least was y 8.75, the most x 295).
- The HUD showed the store's seconds at every look. The pause button and the "Seconds" chip do not overlap.
- Phone and tablet held upright: "Turn your screen sideways" with "Play upright anyway", which starts play. Pause by
  the pause button, Resume by tap.
- Computer, keyboard alone: Escape pauses, the focus ring shows on Resume, Enter resumes.
- No page errors and no failed requests. The no-graphics-card pop-up covered the HUD on the phone until closed; that
  is the shell's known N11 and showed here only because the container has no graphics card.

Pictures: project files, `audits/step-2-open-a-window-screens/` (27 pictures and `log.json`).

## Acceptance criteria

1. Plays with no tap on a computer, seconds rise, balls move and stay in, Escape stops, Resume starts: **met** (seen
   live; CI `games` passed).
2. Phone held upright plays after "Play upright anyway": **met**.
3. Things in the world, numbers in the store, `startGame`, a readme with both headings: **met**
   (`tests/harness/examples.test.ts` passes; `main.ts` read).
4. `automata check` passes; `ruken/test-game/` unchanged; its 12 journeys pass: **met** (the journeys by CI's `ruken`).
5. CI is green, and the preview link plays the example: **met at `3f5eb93`** (red at `2e236e9`, I1).

## The owner's rules

- **On the stack like a real game:** yes. Balls are Koota entities (`position`, a named `speed` trait, `shape`),
  made by a `spawn` system in `start`, moved by `state.world.query(position, speed).updateEach` in `update`, drawn
  by `drawSet`. The seconds are in the store, written with `state.store.setKey`, read as `state.game.seconds`, shown
  by the HUD. It starts with `startGame(game)`. No window listeners, no bare `run`.
- **Full words in names:** `main.ts` holds (`speedX`, `speedY`, `at`, `by`, `Clock`). The new harness case does not
  quite (N2).
- **Patterns named:** the readme and the pull request name layered, entity-component-system, dependency injection
  of the clock, Game Loop and Update Method, as the spec's step 2 row lists. Double Buffer is dropped with a line
  saying why, as the spec allows. Each fits the code.
- **Readme:** says how it was made and which is world and which is store, short enough to copy from.

## Findings

### I1 (fixed in `3f5eb93`)

- UNIT: `examples/core/open-a-window/public/content/` (four new files).
- TAG: Important at `2e236e9`; closed.
- FIXED: the builder moved the four files to `public/screens/`, so they stay under the repo's MIT licence for an
  agent to copy, and did not touch the check. `node scripts/check-content-license.ts` passes at `3f5eb93`, CI's
  `checks` and `gate` are green, and the example still loads its screens on the live preview. This is a sound fix
  and a different one from the FIX line below. One thing follows from it, noted as N5.
- REQUIREMENT: criterion 5 (CI is green); `REVIEW.md`, "Every content folder carries its `CONTENT-LICENSE.md`".
- REASON: the example's new content files sit in a folder with no content notice, so the `checks` job and `gate` fail.
- EVIDENCE: `node scripts/check-content-license.ts` at `2e236e9` exits 1 and names `flow.json`, `hud.json`,
  `page.json` and `pause.json`: "this content file has no CONTENT-LICENSE.md in its folder or any folder above it".
  CI job `checks` (run 46872275050) fails on the same step. The pull request's "Checked" list does not name this check.
- EXPECTED: the check passes and `gate` is green.
- FIX: copy `games/CONTENT-LICENSE.md` to `examples/CONTENT-LICENSE.md`, so every example to come is covered too.
  That one new file only. Checked by `node scripts/check-content-license.ts` and CI.

### N0

- UNIT: the pull request body, "Try it" line.
- TAG: Nit. The play link on the body's first line works and its front page lists the example, so the owner's rule
  that every pull request carries a playable link is met; only the address in brackets is wrong. Worth fixing before
  the merge all the same, since the owner plays from this text.
- REQUIREMENT: report honestly.
- REASON: the body says the example is at `/core-open-a-window/`, and that address is not there.
- EVIDENCE: `https://pr-54-automata-examples-preview.ruken-beta.workers.dev/core-open-a-window/` answers 404 at all
  three sizes. The front page links to `./open-a-window/`, which answers 200 and plays.
- EXPECTED: the address in the body opens the example.
- FIX: in the body, write the full link `https://pr-54-automata-examples-preview.ruken-beta.workers.dev/open-a-window/`.
  The body only; keep its first two lines and its last line.

### N1

- UNIT: `.claude/skills/this-repo/SKILL.md`, Layout.
- TAG: Nit.
- REASON: the line this pull request edits still says `examples/` holds `core`, `input`, `shapes`; only `core` is left.
- FIX: say `core` so far, in that line.

### N2

- UNIT: `harness/cases/core/open-a-window.ts`.
- TAG: Nit.
- REQUIREMENT: owner, 2026-12-02 04:55 UTC, full words over single letters.
- REASON: the new file names the shell `a` in eight callbacks, and uses `i` for an index.
- FIX: `api` (the name `shell`'s own parameter already uses) and `index`. That file only.

### N3

- UNIT: `examples/core/open-a-window/public/automata.json`, `messages/`.
- TAG: Nit.
- REQUIREMENT: `REVIEW.md`, game defaults, "English and Spanish".
- REASON: the example now has words of its own ("Open a window", "Seconds") in English only. It was English only on
  `main` too, and the spec puts languages at step 7, so this does not block.
- FIX: step 7 adds `es` to every example then standing; a line in the Framework queue's step 7 row.

### N4

- UNIT: `examples/core/open-a-window/main.ts`, `move`.
- TAG: Nit.
- REASON: a ball turns back the tick after it crosses the line, so it pokes up to 1.5 pixels past the edge (y 8.75
  read live with a radius of 10). Nobody can see it; an agent copying the rule would copy the overshoot.
- FIX: none needed now; when the file is next touched, turn back by where the ball would land.

### N5

- UNIT: `examples/core/open-a-window/public/screens/` against the starter's `public/content/`.
- TAG: Nit.
- REASON: the example now keeps its screen files in a different folder from the starter, so an agent copying from
  both sees two layouts. The readme says so in one sentence, which is enough for now.
- FIX: when the first example with art or story of its own lands (it will need `public/content/` and the notice),
  settle one layout for every example and say it in `this-repo`.

## Not findings

- The `1a/starter-wins-on-phone` journey leaves the feature map with its case. The body says why (the starter is
  tested in Framework since FI-2), and the old examples return in steps 3 and 11.
- `tests/scripts/preview.test.ts` still names `starter` and `move-by-touch`: those are made-up folders in a fixture.
- The Ruken spike as its own workspace package on preview.16: `check:ruken` proves the committed build is unchanged.
- The Site row and the Framework feature-map row for step 2 are other pull requests in the same step.
