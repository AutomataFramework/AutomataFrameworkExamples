**a7ab04d PASS**

Task: the one review of Examples #103 (One more episode: "Your edition" pane between the game and the strip, upright).
Last commit judged: a7ab04d (fix for R1). Next: the builder cherry-picks this file, then ready and auto-merge.
Open decisions: none. Rechecked 2026-12-17 00:12 UTC (`date -u`).
Reviewer: Opus 5.5, medium (owner, 2026-12-16 23:46 UTC: "using opus for now"). Changed nothing but this file.

## Recheck at a7ab04d

Old line: `b5c22d9 FAIL: 1 important`. Read only the fix diff b5c22d9..a7ab04d (one commit, author and committer
McThayDT): `pane.ts` (`.capped` holds the box at 255 px), the upright case (320x568 added; room = padding + 1 + 24 only
where the box is 255), two `features.md` rows, one `owner-rules.md` line. CI at a7ab04d, watched to the end: gate,
ruken, checks, static, games, plan, commit-authors, rules, preview: all success.

- **R1 fixed.** Measured on the preview at a7ab04d (`m2.cjs`), break button's bottom to strip's top: 320x568 capped,
  box 255, 22 px (was 55). 360x560 / 570 / 580 capped at 255: 14 / 24 / 34 px. Every other size as before: 10 px on
  phones (360x640, 375x667, 390x844, 412x915, 360x600, 310x512), 24 px on the tablet (820x1180, 820x860).
- **R2 settled by the owner.** Card "Where should the spare room go on phones taller than the mockup?", answered
  2026-12-17 00:05 UTC with option 0, "The game grows into it", whose text reads "skipping the 260-279 px band that
  cuts Settings": that is the owner's written OK for the up-to-24 px over the padding in that band (read from the
  builder thread's card, not from a relay). Line added to `owner-rules.md`.
- **N1 settled by the owner.** Card "Should One more episode keep its how-to-play strip in full screen?": "Yes, like
  the other examples" (00:05 UTC). It is a Framework change and a later pin bump; this PR keeps today's behaviour, as
  the coordinator decided. Not a blocker here.
- **N2.** Check before ready that the body names the measured gaps and the owner's two answers.

## Recheck at b5c22d9

Old line: `faa17ba FAIL: 1 important`. Read only the fix diff faa17ba..b5c22d9 (one commit, author and committer
McThayDT): `pane.ts`, `harness/cases/core/pane-examples-upright.ts`, two `features.md` rows. CI at b5c22d9, every job
ended: gate, checks, games, ruken, static, plan, rules, commit-authors, preview: all success.

