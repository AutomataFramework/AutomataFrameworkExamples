# Audit 1 of #58 (core examples use the 2D names): de542cf PASS

- Current task: review of pull request #58 at de542cf, lane 2. Reviewer: Fable 5.2, medium.
- Last commit: de542cf (the pull request's head; this file is the only thing added after it).
- Next step: none. A recheck only if the head changes by more than a clean merge of `main`.
- Open decisions: none.

Written 2026-12-02 14:07 UTC. `REVIEW.md` and the feature map were read from `main` (43a7f1b).

## Verdict

**de542cf PASS.** No Important finding. One Pre-existing finding (framework shell), one note.

## What was checked, and how

| Check | Result | Evidence |
| --- | --- | --- |
| Criterion 1: no bare 2D name in `examples/` or `harness/` | PASS | A search of `examples/core/` for `clear`, `drawSet`, `shape`, `position` finds only `clear2D`, `drawSet2D`, `shape2D`, `position2D` in code and backticks; the three bare "shape" hits are prose comments ("a place, a speed and a shape"). No other word from `bothForms` in Framework `tests/dimension-names.test.ts` (2d3980a: body, camera, circle, collider, label, light, line, mesh, position, rect, rotation, shape, sprite, stage, text, velocity) is imported from the framework anywhere. `harness/` has one hit, the word "clear" in a Ruken case's sentence. |
| Criterion 2: `automata check` and play | PASS | `pnpm check:games`: 3 of 3 "All good". `pnpm build:games`: 3 built. CI `games` (the harness on the pod) green at de542cf. Live walk below. |
| Criterion 3: typecheck on the new build | PASS | `bun check`: no type errors in 78 files. |
| Lint, unit tests | PASS | `pnpm lint` clean; `pnpm test`: 183 pass, 0 fail (24 files), including `tests/examples/layout.test.ts` and `tests/feature-map.test.ts`. |
| CI at de542cf | PASS | Second run (14:01:33 UTC on): gate, static, ruken, games, checks, rules, plan, commit-authors, private-names, fork-guard, preview all success. The first run was cancelled by the second (its `gate` shows failure for that reason only). |
| Framework build | PASS | `package.json` and the lockfile move 2d, core, shell, tools from `0.0.1-preview.83.sha-9a45ec5` to `0.0.1-preview.88.sha-07dc58e`; 07dc58e is Framework's merge of #99. Nothing else in the lockfile moved (48 lines, all those four packages). |
| The Ruken spike stays on preview 16 | PASS | `git diff origin/main pr-58 -- spikes ruken tests/spikes harness/ruken harness/cases/ruken` is empty. `spikes/ruken-test-game/package.json` still pins `0.0.1-preview.16.sha-dfb9cf4`, and the lockfile still holds those entries. CI `ruken` green. |
| Examples #57's folder layout | PASS | The diff touches no file under any `public/`; `config/`, `screens/` and `content/` are as on `main`. The layout test passes. |
| `## Reaches` | PASS | The diff changes no exported symbol of this repo. The three `main.ts` files, their readmes and their three harness cases are all listed. Graphify's Examples index is at c013779 and does not hold `examples/core/*` (asked: "not indexed"), as the body says, so the reach was checked by search. |
| Feature map | PASS | All 11 `core/*` journeys keep their case; the three changed case files only read `position2D` and `shape2D` where they read `position` and `shape`. The body names the changed tests and why. |
| Standing rules | PASS | Commit authored by McThayDT with a `Checked:` line; the body ends "Requested by **McThayDT**"; no private game name; no copy a player reads changed. |

## Live walk

Preview: https://pr-58-automata-examples-preview.ruken-beta.workers.dev, 14:04 UTC, Chromium in a cloud container
(software drawing, no graphics card), with clicks and keys. Each example at small phone (375 by 667), tablet (820 by
1180) and computer (1440 by 900), looked at twice in real time. The saved things carry `position2D` and `shape2D` on
the preview (on `main`'s preview they carry `position` and `shape`), so the preview is this build. No page error, no
console error and no failed request in any of the 9 walks. The game's picture never ran off the page (page width
equals screen width at all three sizes).

| Example | Size | 0.5 s | 3.5 s | Then |
| --- | --- | --- | --- | --- |
| Open a window | small phone | 0 seconds; balls at 108,82 128,168 292,30 | 3 seconds; 241.5,79 71,115.5 149,128.8 | Escape pauses (tick 216, still 216 half a second on); Resume plays (246) |
| Open a window | tablet | 0; 105,80 130,165 290,32.5 | 3; 244.5,81 69,112.5 151,131.3 | pause 215 = 215; resumed 245 |
| Open a window | computer | 0; 117,88 122,165 298,22.5 | 3; 229.5,71 79,127.5 141,118.8 | pause 224 = 224; resumed 255 |
| Page around the game | small phone | 0; dots at 145,110 290,295 550,82.5 | 3; 418,292 108,133 530,162.5 | pause 214 = 214; resumed 244 |
| Page around the game | tablet | 0; 146.5,111 289,296.5 551,81.3 | 3; 416.5,291 109,134.5 531,161.3 | pause 216 = 216; resumed 246 |
| Page around the game | computer | 0; 146.5,111 289,296.5 551,81.3 | 3; 419.5,293 107,131.5 529,163.8 | pause 216 = 216; resumed 246 |
| Move with anything | small phone | square at 304,164; 0 changes | 452,164 after the right arrow was held 0.6 s | Space: 1 change, colour #ff004d, HUD 1; pause 229 = 229; resumed 259 |
| Move with anything | tablet | 304,164; 0 | 452,164 | Space: 1, #ff004d, HUD 1; pause 234 = 234; resumed 264 |
| Move with anything | computer | 304,164; 0 | 448,164 | Space: 1, #ff004d, HUD 1; pause 230 = 230; resumed 260 |

The HUD's number matched the store at both looks every time. The same walk on `main`'s preview
(https://automata-examples-preview.ruken-beta.workers.dev) gave the same pictures and numbers, so nothing a player
sees changed. Pictures of both looks: project files, `audits/examples-2d-names-screens-de542cf/`.

Not walked here: touch, gamepad and trackpad input (CI's `games` cases cover them and are green), and a real device.

## Findings

### 1. The "no graphics card" notice covers the HUD and, on a phone, the pause button

- UNIT: Framework shell (the notice shown when the device draws in software); not in this diff.
- TAG: Pre-existing.
- REQUIREMENT: `REVIEW.md`, "No two controls overlap, on any screen, at any size in the device matrix."
- REASON: until it is closed, the notice sits over the top-centre seconds HUD at every size, and on the small phone
  over the pause button and the top-left HUD as well.
- EVIDENCE: `open-a-window-small-phone-4-play-3.5s.png`: the notice spans 25 to 726 of the picture's 750 pixels across,
  24 to 194 down; no HUD and no pause button show. The same on `main`'s preview, so it is not from this change. It
  shows only where there is no graphics card, as in this container.
- EXPECTED: the notice leaves the HUD and the pause button showing, or sits below them.
- FIX: a Framework queue row for the shell's notice; nothing in this pull request.

### Note

- The top bar from Framework #100 is in preview 88 and is off here, as intended; turning it on is another pull request.
