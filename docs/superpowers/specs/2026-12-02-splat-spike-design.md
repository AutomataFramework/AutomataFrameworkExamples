# Stage 1a spike: splats in PixiJS

Lane 2 (root `package.json` gains `pixi.js`, a new harness case). Staged: this spec with its plan, a plan audit, the
build, one review, fixes. Queue row (Framework `queue.md`): "Slice, Stage 1a splat pipeline spike". Spec, plan and
build by one thread (Opus 5.5, medium); plan audit Opus 5.5, medium; review Fable 5.2, medium. The spec and the build
share one pull request (owner, 00:07 UTC: bigger pull requests, one per slice); the build starts after the plan audit.
Expected duration: about half a day of build after the audit.

## Why

The roadmap's Stage 1a done-when ends with "a splat sector and an animating splat character show in PixiJS on that
phone". Before splats go into the `2d` package (a later row), one question: can PixiJS 8, as it is, draw a level and a
moving character as gaussian splats fast enough for a phone? A spike's output is knowledge: a working page, its
numbers, and a findings section saying what held and what the framework must change.

## Outcome

`spikes/splat/`: one page that draws a small sector (a floor, walls, pillars, a ramp) and a simple character (body,
head, arms, legs) as gaussian splats with PixiJS 8 directly, not through `core` or `2d`. The character walks a loop in
the sector with a walk cycle. One harness case per screen shows both and measures the frame time.

## How it draws (the approach)

- **The pipeline.** A blockout is a list of boxes, each with a colour. Each box face is sampled on a grid into flat
  splats (thin along the face's normal), shaded once by a fixed light. The character is a list of parts, each an
  ellipsoid tied to one bone; each part's surface is sampled into splats. Both come out as the same splat cloud: plain
  `Float32Array`s of centres, 3D covariances and colours (Data Locality). The character's splats stay in their bone's
  own space and are moved by the bone each frame, and every splat draws with one shared texture (Flyweight).
- **How many.** The sector is sampled every 0.3 units and the character at 900 splats per square unit: about 5,000
  sector splats and about 2,500 character splats. The page reports both counts, and the case fails if the total is
  outside 6,000 to 9,000, so two runs answer for the same load.
- **Splatting.** Each frame, every splat's centre and 3D covariance are projected through the camera (the usual
  EWA projection with the perspective Jacobian), giving a 2D gaussian: a centre, two axis lengths and an angle. A 2D
  gaussian is a stretched, turned round one, so each splat is one PixiJS `Particle` with one shared soft round
  texture, scaled and turned to fit, tinted and faded. The texture is drawn in code on a canvas (no image file, so no
  content notice is needed): a gaussian whose edge is 3σ, so a particle's scale is 6σ in px over the texture's width.
  0.3 px² is added to each 2D covariance's diagonal before its axes are taken, so an edge-on flat splat stays a finite,
  thin ellipse and nothing is thinner than a pixel.
- **The pool.** One `ParticleContainer` made with `dynamicProperties: { position: true, vertex: true, rotation: true,
  color: true, uvs: false }` (PixiJS 8.23 uploads only `position` each frame by default), holding one fixed
  `Particle` per splat, made once (Object Pool). Each frame the splats are sorted far to near by an index sort over the
  `Float32Array` of depths (quantised keys in a `Float64Array`, Data Locality), and slot k is written from the k-th
  splat in that order: position, scale, turn and packed colour with alpha. `particleChildren` is never reordered; only
  its length shrinks to the number shown. Splats behind the camera or off the screen are left out.
- **Why not a custom shader.** A `Particle` already carries position, scale, rotation, tint and alpha, which is
  exactly a projected splat, and it draws on WebGPU and WebGL with no shader of ours. The cost moves to the CPU
  (projection and sort), which the frame time measures. A GPU path (instanced quads, a GLSL and a WGSL program) is the
  first thing to try if the numbers are too slow; the findings say so.
