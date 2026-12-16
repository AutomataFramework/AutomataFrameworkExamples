ff447b0 PASS

- Task: review Examples #91 (step 10 design round fix B: I1 stars under the HUD, I3 part 1 edition buttons, then
  the pin bump to fix A), lane 2, round 2 of at most 2.
- Last commit: ff447b0 rechecked (2026-12-16 11:18 UTC by this container's `date`); 3d4a36e examined first.
- Next step: the builder cherry-picks this file; a clean pick of an audit file keeps the PASS.
- Open decisions: none of the owner's. What is left over is at the end of "Recheck at ff447b0", for queue rows.

# One more episode, stars and pane: implementation audit 1

Reviewer: Fable 5.2, medium. Judged against the pull request's acceptance criteria, the design round audit
(`6fe6b5d FAIL: 3 important`, Framework branch `claude/project-thread-72y4s2`, commit 1b598b0), fix B of
`/mnt/project-files/step-10-slice-end/fix-brief.md`, and `REVIEW.md` and the feature map read from `main` (60f0ec2).
Evidence (my pictures, log and the two scripts): `/mnt/project-files/step-10-fix-b-review/`.

**Round 1, at 3d4a36e,** judged criteria 1 and 2 (I1 and I3 part 1); criterion 3, the pin bump, was not built yet.
Everything down to "How it was run" is that round. **Round 2, at ff447b0,** is "Recheck at ff447b0" at the end: it
judges the pin bump and the three things due with it, and its PASS is the one line 1 carries.

## What holds

### Criterion 1 (I1): no star under the HUD's chips

- `main.ts` line 14: the spots are (470,160), (250,165), (400,230); they were (470,110), (180,90), (400,230).
- Test first, proven by me: with `main.ts` and `pane.ts` put back to 60f0ec2 and the example rebuilt, the new case
  `core/one-more-episode-stars-clear-of-hud` fails by itself: "At 640 by 360 star 1 ... is under the chip
  "Morning"". At 3d4a36e it passes.
- Measured by my own script, played by taps, all three stars of Morning and of Night (the chips' band ends at
  y 116.1 at Bigger text 2 with the letters, y 111.9 for pause at Normal):

| Size | Look | English | Spanish | Nearest star to a chip |
| --- | --- | --- | --- | --- |
| Box 640 by 360 (picture 377 by 212) | Bigger text 2, letters | clear | clear | 23.1 px |
| Small phone 360 by 640 (picture 360 by 203) | Bigger text 2, letters | clear | clear | 19.2 px |
| Box 640 by 360 | Normal | clear | clear | 33.2 px |
| Small phone 360 by 640 | Normal | clear | clear | 29.0 px |
| Tablet 810 by 1080 | Bigger text 2, letters | clear | clear | 123.2 px |
| Computer 1280 by 720 | Bigger text 2, letters | clear | clear | 193.8 px |

- The first star is also clear of the chips in every Site frame I tried at Normal text (662 by 520, 590 by 480,
  512 by 436, 340 by 339, 310 by 322), English and Spanish.
- No star starts on the square (square at (40,240)). On the small phone the second star's centre is about 80 px from
  the drawn touch stick's centre (ring radius about 51 px): clear of it. Looked at: `phone-es-bigger2-letters-morning-star2.png`,
  `box-es-bigger2-letters-night-star1.png`.
- The collecting still works: the 32 cases named `one-more-episode` all pass (below).

### Criterion 2 (I3 part 1): the edition buttons stack in a narrow pane

- `pane.ts`: `.edition-pane{container-type:inline-size}` and `@container (max-width:260px){.edition-pane .pick{flex-direction:column;gap:5px}}`.
- Test first, proven by me: on 60f0ec2's code the new case `core/one-more-episode-narrow-pane` fails by itself
  (""Deluxe" {x 601.5, width 100.9} is not whole in the pane {x 458.2, width 205.8}"). At 3d4a36e it passes.
- Measured at the Site's computer frame, 662 by 520 (the audit's size; the case uses 664 by 520): pane 205 px, the
  buttons one over the other at x 474, each 172 by 48, at y 196 and y 249; "Standard" / "Estándar", "Deluxe" and the
  break button whole, nothing cut, the pane does not scroll. English and Spanish. `pane-site-computer-es.png`.
