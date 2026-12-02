Current task: review 2 (recheck) of the splat spike build (Examples PR #46), at 8c4b9c9.
Last commit: this file only, on `claude/project-thread-nzdsl3` (this session may push only its own branch).
Next step: none; the builder merges.
Open decisions: none.

# Splat spike build, implementation audit 2

**8c4b9c9 PASS**

Rechecked only `git diff 9af7df1..d021844` (`spikes/splat/main.ts` and the spec) against round 1
(`2026-12-02-splat-spike-build-1-implementation-audit.md`). The head, 8c4b9c9, adds only round 1's audit file on top
of d021844. Fable 5.2, medium. 2026-12-02 00:34 UTC.

## Round 1 finding 1: fixed

- `main.ts` now keeps `ticker.elapsedMS` for the frame stats, and `deltaMS` still feeds the fixed step's `owed`.
- Measured at 8c4b9c9 on the tablet profile (cloud container, WebGL on SwiftShader): real `requestAnimationFrame`
  gaps 153.8 ms median, 181.1 ms 95th; the page says 150.0 / 183.4 ms over the same 61 frames. They agree; at 9af7df1
  the page said 100.0 / 100.0 ms.
- `node harness/run.ts --case splat/shows-on-tablet` at 8c4b9c9: passes, 166.6 / 183.4 ms, 5,370 orange pixels change
  held and 0 with the limbs at rest.
- The Findings table's tablet row now reads 133.3 / 150.0 ms from the builder's run. Mine is slower by about one
  frame step; software drawing in a shared container varies that much between runs, and the row is no longer a cap.
  The text names `elapsedMS` and says the CPU bar is a median.

## Not rerun

- The phone and computer cases, the unit tests, lint and typecheck: the fix touches one line of the page's frame
  stats, and they passed at 9af7df1.

## Still open, not blocking

- Round 1's nits 2 to 4 (the walk check passes with the limb swing off; three stale lines in the spec; English only).

## Verdict

**8c4b9c9 PASS.** The one Important finding is fixed; no new finding.
