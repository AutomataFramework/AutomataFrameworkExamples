d205d6d STOPPED: owner restarted the step's mockup, review not finished

- Task: the one review of Examples #101 (step 10a's Little helpers example, unit S10a-2), stopped by the step lead.
- Last commit: d205d6d (the head judged; branch `claude/project-thread-y4rjq5`, base main 61cb249).
- Next step: none. The example is reworked from a new device-sized mockup; its review is a new one.
- Open decisions: none of the reviewer's. The seven listed differences from board 4 were the owner's and are not judged.

Reviewer: Fable 5.2, medium. Lane 2. Read from main: `REVIEW.md`, the feature map, the review skill. Read: criterion 23
of the Framework spec `2026-12-16-step-10a-game-helpers-design.md`, the approved mockup (board 4 and "Two things right
by each other"), the pull request's body and its diff (40 files). The lead stopped the review at 21:35 UTC 12-16 (the
owner restarted the step's UI at 21:34 UTC: the mockups were not sized for the actual devices). The runs below were
all finished by then; this file was written on 2026-12-22 11:02 UTC, after the session was cut off. It gives no PASS
and no FAIL. What follows is what was found, for the rework's builder. A finding that is about the old mockup is
marked so.

Evidence (scripts, pictures, logs): `/mnt/project-files/step-10a-build/little-helpers/review/`.

## Findings

Tags are what each would have been at d205d6d. None is a verdict.

### F1: the list of differences from the mockup is not complete (about the old mockup)

- UNIT: the pull request's body ("Differences from board 4").
- TAG: would have been Important.
- REQUIREMENT: owner rule 2026-12-16 18:22 UTC and `REVIEW.md`'s picture line: a changed picture differs from its
  approved mockup only where the owner OK'd.
- REASON: four differences are not among the seven the body lists.
- EVIDENCE: `review/mockup/` beside `review/looks/`.
  1. The star. Board 4's star pops and stays over the open chest. The build's flies to the ground between the sign and
     the spike, is picked up, rides on the square's head and drops when the square is hurt. The body has this only
     under "Calls".
  2. The sign. The build's board is an arrow that lights yellow when read; "Two things right by each other" draws a
     plain rounded board. Also only under "Calls".
  3. The computer view. Board 4 draws its own top bar with the name alone and a one-line strip ("Keyboard, move with
     the arrow keys") inside the frame. The build's bar has Full screen, Mute and See the code, and the strip lists
     every control. Difference 4's "board 4 draws the game frame alone" holds only for the phone and the tablet.
  4. The dash bar chip is 127.5 px wide at 640x360; the board's is about 91 px with a 64 px bar.
  Smaller: the square starts at x 67 (the board's 13% is 83); difference 7 should name the hint marker over the chest.
- EXPECTED: every difference is in the one list the owner answers.
- FIX: for the rework, list every difference from the new mockup in one place, "Calls" included. Body only.

### F2: `## Reaches` leaves out callers

- UNIT: the pull request's body.
- TAG: would have been Important (the review skill: a caller left out is Important).
- REASON: `examples/core/wide-world/world.ts`'s exports `step`, `touches` and `cameraOf` changed; their callers
  `examples/core/wide-world/picture.ts`, `main.ts` and `tests/examples/wide-world.test.ts` are not in Reaches.
- EVIDENCE: grep of the three names (Graphify's index is at 72eb5cc, before wide-world merged, and says "not
  indexed" for the file). The test ran: 280 pass.
- FIX: body only.

### Nits

- N1, `tests/examples/little-helpers.test.ts` and the replay case: no replay check holds Opening, the dice, the tween
  or the second machine. At seed 3 the unit test's script reads the sign and never opens the chest (it ends chest
  shut, sign read, no star); the browser replay is a walk into the spike. A fuller round (open, catch, dash, hurt,
  catch again) replays the same in `review/rules.ts`, so the code holds; the check is thin.
- N2, `harness/cases/core/little-helpers.ts`, `save-while-opening-*`: the cases race the wall clock. After the load,
  play shows with `opened` 22 to 26, 11 to 13 ticks (about 200 ms) before Opening pops; Use landed 0 to 1 ticks later
  in 5 of 5 rounds. Feed Use with `feedRuns`.
- N3, `game.ts`: Next tapped while Use is held moves the light to the sign while the chest keeps opening unseen; Use
  again then reads the sign during Opening.
- N4, README, `main.ts`, `game.ts`: "each of core's helpers is used" is not so. Unused: lerp, inverseLerp,
  subtract2D, scale2D, normalize2D, clampLength2D, moveToward2D, length2D, randomPick, chance, secondsFromTicks,
  popTo. Criterion 23 does not ask for it; the spec's Outcome says "uses every helper once". Use them or change the
  words.
- N5, README: "Observer: the Doing now line listens to the store". It reads the store in a draw set every frame.
- N6, the body's "same numbers": `Math.hypot` and `length2D` (`Math.sqrt`) differ in the last digit for 32,377 of
  200,000 lengths (the pace for 29,894). Nothing a player sees; the words are not exact for the pointer walks.
- N7, DRY: `word()` is copied a third time (`little-helpers/page.ts`, `change-it-live/pane.ts`,
  `one-more-episode/words.ts`); the pointer walk in five examples is `moveToward2D` written by hand.
- N8, the `partsApart` case never measures a hint against a hint.

## What holds at d205d6d

- `pnpm install --frozen-lockfile`, `pnpm lint` (clean), `bun check` (no errors, 128 files), `pnpm test` (280 pass, 0
  fail), `pnpm build:games` (all 12 examples).
- Harness piece 1, run here whole: 216 of 216 cases passed (`AUTOMATA_CHROMIUM` set to the installed Chromium).
- States, in Node (`review/rules.ts`): saves at five moments (Opening half way, Dashing on Walking, Hurt on Walking
  with the star in flight, the star rising, holding the star with the sign read and turned) load with the right two
  stacks and end on the same hash as a play never saved. The deepest movement stack is 3. Dash and the stick are
  ignored while Opening. The fuller recorded round replays the same.
- Measures (`review/looks/log.txt`): six sizes, en and es, Normal and Bigger text 2. At 640x360 the game's box is
  0,52 640x183 and the Doing now line 0,339 640x21, whole and under the game at every size. Menu, pause and the lose
  card are whole at Normal at all six sizes; the win card is whole at es Bigger text 2 in the 183 px box. The only
  overlaps in play are the three known shell gaps (stick over the dash chip; Hold chip against the hint bar; dash
  chip against the Time chip upright at Bigger text 2).
- The refactor of the other eleven examples (`review/same.cjs`, the same fed inputs into 6fe5142 and the head): the
  same places and store in change-it-live, move-with-anything, one-more-episode, record-and-replay,
  settings-for-everyone and wide-world; the same seconds in open-a-window and page-around-the-game. In
  music-and-sounds, save-and-come-back and say-hello the stars land elsewhere, but the head run against itself
  differs the same way (`review/same-head-twice/`): each page load has its own seed. The `randomInteger` bounds equal
  the old sums, one draw each. `tests/golden` is untouched.
- Commits 3a42d9a, a517271, 6fe5142, ee46ad4, d205d6d: McThayDT author and committer, each with a `Checked:` line.

## Edge cases

- Leaving mid-request (`review/edges/edges-log.txt`): leaving the page mid-hold pauses; after Resume the square is
  `standing`, `opened` 0, the chest shut. It also wrote the Autosave, so the menu then offers Continue. PASS.
- Phone turned mid-hold with the finger down: the chest opens, the line stays whole. PASS.
- Slow network (every JSON held 2 s): play after 28.2 s, nothing broken. Failed `screens/hud.json`: the plain problem
  page names the file and the line. PASS.
- Smallest phone: in the measures above. PASS, apart from the known shell gaps.
- Keyboard alone in play: Tab lights the next action (lit 1, 2, 0), focus stays on the page, Space dashes, Escape
  pauses with focus on Resume. PASS. The menu has no focused button after a mouse click on the cover (owed row).
- Language switched to Español in play: the line reads "Haciendo ahora: De pie". PASS.
- Replay: 5 hint parts live, 0 in the replay; it ended the same, 351 of 351 ticks. PASS.
- WebKit: not run here, nor by any CI job in this repo. Assumed to pass, not tested.

## CI at d205d6d

- Run 49901598052: gate, games, ruken, checks, static, rules, plan, commit-authors: all success.
- Run 49901579025: preview: success.
- Run 49901579035 for the same commit was cancelled (superseded), not a failure.
- No CI job plays piece 1 or WebKit (Pre-existing); piece 1 was run here.

## Left over, for the lead (Framework rows, not findings)

- 2d has no polygon: `picture.ts` fills shapes by hand in scanlines, about 400 rects a frame.
- With keys the "Tab Hold" chip sits below the ring, over the chest and the square, in the 183 px box; the mockup
  draws it above the ring.
- At forced Bigger text 2 in the 640x360 page, "Settings" (menu) and the "Settings / Main menu" row (pause) fall
  outside the box. The example's own Settings has only Language, so a player cannot reach this look.
- At es Bigger text 2 the Dash touch button shows only "I".
- The Doing now line stays 14 px at Bigger text 2 (the builder's call, in the body).