- The other sizes hold as #90's review measured them: own box 640 by 360 stacked (as before), small phone upright a
  row of two 160 by 48, tablet upright two of 377 by 48, computer 1280 by 720 two of 170 by 48 in a 397 px pane.
  Site sideways (183 px) and Site tablet (159 px) stacked and whole. No two controls overlap at any of them.
- On the pull request's preview link (`pr-91-automata-examples-preview`, `/one-more-episode/`) at 662 by 520 the
  buttons are a column and the first star is at (470,160): the link plays this commit's fix.

## Findings

No Important finding at 3d4a36e.

### P1. At the Site's 390 px frame "Standard" is still cut (Pre-existing; it belongs to I3 part 2)

- UNIT: `examples/core/one-more-episode/pane.ts`, seen in the Site frame for a 390 px wide phone (340 by 339).
- TAG: Pre-existing.
- REQUIREMENT: the design round's I3 ("at every size ... the visitor can read and press both editions"); the fix
  brief's words "never cut (... 390 wide)".
- REASON: the design round audit says part 1 "cures ... the cut word at 390". It does not, and could not: at that
  frame the pane is 105 px wide and the buttons were already stacked before this change (the sideways
  `max-height:500px` rule). The button is 84 px wide and the word needs about 75 px beside the 14 px dot.
- EVIDENCE: my run at 340 by 339, at 3d4a36e: pane 105 by 339, column, "Standard" 84 by 48 CUT, its letters run
  outside the button; the same for "Estándar". `pane-site-390-en.png`. The same reading is in the design round's
  own log for 60f0ec2 (`site/log-site.json`, `phone390`: "Standard ... CUT", already a column).
- EXPECTED: on a phone up to about 400 px wide the pane sits under the game with room for both words. That is I3
  part 2 (the Site frame taller on phones), which the wrap-up thread scoped to the Site row "Small phone: the
  examples frame", with a sketch for the owner first.
- FIX: none in this pull request. The Site row must say that 390 is covered by it too, not only 360; the design
  round's last look should not expect 390 to be whole from this fix. At 360 (310 by 322) the pane is still hidden
  (21 px), as the audit found; unchanged and also part 2.

### Nits (none blocks)

- N1 `pane.ts` line 9 and the body's criterion 2 say "a pane 260 px wide or less". A container rule measures the
  room inside the pane's padding, so the buttons stack when that room is 260 px or less: a pane up to about 280 px
  (padding 10), 292 px (16) or 308 px (24). Measured: a 261 px pane (842 by 600) is a column. Nothing in the device
  matrix falls in between (tablet sideways 1080 by 810 has a pane of about 335 px, a row), so no harm; fix the words.
- N2 The criterion's words "260 px wide or less ... each whole and uncut" are wider than what is true: whole from
  about 159 px (measured) to the stacking width; at 105 px "Standard" is cut (P1). Say the range.
- N3 The stars case sets English only. Spanish measured clear by me (the chips are wider, not taller, and the
  stars are below the band), so nothing is hidden; a Spanish pass would cost one loop.
- N4 The narrow-pane case uses 664 by 520; the audit measured the Site frame at 662 by 520. Both give a 205 px pane.

## Due with the pin bump (checked at the recheck; each is Important there if still open)

1. `docs/superpowers/live/claude-project-thread-pjsg9u.md` is in this pull request. `CLAUDE.md` "Live state in a
   file": deleted before the review or the merge. Delete it in the last commit.
