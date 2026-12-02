# Implementation audit: examples on framework preview.94, the pad and remap input fixes (Examples #64), round 1

- Current task: lane 2 review of Examples #64 at `67376ca`, round 1 (reviewer: Fable 5.2, medium).
- Last commit: `67376ca` (the pull request's head; this file is the only thing the reviewer adds).
- Next step: the builder merges on green; the pre-existing finding below goes to Framework's queue.
- Open decisions: none for the owner.

**Verdict: `67376ca` PASS** (0 important, 2 nits, 1 pre-existing). Written 2026-12-02 15:49 UTC.

Read from `main` (`efdb268`): `REVIEW.md`, `docs/superpowers/features.md`. Read from the pull request: its body, its
acceptance criteria, `## Reaches`, and the whole diff `origin/main...67376ca` (2 files, +28 -28).

## What ran

| Check | Result at `67376ca` |
| --- | --- |
| CI check runs on GitHub | all 11 completed with success: `gate`, `games`, `checks`, `static`, `ruken`, `preview`, `fork-guard`, `private-names`, `rules`, `commit-authors`, `plan` |
| npm, the `preview` dist-tag of `@automataframework/core` | `0.0.1-preview.94.sha-962f6b7`, as the body says |
| npm, `dist.integrity` of the four packages at preview.94 | each equals its `resolution.integrity` line in `pnpm-lock.yaml` (core `9Vs9Nf6u…`, shell `DX6VHMN1…`, 2d `EiEBCDL3…`, tools `eDrxMx51…`) |
| Reviewer's walk of the live preview | `https://pr-64-automata-examples-preview.ruken-beta.workers.dev/`, Chromium in a cloud container, the three sizes of the device matrix (below) |
| Lint, typecheck, unit tests, harness, build | not rerun by the reviewer; CI's `checks`, `static`, `games` and `ruken` are green on this head |
| Real iPad, real gamepad | assumed to pass, not tested |

## The diff

- `package.json`: the four `@automataframework/*` pins go from `0.0.1-preview.89.sha-2d3980a` to
  `0.0.1-preview.94.sha-962f6b7`. Nothing else.
- `pnpm-lock.yaml`: the same four packages and their links to each other. No third-party package moves, is added or
  is dropped. The Ruken spike's own `0.0.1-preview.16.sha-dfb9cf4` pin is untouched, so `ruken/test-game/` stays as
  it is (CI's `ruken` is green).
- One commit, authored by McThayDT, with its `Checked:` line. The body ends with "Requested by **McThayDT**".

## Reaches, checked with Graphify (Examples index at `c013779`)

- The diff changes no source symbol, so there is no exported symbol whose callers could be left out. Graphify holds
  the four packages only as `package.json` and `knip.json` nodes with no source edges, as the body says.
- By text search, the packages are imported by the three core examples (`main.ts`, `vite.config.ts`) and the Ruken
  spike, which keeps its own pin. So the reach is the whole build and every `core` journey on the feature map, which
  is what `## Reaches` says and what CI's `games` ran.
- Feature map: no case added, changed or removed; every `core` row keeps its case.

## Acceptance criteria

| Criterion | Result | Evidence |
| --- | --- | --- |
| All four packages at `0.0.1-preview.94.sha-962f6b7`, the `preview` dist-tag | PASS | the diff; `npm view @automataframework/core dist-tags` |
| Lint, typecheck, unit tests and the games' build pass | PASS | CI green on `67376ca` |
| A held from "New game" into play leaves "Colour changes 0"; pressing A again makes it 1 | PASS | stand-in pad, A pressed on a focused "New game" and kept down: 0.5 s in, tick 30, HUD "0", square `#ffec27`; 3.5 s in, tick 214, HUD "0"; let go, still 0; A again, HUD "1", square `#ff004d`. The same from "Resume" after Escape: stays 1 while held (ticks 369 to 550), then 2 on the next press |
| Change colour on ← swaps with move: → walks right, the controls screen shows move's four keys | PASS | by the keys: the Move row reads "Left Space, right →, up ↑, down ↓", Change colour reads "←". In play: → held 30 ticks moves +120 px, Space held 30 ticks moves -120 px with 0 colour changes, ← pressed changes the colour once, ↑ moves up. The swap is kept after a reload. "Put the controls back" gives "Arrows" and "Space" again, and they work |

## Every example on the preview

Each at phone (375 by 667), tablet (820 by 1180) and computer (1440 by 900). Play was looked at twice, about 0.5 s
and 3.5 s in, and every number read at both.

| Example | First frame | Top bar | Play, 0.5 s then 3.5 s |
| --- | --- | --- | --- |
| Move with anything | waits under "Tap to try" / "Click to try"; tick stays 0 while it waits | name, Full screen, Mute, See the code (to this example's folder); 44 px tall; no overlap | ticks 55 then 238; HUD "0" both times and the square still, as nothing was pressed; the two fixes above show it runs |
| Open a window | the same | the same | seconds 0 then 3 (4 on the tablet); the ball moved; pictures differ |
| Page around the game | the same | the same | language, "Go on", menu, "New game"; seconds 0 then 3 (4 on the tablet); the dot moved; pictures differ |
| Splat | loads, status 200, "A room and a little walking figure" | has none (a spike) | pictures differ 3 s apart at all three sizes |

- Mute turns `aria-pressed` to `true` on every example. On a computer Escape reaches the pause screen on all three.
- Measured from the boxes of every button and link: nothing overlaps on the first frame, the language screen, the
  menu, the controls screen or the pause screen at any size. One overlap in play on the phone is the pre-existing
  finding below.
- No page error and no console error on any example at any size.

The builder's four pictures match what the reviewer saw. The reviewer's own pictures and logs are in
`/mnt/project-files/audits/examples-framework-962f6b7-review-screens/`.

## Findings

### 1. The body and the commit name only Framework #104, but the bump carries more

- UNIT: the pull request body and the commit message of `67376ca`.
- TAG: Nit.
- REQUIREMENT: "Report honestly."
- REASON: preview.89 to preview.94 is 28 framework commits. Besides #104 it brings #103 (a game's files in
  `config/`, `screens/` and `content/`: the shell's start and the tools' `check` layout rule) and #102, #105, #107
  (notes only). The body says the bump "brings Framework #104" and the commit says "nothing else changes".
- EVIDENCE: `gh api repos/AutomataFramework/AutomataFramework/compare/2d3980a...962f6b7` lists
  `packages/shell/src/features/start/start.ts`, `packages/shell/src/features/host/host.ts`,
  `packages/tools/src/features/check/layout.ts` among its files.
- EXPECTED: the body names #103 as well. No harm was found: the examples already use that layout (#57), CI is green
  and every example loads and plays.
- FIX: one line in the pull request body. No file.

### 2. The two fixes have no case in this repo's harness

- UNIT: `harness/cases/core/move-with-anything.ts`, `docs/superpowers/features.md`.
- TAG: Nit.
- REQUIREMENT: "A check is a test that fails by itself."
- REASON: criteria 3 and 4 were proved by playing, by the builder and again by the reviewer. `core/moves-by-pad`
  clicks "New game" with the mouse and `core/remaps-a-button` moves the button to a free key, so neither would fail
  if a later pin lost a fix.
- EVIDENCE: the two cases as read at `67376ca`. The framework's own tests do cover both
  (`packages/core/tests/features/input/held-pad.test.ts`, `packages/shell/tests/features/remap/remap.test.ts`,
  `packages/shell/tests/journeys/inputs.spec.ts`), which is why this does not block a version bump.
- EXPECTED: when `harness/cases/core/move-with-anything.ts` is next touched, a held-A step and a swap step.
- FIX: that file and one row each in `docs/superpowers/features.md`, in a later pull request.

### 3. On a phone, the "no graphics card" notice covers the pause button

- UNIT: the framework shell's notice over the HUD (Framework, not this repo).
- TAG: Pre-existing.
- REQUIREMENT: `REVIEW.md`: "No two controls overlap, on any screen, at any size in the device matrix."
- REASON: on the phone, in play, the notice "This device has no graphics card the game can use, so it may run
  slowly." spans the width and its close button sits over the pause button (40 by 28 px shared) and hides the HUD,
  until it is closed. It shows only where there is no graphics card, as in the reviewer's container.
- EVIDENCE: `move-with-anything-phone-3-play-0.5s.png`, `page-around-the-game-phone-4-play-3.5s.png`. The same
  overlap, measured the same way, on main's preview (preview.89), and it is in `de542cf`'s phone pictures too, so
  this bump did not cause it.
- EXPECTED: the notice sits clear of the pause button and the HUD at 375 px.
- FIX: a row in Framework's queue; the shell's notice placement only.

## Not checked

- A real iPad and a real gamepad: assumed to pass, not tested (emulated profiles and a stand-in pad only).
- Frame rate: not measured; the container has no graphics card.
