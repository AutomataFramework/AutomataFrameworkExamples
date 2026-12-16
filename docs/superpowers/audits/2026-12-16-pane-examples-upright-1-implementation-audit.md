**ca3b8e2 PASS**

Task: the one review of Examples #100 (pane examples upright: a taller game, the square clear of the stick).
Last commit judged: ca3b8e2 (the fix for I1). Next: the builder cherry-picks this file, then ready and auto-merge.
Open decisions: none of mine; one fact for the owner under "For the owner". Rechecked 2026-12-16T20:52Z (`date -u`).
Reviewer: Fable 5.2, medium. Changed nothing but this file.

## Recheck at ca3b8e2

Old line: `dbebdc3 FAIL: 1 important`. Read only the fix diff, dbebdc3..ca3b8e2 less this file (76d0ec3 is this audit
cherry-picked; ca3b8e2 is the fix; author and committer McThayDT on both). Everything below this section is round 1.

- **Scope.** Five files: the two `pane.ts`, `harness/cases/core/pane-examples-upright.ts`, and one line each in
  `docs/superpowers/features.md` and the `queue.md` row. Nothing outside I1, N1 and N2.
- **I1 fixed.** Upright, the game is now `min(25/36 of the width, 255 px, max(9/16 of the width, the page's height
  less the bars and the pane's need))`: it gives way on a short page and never goes under 16:9. `--pane` is 180 px
  (Change it live) and 155 px (One more episode), 195 and 225 px from 720 wide. Landscape rules are untouched.
- **What ran at ca3b8e2.** `pnpm build:games`; `core/pane-examples-upright-change-it-live` PASS (14.0 s) and
  `core/pane-examples-upright-one-more-episode` PASS (13.6 s); `probe.cjs local` at 13 sizes, 4 looks, both examples
  (104 runs): no pane part cut in any run. The five sizes that failed: Change it live's box is 184 px at 310x512,
  206 at 325x534, 232 at 360x560, 225 at 375x553, 549 at 820x860; One more episode's is 209, 225.7, 250, 250, 519,
  and 669 at 1000x1010 (694.4 for Change it live). Roomy pages are as in round 1: 250 at 360x640, 255 at 375x667
  and 390x844, 569.4 at 820x1180; 640x360 and 1440x900 unchanged; no two play controls meet.