2. The body's "Checks" says "CI runs the whole piece". It does not: this repo's `games` job runs `check:games` and
   the unit tests only, and no CI job plays a piece 1 case (Pre-existing, already a leftover of #90's review). The
   two new cases run only by hand. Correct the sentence and put the piece 1 count for the new pin in the body
   before the last push (a body edit after it wipes the preview link line). My count at 3d4a36e is below.
3. Criterion 3 itself: the pin, and the Standard refusal and Coming soon screens of fix A seen through this example.

## Reaches

Graphify at 60f0ec2 (the base): `main.ts` is imported by nothing; `spots` is not exported and is read by `spawn()`
and `collect()` in the same file. `pane.ts` `openPage()` (id `examples_core_one_more_episode_pane_openpage`) is
called from this example's `main.ts` only; the other `openPage` is Change it live's own. Graphify links no test to
`main.ts` by a call (three co-named, weak); the tests that exercise it are the harness cases, which the body lists.
`harness/pieces.ts` and `features.md` are read as the body says (`tests/harness/harness.test.ts`,
`tests/feature-map.test.ts`, both in my `bun test` run). No changed exported symbol; no caller left out.

Feature map: two new rows, each with its case; every older One more episode row still has its case, and all ran.

## Edge cases

- **The person leaves mid-request.** Not touched by the diff (three numbers and one CSS rule); run again all the
  same: `core/one-more-episode-break-offers-earlier-*` and `-break-needs-an-earlier-save-*` on three sizes pass at
  3d4a36e, and they collect stars at the new spots. PASS.
- **A slow or failed network.** The example's level files and the pane load as before; the run that held and
  failed Night's file is #90's review at f733054 and the fix does not touch what it exercised. Run here: every
  One more episode case, which loads Morning's and Night's files (32 of 32). PASS.
- **The smallest phone.** Measured at 360 by 640 and in the 212 px box, English and Spanish, Normal and Bigger
  text 2 with the letters: tables above. PASS. (The Site's smaller frames: P1.)
- **Safari's engine.** Not run: this repo's harness is Chromium only and no CI job here runs WebKit
  (Pre-existing). New to WebKit in this diff is one CSS size container rule (`container-type:inline-size`,
  `@container (max-width)`). Assumed to pass, not tested, until the owner's iPad walk; if it did not apply, the
  pane would look as it did before the fix.

## CI and runs (3d4a36e)

CI, every job ended: `plan`, `rules`, `commit-authors`, `static`, `checks`, `games`, `ruken`, `gate` (run
49755420151) and `preview` (run 49755420124), all `success`. None plays a piece 1 harness case.

Mine, in a cloud container (Node 22, Chromium on SwiftShader):

- `pnpm lint`: clean. `bun check`: no type errors in 115 files. `bun test`: 246 pass, 0 fail.
- The two new cases alone: pass at 3d4a36e, fail on 60f0ec2's `main.ts` and `pane.ts` (above).
- Piece 1 whole (`node harness/run.ts --piece 1`): **175 of 178**. The 3 that fail are `splat/shows-on-computer`,
  `-phone`, `-tablet`, each `ERR_HTTP_RESPONSE_CODE_FAILURE`: I ran `build`, which does not build the splat spike,
  and not `pnpm build:splat` (the same 3 as in #90's review). All 32 cases named `one-more-episode` (29 of its own
  and the 3 controls-strip ones) pass.

## How it was run

`pnpm install --frozen-lockfile`, `node harness/run.ts build`, the built `examples/core-one-more-episode/dist`
served on 127.0.0.1 and driven with the container's Playwright by `measure.cjs` (taps, the example's own
`feedRuns` to walk to each star, bounding boxes of every chip, star, pane part) and `preview.cjs` (the preview
link). Old-code proof: `git checkout origin/main -- main.ts pane.ts`, one `vite build` of the example, the two
cases, then the head's files and the build again.

## Recheck at ff447b0

Line 1 was `3d4a36e PASS` (criteria 1 and 2 only). Read: the fix diff 3d4a36e..ff447b0 only: 52f5b83 (this file,
cherry-picked, McThayDT author and committer), 1bc6c80 (the pane's comment) and ff447b0 (the pin, the refusal words,
the live file gone, a flaky note). Installed, rebuilt and played at ff447b0.

The three things due:

- **1, done.** `docs/superpowers/live/claude-project-thread-pjsg9u.md` is deleted in ff447b0.
- **2, done.** The body's "Checks" now says no CI job plays a piece 1 case and carries the piece 1 count on the new
  pin (177 of 178, the one failure named and recorded as a flake). The body's preview link line and its last line
  ("Requested by **McThayDT**") are in place.
- **3, criterion 3, PASS.**
  - The pin: all four `@automataframework/*` at `0.0.1-preview.219.sha-7f6a4c2`, in `package.json` and the lockfile;
    npm's `preview` tag for `@automataframework/shell` reads the same. Framework 6fe6b5d..7f6a4c2 is #237 and #238
    and touches `packages/shell` only (the next-episode screen, `Screen.svelte`, `Text.svelte`, `formats.ts`, the
    words in six languages).
  - The refusal's new words: the shell now says "Not in your edition." The case
    `core/one-more-episode-standard-stops-at-night-*`, its feature-map row and the README say so; the body names the
    changed case and why. No other file in the repo holds the old words (searched).
  - Played by taps at Bigger text 2 with the letters, on the box (640 by 360) and the small phone upright
    (360 by 640), English and Spanish (`out2/`, `log-finished.txt`, `finished.cjs` in the evidence folder):

| Screen | Size | "Main menu" / "Menú principal" | Room under it in its box |
| --- | --- | --- | --- |
| Standard refusal ("Next episode: Night" on one line, "Not in your edition.") | Box | whole, 328 by 44, on top, outside the scrolling words | 11 px |
| Standard refusal | Phone | whole, 311 by 44, on top | 11 px |
| Coming soon (after Night) | Box | whole, 328 by 44, on top | 11 px |
| Coming soon | Phone | whole, 311 by 44, on top; the words above scroll 9 px under a 10 px fade | 11 px |
| Deluxe, after Morning ("Play next episode" and "Main menu") | Box and phone | both whole, on top | 10 px (5 px in Spanish on the phone) |

    Looked at: `standard-box-es-bigger2-letters-refusal.png`, `deluxe-phone-es-bigger2-letters-coming-soon.png`. The
    design round's I2 (the only button a sliver under the fade) is gone through this example.

Nits from round 1: N1 and N2 fixed in words (1bc6c80: the comment says the room inside the padding and the 159 px
floor; the body's criterion 2 says the range and sends the 390 and 360 frames to I3 part 2). N3 and N4 stand, noted.

Runs at ff447b0, mine (cloud container, Node 22, Chromium on SwiftShader):

- `pnpm lint`: clean. `bun check`: no type errors in 115 files. `bun test`: 246 pass, 0 fail.
- Piece 1 whole, after `node harness/run.ts build` and `pnpm build:splat`: **178 of 178 pass**, one run, nothing
  run twice. That includes all 32 cases named `one-more-episode` and `core/change-it-live-seen-apart-computer`,
  the case the builder saw fail once.
- CI at ff447b0, every job ended: `plan`, `rules`, `commit-authors`, `static`, `checks`, `games`, `ruken`, `gate`
  (run 49780141955) and `preview` (run 49780141994), all `success`. None plays a piece 1 case, as before.

The flake (`docs/superpowers/flaky/2026-12-16-change-it-live-seen-apart-computer.md`): recorded in its own file as
`CLAUDE.md` asks, with a likely cause and a bounded fix; not caused by this diff (Change it live is untouched and
the case passed in my run on the same pin). The builder says it ran the case alone once after the failure, to
diagnose, and did not count that as the result; the body reports the 177. It needs its queue row (wrap-up thread).

Reaches at ff447b0: the pin reaches every example, and piece 1 ran them all. The changed words reach the three
`standard-stops-at-night` cases, the feature-map row and the README, all in the diff. No exported symbol changed.

Edge cases at ff447b0: leaving mid-request, the slow and failed file loads and the smallest phone are exercised
again by the piece 1 run and the table above; the WebKit line stands as written (not run here and by no CI job of
this repo; I did not read Framework #238's browser jobs; assumed to pass, not tested, in this example).

### Left over, for queue rows (none blocks)

- P1: the Site's 390 frame still cuts "Standard" (pane 105 px), and 360 hides the pane: both are I3 part 2, the
  Site row "Small phone: the examples frame". The design round's last look should not expect 390 whole.
- The flake above: a queue row to fix or delete the case.
- N3: the stars case in Spanish too. N4: the narrow-pane case at 662 by 520, the audit's frame.
- Examples CI plays no piece 1 case and no WebKit (Pre-existing, already a leftover of #90's review).
