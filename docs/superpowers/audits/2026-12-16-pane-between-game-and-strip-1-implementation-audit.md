**faa17ba FAIL: 1 important**

Task: the one review of Examples #103 (One more episode: "Your edition" pane between the game and the strip, upright).
Last commit judged: faa17ba (PR head). Next: the builder gets the owner's word on I1 or closes the gap; I recheck.
Open decisions: the owner's, on I1 and on N1 (one card can carry both). Written 2026-12-16 23:49 UTC (`date -u`).
Reviewer: Opus 5.5, medium (owner, 2026-12-16 23:46 UTC: "using opus for now"). Changed nothing but this file.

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