- **The case fails by itself.** It now has 310x512, 360x560 and 820x860, where the pane was cut at dbebdc3
  (round 1's probe), and checks every pane part whole at every size.
- **N1 fixed** (Spanish Normal and 375x667 are in the case). **N2 fixed** (the comments and the row give 250 px as
  the owner card's number; the mockups draw about 330 and about 190). **N3 stands** as a nit (the square's box 2 px
  into the stick's box at 310 wide); the builder passed it to the coordinator.
- **CI at ca3b8e2.** Run 49900891420: plan, rules, commit-authors, checks, static, games, ruken, gate, all success.
  Run 49900891295: preview success.
- **Not rerun.** The other 56 cases (the builder reports 58 of 58; the fix is CSS for short pages and the numbers at
  the matrix sizes are identical to round 1), the finished-card and edge scripts, and the live preview of the fix.
- **Still as on main, not this change:** at 310x512 Change it live's "Settings" menu button is cut at Normal (P3's
  family). Evidence: `/mnt/project-files/pane-examples-upright/review/fix-local/`.

Examples #100 at dbebdc3afcb4d3e1de45bb5d34ca1ddf6835a970, against its own acceptance criteria (short path). Lane 2.
One Important finding, three nits, three pre-existing notes.

Read from `main` (61cb249): `REVIEW.md`, `docs/superpowers/features.md`. Read at dbebdc3: the whole diff (8 files),
the body, its `## Reaches`. Read besides: the owner's two cards of 19:28 UTC as they were asked (thread "Wrap up
step 10c"), the mockup check (`step-10c-slice-end/missed/mockups.md`, M2 to M4), the step 10 mockup's source
(`step-10-mockup/index.html`), the builder's two sheets, and the shell as shipped in the pinned package (preview 223).

## Criteria

| Criterion | Result | Evidence |
|---|---|---|
| Upright, the game's box is 25 / 36 of the width, at most 255 px on a phone | PASS | `probe.cjs`: 250 at 360 by 640, 255 at 375 by 667 and 390 by 844, 569.4 at 820 by 1180, both examples; `main` gives 202.5, 210.9, 461.3 |
| At Normal text, English and Spanish, every menu button whole inside the box | PASS | `probe.cjs` at 360 by 640, 375 by 667, 390 by 844, 412 by 915, 820 by 1180: none cut, nothing scrolls. On `main` "Settings" is cut at 360 by 640. The case itself runs English only at Normal: N1 |
| At Bigger text 2 in Spanish every menu button can be scrolled to | PASS | The case; in `probe.cjs` the card scrolls and "Ajustes" is under its fold at 360 and 375 wide (on `main` "Juego nuevo" is cut too) |
| The pane whole under the game at each size; buttons and drop-down 40 px or more | PASS at the case's three sizes, FAIL on a shorter page | 360 by 640, 390 by 844, 820 by 1180: whole. In the Site's phone frame and on a phone whose browser bars show, Change it live's last line is off the page: I1 |
| One more episode's square starts clear of every touch control, small phone upright | PASS | The case; `probe.cjs`: the square's left edge is 18 px right of the stick's box at 360 wide, 24 px at 375, both looks 3 s apart. On `main` it is under the stick |
| Every other case of both examples passes | PASS | `cases.cjs`, my own run at dbebdc3: 58 of 58, once (Chromium on SwiftShader, after `pnpm build:games`) |
| Pictures beside the approved mockups | PASS with the notes below | The builder's two sheets match what I shot and measured on the live preview |
| The pane between the game and the strip | Not done, said so | P1 |

## Reaches

Graphify (Examples, index 72eb5cc): `one-more-episode/pane.ts` and `change-it-live/pane.ts` are each imported by
their own `main.ts` only (`openPage()`); `one-more-episode/main.ts` is imported by nothing. No exported symbol
changes its shape. The body lists these, both examples' cases and the Site's frame. The cases ran (58 of 58). The
Site's frame is listed but was not measured by the builder; I measured it and that is I1.

## What ran

| Check | Result |
|---|---|
| `pnpm build:games` at dbebdc3 | Built |
| `core/pane-examples-upright-change-it-live`, `-one-more-episode` | Pass (5.7 s, 5.9 s) |
| `cases.cjs`: every case in `harness/pieces.ts` naming either example, one at a time | 58 of 58 |
| `probe.cjs`, local build at dbebdc3: 2 examples, 22 sizes, English and Spanish, Normal and Bigger text 2 with the friendly letters; menu, then play looked at twice 3 s apart | 176 runs, no console error. Sideways and the computer (640 by 360, 667 by 375, 1180 by 820, 1440 by 900) give the same boxes as `main`. No two controls meet anywhere. What is cut is in I1 and the notes |
| The same on `main`'s live preview, 15 sizes | For the comparison in I1 |
| The same on this pull request's live preview, 4 sizes | The same numbers as the local build |
| `finish.cjs`, live preview: One more episode played to "Episode finished!" with the arrow keys, 4 sizes, 4 looks | At 360 by 640, 375 by 667 and 820 by 1180 both buttons are whole in the box and stacked, every look. In the Site's phone frame (310 by 512), Spanish at Bigger text 2, "Menú principal" is 6 px under the box and the card scrolls |
| CI at dbebdc3 | Run 49890515849: `plan`, `rules`, `commit-authors`, `checks`, `static`, `games`, `ruken`, `gate` success. Run 49890515818: `preview` success. No job is run again. `games` plays no harness case on a pull request (queue row); the cases ran here |

Evidence: project files `pane-examples-upright/review/` (the four scripts, `pr-frame/`, `main-frame/`, `pr-live/`,
`finished/`, `edges/` with pictures and `log.json`; `pr-local/log.json`, `main-live/log.json`).

## Edge cases

- Leaving mid-request: PASS. The diff adds no request. A reload in the middle of play on the live preview
  (`edges.cjs`): both examples come back and play, the box 250 px again, no page error.
- Slow or failed network: PASS. At 1.6 Mbit/s with 400 ms of delay both reach play (18 s, 19 s) with the same boxes;
  with the network then gone, pause opens and the pane stays whole.
- The smallest phone: FAIL, I1. 320 by 568 and 360 by 640 are whole; a 360 px phone with 560 px showing is not.
- Turning the phone: PASS. Upright to sideways and back in `edges.cjs`: 250 px, then the 212 px box, then 250 px.
- WebKit: not run here (the container has none) and no CI job plays an example on WebKit (queue row "Examples never
  run on WebKit"). The change is `min()`, `calc()` and `vw` in two style rules, and one start spot.

## Standing rules

- A changed picture beside its mockup: the taller game is the owner's written answer ("Taller, like both mockups":
  "The game grows to about 250 px on a 360 px phone"). The differences left are P1 and P2, both there before this
  change, both named in the body, both with a row. See also "For the owner".
- No two controls overlap in any run. Keys alone: the six keys-alone cases pass. Copy: none changed.
- Commits dbebdc3 and e5908c8: author and committer McThayDT, a `Checked:` line each, no trailer. The body's last
  line is "Requested by **McThayDT**". The preview link plays.

## Findings

UNIT: `examples/core/change-it-live/pane.ts` and `examples/core/one-more-episode/pane.ts`, the `.game` height.
TAG: Important (I1). REQUIREMENT: the criterion "The pane is whole under the game at each size"; `REVIEW.md` lesson
(everything the player must read is whole inside each box that clips it); `build`'s smallest phone.
REASON: the taller game takes its height whatever the page has left, so on a short upright page the pane loses its
last part, and Change it live's pane does not scroll: the line that says whether the game took the file ("All good."
or the mistake) cannot be seen. `main` shows it at every size below.
EVIDENCE (`probe.cjs`, Change it live, `.says` top to bottom against the page's height; pictures in `pr-frame/` and
`main-frame/`):
- 310 by 512, the Site's frame on a 360 by 640 phone (Site queue row "Small phone: the examples frame": game box
  310 by 364): 504.3 to 541.2, 8 of 37 px show. `main`: whole (pane 189.6 px against 148.7 px here).
