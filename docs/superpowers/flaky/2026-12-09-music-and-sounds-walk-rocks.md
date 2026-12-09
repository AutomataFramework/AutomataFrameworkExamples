# The Music and sounds cases' `walk` could rock the square back and forth across its goal until it gave up

Cause: a race condition between the case's key holds and the game's ticks. `walk` held the arrow keys for "two
ticks", which runs two or three ticks (3 px each), so a hold moved 6 or 9 px, but it stopped only within 2 px of its
goal. Landing 3 px off, the square hopped across the goal (y 5, then 11, then 5) until the 400 tries ran out.

- Seen: before merge, on Examples #75 at 930afd6, in the review's recheck: `core/music-fades-between-rooms-phone`
  failed 3 of 4 runs and `core/save-in-garden-loads-garden-music-phone` 1 of 4, both in `walk`. Never rerun to green.
- Fix: `near` = 3 px (half a two-tick hold) for both the key choice and the done checks, and within three times that
  `walk` holds one tick, so the last steps are short and always land within `near`.
- Check after the fix: both phone cases 5 runs in a row each, all pass; the walking cases on tablet and computer pass.

Closed: 2026-12-09, fixed in the same pull request before it merged.
