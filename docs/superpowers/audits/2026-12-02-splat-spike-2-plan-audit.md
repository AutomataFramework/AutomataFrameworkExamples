Current task: plan audit 2 (recheck) of the splat spike (Examples PR #46), spec at 99eedf4.
Last commit: none (audit file written to project files; this session may push only its own branch).
Next step: none; the build may start.
Open decisions: none.

# Splat spike, plan audit 2

**99eedf4 PASS**

Rechecked only `git diff e10c5c8..99eedf4 -- docs/superpowers/specs/` against round 1
(`2026-12-02-splat-spike-1-plan-audit.md`). Opus 5.5, medium. 2026-12-02.

## Round 1 findings

1. **Fixed.** "The pool" bullet sets `dynamicProperties: { position, vertex, rotation, color: true, uvs: false }`,
   one fixed `Particle` per splat, slot k written from the k-th sorted splat, `particleChildren` never reordered.
   Checked in PixiJS 8.23.0: shrinking the array does not reallocate (`ParticleBuffer.mjs` line 86 grows only), and
   `uvs` stay static, which is safe because every particle shares one texture.
2. **Fixed.** "Held for tests" adds `?hold` (still, side-on camera; walk on the spot; clock moved only by
   `__automata.splat.step(n)`) and `?hold&still-limbs`; criterion 2 compares orange pixels in the reported box at
   step k and k plus a quarter cycle, and proves the same comparison finds no difference with the limbs still.
3. **Fixed.** "How many" fixes about 5,000 sector and 2,500 character splats, and the case fails outside
   6,000 to 9,000; criterion 7 sets the bar (projection, sort and writes at most 8 ms median on the computer profile;
   iPad walk at 30 fps or more; cloud software drawing reported, not judged; GPU path named if missed).
4. **Fixed.** The line now reads "A room and a little walking figure".
5. to 10. **Fixed.** Texture drawn in code with a 3σ edge and scale 6σ over its width; 0.3 px² dilation and an edge-on
   unit test; orange against slate, teal, purple and green with a hue test; 60 s wait for 120 frames; the
   `build:splat` note for GPU wiring under Findings; `harness/cases.ts` in Reaches; Flyweight named for the shared
   texture and bone-space splats; index sort over depths.

## New, from the fix diff

### 11. Nit: keep the pool's own array when the shown count shrinks

- "only its length shrinks to the number shown": if the builder truncates `particleChildren` itself, the dropped
  `Particle`s are lost and must be made again (no longer a pool). Keep the N particles in the pool's own array and
  set `particleChildren.length` from it each frame (refilling from the pool), or keep the length fixed and give the
  unused tail alpha 0. Either keeps criterion 3's frame times honest. Not blocking.

## Verdict

**99eedf4 PASS.** All four Important findings are fixed; no new Important finding. The build may start.