- 325 by 534, the Site's frame on a 375 by 667 phone: 514.7 to 551.6. `main`: whole.
- 360 by 560 and 375 by 553, a phone with its browser bars showing: 539 to 575.9 and 544 to 580.9. `main`: whole.
- 820 by 860, a short upright tablet window: 840.4 to 877.3. `main`: whole.
- One more episode at 820 by 860 and 1000 by 1010: "Break my newest save" ends 27 px and 2 px under the page; that
  pane scrolls, so it can be reached. `main`: whole.
EXPECTED: the game is taller only where the pane still fits whole; on a shorter page it gives the height back, never
under today's 16 by 9.
FIX: bound the game's height by the room the pane needs, for example
`min(100vw * 25 / 36, 255px, max(100vw * 9 / 16, 100dvh - 148px - <the pane's whole height>))` (116 px from 720 px
wide; the panes measure 177 px and 152 px on a phone, 191 px and 224 px on the tablet), and add 310 by 512 and
360 by 560 to `core/pane-examples-upright-*`, which must fail at dbebdc3 for Change it live. Only the two `pane.ts`
files, `harness/cases/core/pane-examples-upright.ts` and the two `features.md` lines.

UNIT: `harness/cases/core/pane-examples-upright.ts`. TAG: Nit (N1). REQUIREMENT: criterion 2 names "English and
Spanish" at Normal and credits the case. REASON: the case's looks are English at Normal and Spanish at Bigger text 2
only, and its sizes leave out the device matrix's phone (375 by 667), the size the 255 px stop is for.
EVIDENCE: `looks` and `sizes` in the file; my probe shows Spanish at Normal and 375 by 667 hold. EXPECTED: the case
holds what the criterion says. FIX: add Spanish at Normal and 375 by 667, with I1's sizes. That file only.

UNIT: the comment in `examples/core/one-more-episode/pane.ts` ("250 px on a 360 px phone, as the step 10 mockup
draws it") and the queue row ("as the step 9 and step 10 mockups draw"). TAG: Nit (N2). REQUIREMENT: report honestly.
REASON: neither mockup draws 250 px. Step 10's phone gives the game all the height the pane and strip leave (a box of
about 330 px with a 16 by 9 picture inside, read from the builder's sheet and the mockup's styles); step 9's draws
about 190 px. 250 px is the owner's card. EXPECTED: the comment cites the card, not the mockup. FIX: reword both.

UNIT: One more episode's start spot in the Site's 310 px frame. TAG: Nit (N3). REASON: at 310 by 512 the square's
box still meets the stick's square box by 2 px (125.9 against 128); the round stick does not touch it.
EVIDENCE: `pr-frame/log.json`. EXPECTED and FIX: none here; one line for the Site's small-phone frame row.

UNIT: the "Your edition" pane sits under the strip. TAG: Pre-existing (P1). REQUIREMENT: owner card 19:28 UTC,
"Between the game and the strip". REASON: on `main` since step 10; this diff does not move it. The body's reason
holds: the shipped shell sets the strip `position:absolute;bottom:0` on the game's root and writes the box's
`bottom` inline on every resize (`openControlsBanner`, pinned package `dist/index.js` 11578 to 11590), so an example
could only move it by overriding the shell's own styles. EXPECTED: Framework row 10c-strip, then a pin bump. Note:
rows 10c-strip and 10-dq are on Framework's branch `claude/project-thread-s4blun` (draft #246), not on its `main`.

UNIT: the damaged-save question (answers side by side, "Saved <when>" inline). TAG: Pre-existing (P2). Framework row
10-dq holds both. The owner's card said the short box put the answers side by side; the builder measured that the
box height does not change it, and the row now says so.

UNIT: the menu at Bigger text 2. TAG: Pre-existing (P3). On a 360 or 375 px phone "Settings" / "Ajustes" is under
the card's fold and is scrolled to (the shell's card, Framework row 9-e (h)). Better than `main`, where "New game" is
cut too.

## For the owner (said once, blocks nothing)

- Change it live's game is now taller than its own step 9 mockup (about 190 px there), and its text shows five lines
  where that mockup draws seven. That follows from the card's 250 px.
- The step 10 mockup does not draw 250 px either: it pins the pane and the strip to the bottom and lets the game
  take the rest, so nothing is empty under the pane. Built, a 360 by 640 phone has about 100 px empty under "Break
  my newest save". The card's words were "about 250 px", so this is as approved; it is here so the owner knows what
  the card's "like both mockups" stood for.