- **The character.** A small skeleton (hips, spine, head, two arms, two legs). The walk cycle turns the limbs about
  their joints over time; each bone's world matrix moves its splats' centres and turns their covariances (Σ' = RΣRᵀ).
  The character follows a loop path around the sector.
- **The loop.** A fixed-step update (60 a second) moves the character; rendering projects at the display rate (Game
  Loop, Update Method). The camera is a slow orbit above the sector so depth sorting is exercised.
- **Held for tests.** With `?hold` in the address the camera stays still and side-on, the character walks on the spot
  at the middle of the room, and the clock moves only when the case calls `__automata.splat.step(n)` (n fixed steps,
  then one frame drawn). `?hold&still-limbs` also keeps the limbs at rest, so the case can prove its own check fails
  when the walk cycle is off. `__automata.splat` reports the character's screen box, the splat counts, the renderer's
  name and the frame stats.
- **Colours.** The character is orange (body, arms, head) with navy legs; the sector is slate, teal, purple and green,
  none near orange, so a colour-distance test (hue 15 to 40 degrees, strong saturation) tells them apart after
  shading and blending.
- **Renderer.** PixiJS `autoDetectRenderer` with `preference: 'webgpu'`, WebGL as fallback; the page reports which one
  drew.

## What the page shows (and the copy)

One screen: the sector and the walking character, filling the window, and one small line at the top: "A room and a
little walking figure". No buttons; nothing to press. A drunk grandma sees a room and a little figure walking.

## Acceptance criteria

1. `pnpm build:splat` builds `spikes/splat/` into `spikes/splat/dist` (not committed).
2. On the phone, tablet and computer profiles, the case `splat/shows-on-<profile>` passes: the page is ready, the
   canvas fills the window, pixels in the sector's floor colour cover a large share of the screen, and orange pixels
   are present inside the character's reported box. Then, held (`?hold`), the case steps the clock and the orange
   pixels inside the character's box differ between step k and step k plus a quarter cycle (it animates); with
   `?hold&still-limbs` the same comparison finds no difference, which proves the check can fail. Read from real
   screenshots, not only from the page's own numbers.
3. The case prints the frame time (median and 95th percentile over at least 120 frames), the CPU time of projection,
   sort and particle writes, the splat counts and the renderer's name. It waits up to 60 s for 120 frames and fails if
   the page drew fewer, or if the splat total is outside 6,000 to 9,000.
4. Unit tests (bun) prove: a box face becomes splats on that face, flat along its normal, in its colour; a splat in
   front of the camera projects to the right pixel; a round splat gives a round 2D gaussian of the right size; a
   turned flat splat gives the right angle; the sort puts far before near; a limb's splats move as its bone turns, and
   the walk cycle repeats.
5. No console errors on the page in any profile.
6. Lint, typecheck and the unit tests pass; the feature map has a row per case.
7. Findings below are filled in with measured numbers, against this bar: the CPU path holds if projection, sort and
   writes take at most 8 ms per frame (median) at the target count on the computer profile, and the iPad walk shows
   30 frames a second or more (`REVIEW.md`: 30 fps minimum, 60 target). The cloud's frame times use software drawing
   and are reported, not judged against 30 fps. If the bar is missed, the findings name the GPU path as the next step.
   The iPad walk is run or marked "assumed to pass, not tested".

## Boundaries

- Only `spikes/splat/**`, `harness/cases/splat/**`, `tests/spikes/splat/**`, `harness/pieces.ts` (the three ids join
  piece 1, the GPU piece, with the other page cases), `docs/superpowers/features.md` (rows), `package.json`
  (`pixi.js` at the exact version `@automataframework/2d` already brings, 8.23.0, and a `build:splat` script),
  `pnpm-lock.yaml`, `knip.json` if needed, `.gitignore` (`spikes/*/dist/`), and this spec.
- No change to CI workflows (lane 3). Piece 1 does not yet run in CI (the GPU pod is not wired), so the cases run in
  this thread's session and the review's; the findings say so.
- No `core` or `2d` change. Fitting splats into `2d` is a later row.
- No loaded scan files (`.ply`, `.splat`): the splats are made in code from the blockout, so no content file is added.

## Plan

| # | Unit | Waits on | Files | Output | Check |
|---|---|---|---|---|---|
| 1 | Splat cloud and blockout sampling | nothing | `spikes/splat/src/cloud.ts`, `blockout.ts` | `Float32Array` cloud from boxes | `tests/spikes/splat/blockout.test.ts` |
| 2 | Projection and sort | 1 | `spikes/splat/src/project.ts`, `camera.ts` | per-splat screen ellipse, far-to-near order | `tests/spikes/splat/project.test.ts` (includes an edge-on splat: finite, thin, no NaN) |
| 3 | Character skeleton and walk | 1 | `spikes/splat/src/character.ts` | posed bone matrices, character cloud | `tests/spikes/splat/character.test.ts` |
| 4 | The page | 2, 3 | `spikes/splat/main.ts`, `index.html`, `vite.config.ts`, `src/draw.ts`, `src/scene.ts` | the running page, `window.__automata` (`ready`, `splat`: stats, box, `step`) | builds; runs in Chromium |
| 5 | The harness case | 4 | `harness/cases/splat/shows.ts`, `harness/pieces.ts`, `features.md`, `package.json` | three cases | `node harness/run.ts --case splat/shows-on-phone` (and tablet, computer) |
| 6 | Findings | 5 | this spec | measured numbers | read back from the case output |

Tests come first in units 1 to 3 (the projection test is the hardest to fool: it checks pixel positions against a hand
worked example). The case in unit 5 is written before the page's last wiring, and must fail on an empty canvas.

## Reaches

Graphify (Examples, commit ce98603): `harness/pieces.ts` is read by `harness/run.ts` (`main`) and
`tests/harness/harness.test.ts` (`pieceProblems`); `docs/superpowers/features.md` is read by
`tests/feature-map.test.ts`; `harness/cases.ts` `loadCases` picks up the new `harness/cases/splat/` folder, for
`harness/run.ts` and `tests/feature-map.test.ts`. Everything else is new files. No game, example or Ruken journey changes.

## Findings

Measured 2026-12-02 in a cloud container (Chromium 1.65 build, no GPU: SwiftShader, so drawing is software), with
`node harness/run.ts --piece 1` (the WebGL rows from one run). Frame times are PixiJS's real gaps (`elapsedMS`), not its
100 ms-capped `deltaMS`. 4,745 room splats and 2,537 figure splats (7,282 in all).

| Profile | Drawn by | Frame, median / 95th | Projection, sort and writes, median / 95th |
| --- | --- | --- | --- |
| Phone (375 x 667, 2x) | WebGL | 33.4 / 50.1 ms | 1.70 / 2.50 ms |
| Tablet (820 x 1180, 2x) | WebGL | 133.3 / 150.0 ms | 1.90 / 2.20 ms |
| Computer (1440 x 900, 1x) | WebGL | 50.0 / 50.1 ms | 1.60 / 2.30 ms |
| Phone, WebGPU switched on (`--enable-unsafe-webgpu`) | WebGPU | 16.7 / 16.7 ms | 1.30 / 1.50 ms |

- **The CPU path holds.** Projection, sort and particle writes take under 2 ms a frame (median) at 7,282 splats, against the
  8 ms bar. The cloud's slow frames are software filling overlapping soft discs (the tablet has the most pixels), not
  the splat work, and are not judged against 30 fps (criterion 7). No GPU path is needed yet at this count.
- **PixiJS 8 draws splats as they are.** A `Particle` per splat in one `ParticleContainer` with position, vertex,
  rotation and colour dynamic is enough on WebGL and WebGPU; no shader of ours was needed. Writing the k-th sorted
  splat into slot k, with packed colours made once, keeps a frame free of new objects.
- **The walk is real.** Held still, 1,137 (phone), 5,370 (tablet) and 6,464 (computer) of the figure's orange pixels
  change over a quarter step, and 0 change with the limbs at rest.
- **WebGPU is not yet seen in the cloud.** With WebGPU switched on, the page ran on WebGPU with no errors, but this
  container's screenshots show no WebGPU canvas at all (a bare red clear also comes out white), so its look is
  unchecked here. The cases run on WebGL, which is what headless Chromium picks by default.
- **For `2d` later.** Splats very close to the camera grow into large blurs (the pillars in the held view); `2d` will
  want a size cap or a near fade. Sorting quantised depths in a `Float64Array` is fast enough; a counting sort is the
  next step if counts grow past about 50,000. A splat cloud cannot go past 65,536 splats in this sort.
- **The iPad walk:** not run yet. No preview link hosts this page; it goes with the P5 and Ruken iPad walk row, and is
  written "assumed to pass, not tested" only if the owner chooses to skip it.
- When piece 1 is wired to a GPU pod, that job must also run `pnpm build:splat` (as Ruken has `build:ruken`):
  `harness/run.ts` says "Run pnpm build:games first", which does not build this page.
