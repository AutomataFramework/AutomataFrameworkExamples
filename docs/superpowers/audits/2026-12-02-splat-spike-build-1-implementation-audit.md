Current task: review 1 of the splat spike build (Examples PR #46), at 9af7df1.
Last commit: this file only, on `claude/project-thread-nzdsl3` (this session may push only its own branch).
Next step: the builder fixes finding 1; this reviewer rechecks only that fix diff.
Open decisions: none.

# Splat spike build, implementation audit 1

**9af7df1 FAIL: 1 important**

Reviewed: PR #46 (`claude/project-thread-alxly3`) at 9af7df1 against the spec at
`docs/superpowers/specs/2026-12-02-splat-spike-design.md` (plan audit PASS at 99eedf4), `REVIEW.md` and the feature
map read from `main` (a1935a2), and the review skill. Lane 2. Fable 5.2, medium. 2026-12-02 00:31 UTC.

## What I ran, at 9af7df1, in a cloud container (Chromium, no GPU, WebGL on SwiftShader)

- `pnpm build:splat`: built `spikes/splat/dist`.
- `node harness/run.ts --case splat/shows-on-phone`, `-tablet`, `-computer`: 3 of 3 pass. 4,745 room and 2,537 figure
  splats. Held, 1,137 / 5,370 / 6,464 orange pixels change over a quarter step, and 0 with the limbs at rest (the
  same counts the pull request reports). Projection, sort and writes: 1.90 / 2.00 / 2.00 ms median.
- `pnpm test`: 155 pass, 0 fail. `pnpm lint`: clean. `bun check`: no type errors in 71 files.
- CI on 9af7df1: every check of the latest run is green (an earlier run was cancelled).
- A probe of my own: real `requestAnimationFrame` gaps over 60 frames against the page's own numbers (finding 1).
- A change of my own, not committed: `SWING = 0` in `character.ts`, rebuilt, phone case rerun (finding 2).
- Screenshots of the orbit and the held view on the three screens, read by eye for the copy and the picture.

## What holds

- **The plan is honoured.** One `ParticleContainer` with `position`, `vertex`, `rotation` and `color` dynamic; one
  `Particle` per splat made once; slot k written from the k-th sorted splat; the list is never reordered. `?hold`,
  `?hold&still-limbs` and `__automata.splat` (`stats`, `characterBox`, `step`) are as the spec says. The copy is "A
  room and a little walking figure". The texture is drawn in code with a 3σ edge; 0.3 px² is added before the axes.
- **Round 2's nit 11 is honoured.** `draw.ts` never truncates `particleChildren`: the pool keeps all 7,282 particles
  and gives the unused tail scale 0 and colour 0 (alpha 0).
- **The projection is right.** `T = J·A` with the perspective Jacobian, `Σ' = TΣTᵀ`, axes from the 2 x 2
  eigenvalues, angle `½·atan2(2b, a − d)`; checked by hand against the unit tests' worked numbers.
- **Patterns.** Object Pool (the particles), Flyweight (one texture; bone-space splats), Data Locality (flat typed
  arrays; an index sort over quantised keys), Game Loop with a fixed step and Update Method. None is missing.
- **Reaches (Graphify, Examples, ce98603).** The one changed exported symbol is `pieces`; its users are
  `harness/run.ts` and `tests/harness/harness.test.ts`, both listed. The tests listed ran and pass.
- **Boundaries.** Only the files the spec allows changed. No workflow, `core` or `2d` change, no content file, no
  private name, no live-state file left. Commits carry the McThayDT identity and a `Checked:` line.
- **Criteria 1, 2, 4, 5 and 6** are met as written. The case fails on an empty canvas (room share 0).

## Findings

### 1. Important: the frame time the page reports is cut off at 100 ms, so the tablet's number is not a measurement

- UNIT: `spikes/splat/main.ts` (the ticker callback), and the Findings table in the spec.
- TAG: Important.
- REQUIREMENT: criterion 3 (the case prints the frame time, median and 95th), criterion 7 (findings are measured
  numbers) and "Report honestly": times are measured.
- REASON: the page keeps `ticker.deltaMS`, which PixiJS caps at 100 ms; any frame slower than that is written as 100.
- EVIDENCE: `pixi.js@8.23.0` `lib/ticker/Ticker.mjs` lines 424 to 436 (`if (elapsedMS > this._maxElapsedMS)
  elapsedMS = this._maxElapsedMS`, with `_maxElapsedMS = 100`, then `this.deltaMS = elapsedMS`). Measured at 9af7df1 on
  the tablet profile: real frame gaps 151.0 ms median, 168.4 ms 95th; the page says 100.0 / 100.0 ms. Phone (46.7
  real, 50.0 said) and computer (55.5 real, 50.0 said) agree, being under the cap. The spec's table says the tablet
  is "100.0 / 100.0 ms".
- EXPECTED: the printed frame time is the real one on every screen, and the Findings table shows it.
- FIX: keep `ticker.elapsedMS` (not capped) for the frame stats; leave `deltaMS` for the fixed-step `owed`, where the
  cap is wanted. Rerun the tablet case and correct its row in the Findings table. Only `spikes/splat/main.ts` and the
  spec. The conclusion (the CPU path holds; cloud frames are not judged) does not change.

### 2. Nit: the walk check passes with the limbs switched off

- UNIT: `harness/cases/splat/shows.ts` (`heldChange`), `spikes/splat/src/character.ts` (`pose`).
- REASON: held, the hips still bob and the head nods, so orange pixels change without any limb swing. The case's
  message ("its limbs are not moving") and the feature map row ("the figure's limbs move") claim more than it proves.
- EVIDENCE: with `SWING = 0`, `splat/shows-on-phone` still passes: 394 orange pixels change (the bar is 50).
- Not blocking: criterion 2 as written asks that the figure animates and that `still-limbs` shows no change, and
  `tests/spikes/splat/character.test.ts` does prove the feet swing. When this file is next touched, keep the hips
  and head still under `?hold` (so only the limbs can change a pixel), or raise the bar above what the bob gives.

### 3. Nit: the spec's text trails the build in three places

- "The pool" still says "only its length shrinks to the number shown"; the build keeps the length and hides the
  tail (the better choice, per nit 11). "Outcome" says "a ramp"; the build has three steps.
- Findings says a frame is "free of new objects"; `Scene.frame` makes a new camera each frame (`lookAt`), and the
  projector's per-splat array destructuring may allocate too. At 2 ms it does not matter here; say "no new
  particles" instead.
- `## Reaches` could name all of `loadCases`' callers: `harness/run.ts`, `tests/feature-map.test.ts`,
  `tests/harness/examples.test.ts`, `tests/harness/harness.test.ts`. `loadCases` itself did not change.

### 4. Nit: for `2d` later

- The page's one line is English only. A spike is not a game, and the plan audit passed this line, but the line goes
  through Paraglide (English and Spanish) when splats move into `2d`.

## Verdict

**9af7df1 FAIL: 1 important** (finding 1). The fix is a line in `main.ts`, a rerun and one table row. The same
reviewer rechecks only the fix diff.
