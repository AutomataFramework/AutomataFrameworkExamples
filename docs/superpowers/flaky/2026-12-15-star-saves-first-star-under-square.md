# The star-saves case can fail when a new game puts the first star under the square

Cause: randomness. The first star's place comes from the new game's seed, and about one new game in 20 puts it under
the square. The square then catches it on tick 1 and the game writes the Autosave before the case has picked any star,
so `core/star-saves-then-comes-back-phone` fails with "A new game wrote the Autosave before any star".

- Seen: on Examples #82 at 63ab3d9, in its review: once in the full run and once in 13 more. `autosave.cjs` found 2 of
  40 new games here and 4 of 80 on `main` wrote the Autosave at tick 1 with `stars` 1 and the square still at 40,164.
  Not caused by #82. Never rerun to green. Audit `audits/2026-12-15-framework-preview-183-1-implementation-audit.md` P1.
- Seen again: on Examples #85 at 4d69e5c, in its review's piece 1 run, in another form: `Autosave's card says
  "Autosave Stars 2 ...", not "Stars 1"` (one star caught at tick 1, then the case's own star). Run alone once, it
  passed. Not caused by #85. Audit `audits/2026-12-15-record-and-replay-flag-1-implementation-audit.md` P1.
- Seen again: on Examples #98 at e522422 (framework preview 223), in the full local run (205 of 209), the first form:
  "A new game wrote the Autosave before any star". Run alone once, it passed. Not caused by #98 (the framework change
  there only holds pop-ups back in play).
- Fix: keep the first star clear of the square in `somewhere` (`examples/core/save-and-come-back/main.ts`), with a
  test that a new game never starts on a star. The sibling save cases share the risk.

Open: queue row "A new game never starts on a star".
