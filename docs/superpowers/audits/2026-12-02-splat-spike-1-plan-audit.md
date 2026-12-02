Current task: plan audit 1 of the splat spike (Examples PR #46), spec at e10c5c8.
Last commit: none (audit file written to project files; this session may push only its own branch).
Next step: the builder fixes findings 1 to 4 in the spec; this auditor rechecks only those lines.
Open decisions: none.

# Splat spike, plan audit 1

**e10c5c8 FAIL: 4 important**

Audited: `docs/superpowers/specs/2026-12-02-splat-spike-design.md` at e10c5c8 (PR #46, branch
`claude/project-thread-alxly3`), against `REVIEW.md` and the feature map read from `main` (a1935a2), the review skill,
and the repo at e10c5c8. Opus 5.5, medium. 2026-12-02 00:20 UTC.

Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to the
spec and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or
incomplete integrations. Do your best work.

## What I checked, and it holds

- `pixi.js@8.23.0` is what `@automataframework/2d` already brings (`pnpm-lock.yaml` lines 1111 and 2222), so the
  root pin adds no second copy.
- A page case opens `<game>/dist` (`harness/run.ts` line 58), so `game: 'spikes/splat'` with `spikes/splat/dist` fits.
  Case ids `splat/shows-on-<profile>` in `harness/cases/splat/` match what `loadCases` demands (`harness/cases.ts`).
- `tsconfig.json` includes `spikes` and `tests`; `knip.json` already takes `spikes/*/main.ts` and
  `spikes/*/vite.config.ts` as entries, so `knip.json` likely needs no change.
- `tests/harness/harness.test.ts` only caps pieces at 3; adding three ids to piece 1 keeps that and `pieceProblems`.
- No GPU job exists in `.github/workflows/` (only `ci.yml`, `deploy.yml`, `fork-guard.yml`, `private-names.yml`), so
  "piece 1 does not yet run in CI" is true.
- The content-licence check reads files from git, so an ignored `spikes/splat/dist/` never trips it.
- Graphify (Examples, ce98603): `harness/pieces.ts` is used by `harness/run.ts` (`main`) and
  `tests/harness/harness.test.ts`, as `## Reaches` says. Between ce98603 and the base a1935a2 only
  `harness/ruken/serve.ts` changed, which this spike does not touch.
- Design patterns: Data Locality (struct-of-arrays `Float32Array`s), Object Pool (one `ParticleContainer`, made once),
  Game Loop with a fixed step and Update Method all fit a CPU splat renderer of this size. No pattern is missing that
  the spike needs; Spatial Partition and Dirty Flag would be premature at this size.

## Findings

### 1. Important: the particles' scale, turn and colour would freeze after the first frame

- UNIT: the plan's "Splatting" bullet; `spikes/splat/src/draw.ts`.
- REQUIREMENT: criterion 2 (the character animates; the sector draws as splats) and the plan's claim that a `Particle`
  "already carries" a projected splat.
- REASON: in PixiJS 8.23.0 a `ParticleContainer` uploads only `position` each frame by default; `vertex` (scale),
  `rotation` and `color` (tint and alpha) are static.
- EVIDENCE: `node_modules/.pnpm/pixi.js@8.23.0/.../ParticleContainer.mjs` lines 428 to 438:
  `dynamicProperties: { vertex: false, position: true, rotation: false, uvs: false, color: false }`.
- EXPECTED: every splat's ellipse size, angle, tint and alpha follow the camera and the bones every frame.
- FIX: the spec says the container is made with `dynamicProperties: { position: true, vertex: true, rotation: true,
  color: true, uvs: false }`, and that the pool is N fixed particles whose slot i is written each frame from the i-th
  splat in sorted order (no reordering of `particleChildren`, which also keeps it a true Object Pool). Spec only.

### 2. Important: the "it animates" check is fooled by the orbiting camera and by wall-clock timing

- UNIT: criterion 2, unit 5 (`harness/cases/splat/shows.ts`), `window.__automata`.
- REQUIREMENT: criterion 2 ("the character's pixels differ between two moments a quarter of a step apart") and the
  spec's own rule that checks be hard to fool.
- REASON: the camera orbits and the character walks a path, so two screenshots differ everywhere even if the walk
  cycle is broken. Under software drawing in a container, "a quarter of a step apart" in real time is not repeatable.
- EVIDENCE: the "The loop" bullet (camera "a slow orbit") and criterion 2 together; no hook in the plan holds time.
- EXPECTED: the check fails when the limbs do not move, even if the camera and path do.
- FIX: the page takes a test flag (for example `?hold`) that keeps the camera and the path still and lets the case step
  the fixed-step clock (`__automata.splat.step(n)`); the case compares the character's box at step k and k + a quarter
  cycle, and also proves it fails with the walk cycle off (the limbs' angles at zero). `__automata.splat` names the
  character's screen box it reports. Spec, then `spikes/splat/main.ts`, `src/scene.ts`, `harness/cases/splat/shows.ts`.

### 3. Important: no bar says what "fast enough for a phone" means

- UNIT: "Why", criterion 7, "Findings".
- REQUIREMENT: the spike's question ("fast enough for a phone") and the standing game default "30 fps minimum,
  60 target" (`REVIEW.md`).
- REASON: the findings get numbers but nothing turns them into a yes or no, and the splat count is not fixed, so two
  runs could answer differently by changing the grid.
- EVIDENCE: criterion 7 asks only for "measured numbers"; no splat count or grid spacing is named.
- EXPECTED: a reader of the findings can tell whether the CPU path holds or the GPU path is needed.
- FIX: the spec names the target splat count (sector and character separately) and the bar the findings answer, for
  example "projection plus sort at most 8 ms per frame at that count on the computer profile, and 30 fps on the iPad
  walk", and says the cloud numbers (software drawing) are not judged against 30 fps. Spec only.

### 4. Important: the page's one line uses jargon

- UNIT: "What the page shows".
- REQUIREMENT: the drunk-grandma standing rule ("plain words ... no jargon").
- REASON: "Splat test" means nothing to a grandma.
- EVIDENCE: the copy line "Splat test: a room and a walking figure".
- EXPECTED: plain words.
- FIX: "A room and a little walking figure". Spec, then `spikes/splat/index.html` or `main.ts`.

### 5. Nit: the soft round texture and its size rule are not pinned

- The spec should say the texture is drawn in code (a canvas gaussian, no image file, so no `CONTENT-LICENSE.md` is
  needed) and how many sigmas its edge is (for example 3σ), so the unit test "a round splat gives a round 2D gaussian
  of the right size" checks σ in pixels against a hand-worked number.

### 6. Nit: edge-on flat splats and sub-pixel splats

- Flat splats seen edge-on give a near-singular 2D covariance. The usual EWA practice adds about 0.3 px² to the 2D
  covariance's diagonal before taking axes; the spec should say so and add a unit test that an edge-on splat gives a
  finite, thin ellipse (no NaN angle).

### 7. Nit: colour matching needs a tolerance and a distinct colour

- Shading and alpha blending shift colours. The spec should give the character a colour far from every sector colour
  and the case a colour-distance tolerance, so "pixels in the character's colour" is neither empty nor matched by walls.

### 8. Nit: frame count needs a time limit

- Criterion 3 needs 120 frames; at software-drawing speeds that can take tens of seconds. The spec should say how long
  the case waits (for example up to 60 s) before it fails on too few frames.

### 9. Nit: piece 1's missing-dist message points at the wrong build

- When piece 1 is wired to a GPU pod, `harness/run.ts` says "Run pnpm build:games first", which does not build
  `spikes/splat`. The findings (or a queue note) should say the GPU wiring must also run `pnpm build:splat`, as Ruken
  has `build:ruken`. Not this spike's job to change `run.ts`.

### 10. Nit: Reaches and pattern names

- `## Reaches` could add `harness/cases.ts` (`loadCases` picks up the new `splat` folder), which
  `tests/feature-map.test.ts` and `harness/run.ts` call.
- "Flyweight" fits the shared texture and the bone-local splats (shared shape, per-frame bone transform), less the
  cloud as a whole; say which. An index sort over a `Float32Array` of depths (or a counting sort on quantised depth) is
  the Data Locality way to sort, worth naming as the first speed-up.

## Verdict

**e10c5c8 FAIL: 4 important** (findings 1 to 4). Each fix is a few spec lines; the approach itself is sound and the
build can start once they are in. The same auditor rechecks only the changed lines.