- **I1 fixed where the game can grow.** The game is now `flex:1 0 auto` with the old height as its `min-height`; the
  pane sizes to its content. Measured on the preview (`m2.cjs`), break button's bottom to strip's top: 10 px (the
  pane's padding) at 360x640, 375x667, 390x844, 412x915, 360x600, 310x512; 24 px at 820x1180 and 820x860. The menu in
  the taller box is whole and reads like board 1's tall game (`menu-390x844.png`). Landscape untouched (`min-height:0`).
- **R1. Important.** UNIT: `pane.ts` `fit` / `.capped`, and the case. REQUIREMENT: this fix's own bound ("only the
  pane's padding, and up to 30 px more"; the case's `room`) and I1. REASON: when capped, the game is held at
  `min(25/36 of the width, 255)`, so on a phone narrower than 360 the hold is lower and the gap grows past 30 px; the
  case has no width under 310 that lands in the band, so it does not see it. EVIDENCE: 320x568 (a small phone):
  `capped:true`, box 222 px, 55 px empty between "Break my newest save" and the strip (`menu-320x568.png`); the case's
  room there would be 41. EXPECTED: at most the padding plus 24 px. FIX: when capped, hold the box at 255 px (the
  highest height the shell's menu takes whole), not at 25 / 36 of the width; add 320x568 to the case's sizes (must fail
  at b5c22d9) and set `room` to padding + 1 + 24 when capped. Files: `pane.ts`, the case, its features row.
- **R2. For the owner (a mockup difference, so it needs their word).** Even after R1, a page whose game would land at
  256 to 279 px keeps up to 24 px of extra dark space over the strip (measured now: 19 px at 360x560, 29 at 360x570, 39
  at 360x580, each 5 px less once held at 255 instead of 250). It comes from the shell cutting Settings in that box height, not
  from this page. The rule says any difference blocks without an OK, so: one line in the body with the sizes and the
  owner's word on the coordinator's card, or a Framework row to stop the shell's menu cutting Settings at 256 to 279 px.
- **N1** (full screen drops the strip): coordinator chose to keep the strip in full screen via a later Framework change
  and pin bump; not this PR. **N2**: the body is to name the measured sizes; check the body before ready.

Everything below this section is round 1.

## What was read and run

- `REVIEW.md`, `docs/superpowers/features.md` and the review skill from `main` (166ccbe); the PR body, its acceptance
  criteria, `## Reaches` and the diff `main...faa17ba` (8 files: `pane.ts`, `main.ts`, two harness cases, two docs
  rows, the pin in `package.json` and the lockfile).
- Graphify (Examples index at 72eb5cc): One more episode's `openPage` has one caller, `one-more-episode/main.ts`
  (in `## Reaches`). Change it live's `openPage` is a separate function, untouched. No exported symbol is missed.
- CI at faa17ba, every job ended: gate, checks, games, static, ruken, plan, commit-authors, rules, preview: all
  success. No log to read.
- The play link (preview pr-103), Chromium, touch phone profile, measured from the page (scripts and pictures in
  project files `pane-examples-upright/review-103/`: `m.cjs`, `fs.cjs`, `edge.cjs`).
- The builder's sheets `pane-examples-upright/sheets/one-more-episode-beside-step-10-mockup.png` and
  `one-more-episode-full-screen.png`, board by board against step 10's board 1 (top row of the sheet).

## Acceptance criteria

- Order upright (top bar, game, pane, strip): held. At every size measured the strip starts at the pane's bottom and
  ends at the page's bottom, at 96 px (phone) / 64 px (tablet). Matches board 1's order.
- Change it live: untouched by the diff except its case's new strip check; the case covers it.
- Sideways and computer: the grid keeps the strip under the game column, pane beside; shown on the builder's sheet.
- Full screen: measured as the body says (see N1).
- "Pictures beside the approved board": done, but one difference has no owner OK (I1).

## Findings

**I1. Important.** UNIT: `examples/core/one-more-episode/pane.ts` (upright layout). REQUIREMENT: `REVIEW.md` standing
rule "a changed picture, shot beside its approved mockup board by board, differs only where the owner OK'd" (owner card
2026-12-16 18:22 UTC "Yes, always block"); owner rule 2026-12-09 05:32 UTC "avoid empty space in cards". REASON:
upright, the pane is `flex:1` and its buttons sit at its top, so an empty dark block opens between "Break my newest
save" and the strip; board 1 draws the strip straight under the break button, with no gap. The body names this as
"about 87 px at 360x640", which undersells it: the gap grows with the page's height.
EVIDENCE (break button's bottom to strip's top, measured on the preview):
`360x640: 99 px` · `375x667 (the device matrix phone): 121 px` · `390x844: 298 px` · `820x1180 (tablet): 293 px` ·
`360x560: 19 px` · `310x512: 12 px` · `320x568: 55 px`. Pictures `390x844.png` and `820x1180.png` show close to a
third of the screen empty. The owner's card OK'd the game's height ("about 250 px on a 360 px phone"), not an empty
block; on board 1 the game, not the pane, takes the spare height.
EXPECTED: the pictures match board 1 (pane hugs its buttons, strip right under), or the owner OKs the gap in words.
FIX (pick one, owner's call since both change what the board shows): (a) ask the owner with one card, showing
`390x844.png` beside board 1; or (b) close the gap in `pane.ts` only, e.g. let the game take the spare height where the
shell allows it (the tablet has no 255 px cap) and let the pane size to its content, so the strip follows it; then
add a check to `harness/cases/core/pane-examples-upright.ts` that the strip starts within the pane's padding of the
last button at 375x667, 390x844 and 820x1180 (must fail at faa17ba). Files: `pane.ts`, that case, its features row.

**N1. Nit (owner should see it; not a mockup difference).** UNIT: One more episode in full screen. REASON: the strip
now lives outside the game's root, and the shell's Full screen takes only the root, so in full screen the how-to-play
strip is gone. On `main` and in every other example it stays (measured: Wide world at 360x640 in full screen shows
its strip; One more episode's full screen element is `.game` and the strip is outside it; pictures
`fs-wide-world.png`, `fs-one-more-episode.png`). Step 10's mockup has no full-screen board, so the mockup rule does not
fire, and the body names it; but it is a change from what ships today that the owner has not seen. EXPECTED: put it
on the same card as I1. A fix, if wanted, is Framework's (full screen the strip's common parent), not this PR's.

**N2. Nit.** UNIT: PR body, "Differences seen". REASON: names the gap at one size only (87 px at 360x640). EXPECTED:
the measures above, so the owner judges the worst case (about 300 px at 390x844 and on the tablet).

**Pre-existing (seen, not from this change).** The damaged-save question's side-by-side answers (shell `Dialog`,
mockup check M3), circle stars, the stick's look, the Bigger text 2 menu fold in Spanish ("Juego", "Ajustes" cut
under the fold, the card scrolls): all named in #100's review. On a touch phone the "Tap to try" hint shows keyboard
keys ("Move ↑ ↓ Choose Enter") in both One more episode and Wide world: shell, not this PR.

## Edge cases

- Smallest phone (320x568, preview): pane 274-472, break 369-417, strip 472-568, all whole on the page. PASS.
- Slow or failed network (preview at 400 ms latency, 50 kB/s): loaded in 16.9 s, pane and strip placed as at full
  speed, no page error. PASS.
- Leaving mid-request (left to `about:blank` 1.5 s into a slow load, then came back): same layout, no page error. PASS.
- WebKit: not run. This container has no WebKit and no CI job here plays WebKit (queue row "Examples never run on
  WebKit"). Not judged; the verdict does not rest on it.

## CI at faa17ba

gate success · checks success · games success · static success · ruken success · plan success · commit-authors
success · rules success · preview success.
