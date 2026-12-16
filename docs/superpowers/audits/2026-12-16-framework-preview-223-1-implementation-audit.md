**d0a588f PASS**

Task: the one review of Examples #98 (the examples move to framework preview 223; step 10c design round I1).
Last commit judged: d0a588f. Next: the builder cherry-picks this file and queues the merge; one recheck only if a fix lands.
Open decisions: none. Written 2026-12-16T18:50Z (`date -u`). Reviewer: Fable 5.2, medium. Changed nothing but this file.

Examples #98 at d0a588fff752039ebd78e3dc09e678ad294a30e7, against its own acceptance criteria (short path). Lane 2
(root `package.json`). No Important finding, no nit. One pre-existing note for Framework's row 6-p.

Read from `main` (13a6713): `REVIEW.md`, `docs/superpowers/features.md`. Read at d0a588f: the whole diff (3 files),
the body, its `## Reaches`, and the three commits (author and committer McThayDT, a `Checked:` line each, no trailer).
Read in Framework: the diff `2197256..1be9107`. The head moved twice while I worked (e522422, ad0e823, d0a588f);
ad0e823 only removes the live-state file and d0a588f only adds three lines to a flaky record, so what ran at ad0e823
below stands for d0a588f: the built games are the same bytes.

## The diff

- `package.json`: the four `@automataframework/*` lines go from `0.0.1-preview.221.sha-2197256` to
  `0.0.1-preview.223.sha-1be9107`. Nothing else.
- `pnpm-lock.yaml`: the same four and their integrity lines. No other package moves, none is added. The shell's
  integrity line matches what npm serves for that version, and npm's `preview` tag is that version (`npm view`,
  `sha512-0rIbOxcw...`). `pnpm install --frozen-lockfile` here took the lockfile as it is.
- Framework `2197256..1be9107` under `packages/`: `Popups.svelte` (+5 −3: `waits` no longer asks for the side place,
  and the things kept clear are `.touch .pad, .hud .chip`) and two journey specs. The rest is docs. As the body says.
- `docs/superpowers/flaky/2026-12-15-star-saves-first-star-under-square.md`: one more sighting, as it happened.

## Criteria

| Criterion | Result | Evidence |
|---|---|---|
| The four packages pinned at preview 223; lockfile updated | PASS | The diff; `npm view`; the frozen install |
| Wide world in the Site's sideways frame (590 by 360): the old pin shows the pop-up over "Stars", the new pin waits in play and shows whole on pause | PASS | The builder's script, run again by me: main's preview shows at 74,95 to 516,149 meeting "Stars"; this preview waits there and shows at 74,198 to 516,252 on pause, meeting nothing. Spanish, Bigger 2, friendly letters: waits, then whole on pause |
| The examples' harness cases run on the new pin | PASS | My own run at ad0e823, once: 196 of 197 in piece 1 (below). The one failure is the known flake, recorded, not run again |
| The playable preview link | PASS | Line 4 of the body; the link plays (the runs below used it) |

## Reaches

Graphify (Examples, index at 72eb5cc, older than `main`'s 13a6713; neither file of the diff is code it holds): the diff
changes no exported symbol. No example calls the pop-ups: the shell raises the "may run slowly" note itself. In this
repo the pop-ups are read only by the harness (`harness/screen.ts` and six case files, which close or look past the
note); all of them ran in piece 1. The body says "every example" and "play in every example where a pop-up shows";
nothing is left out.

## What ran

| Check | Result |
|---|---|
| `pnpm build:games` at ad0e823 | 11 of 11 built |
| The pop-up in play and on pause, every example, local build at ad0e823 (`matrix.cjs`, 88 runs: 11 examples, the 212 px box at 640 by 360 and the upright small phone at 360 by 640, touch, English and Spanish, Normal and Bigger text 2 with the friendly letters) | In all 88 a shown pop-up meets no HUD chip, Pause or touch control and is whole in the game's box; in 17 it waits in play; in all 88 it shows whole on pause. No console error |
| The same 88 on `main`'s preview (pin 221) | 9 cover the HUD in play: Change it live and One more episode in the box at Normal (English and Spanish), Say hello in the box (Bigger 2, and Spanish at Normal), Wide world in the box at Bigger 2. Each of the 9 waits on the new pin; the other 79 are the same on both pins, state and pixels (`compare.cjs`; 8 already waited on the old pin) |
| `node harness/run.ts --piece 1` at ad0e823, once (Chromium on SwiftShader, `build:splat` first) | 196 of 197. Failed: `core/star-saves-then-comes-back-phone`, "A new game wrote the Autosave before any star", the flake in `flaky/2026-12-15-star-saves-first-star-under-square.md` (queue row "A new game never starts on a star"). Not run again |
| CI, every job at d0a588f | Run 49874501499: `plan`, `rules`, `commit-authors`, `checks`, `static`, `games`, `ruken`, `gate` all success. Run 49874494158: `preview` success. Run 49874494232, a first attempt started 2 s earlier for the same commit and event, ended cancelled; its `gate` reads failure only because every job it waits on was cancelled (its log: "plan: cancelled ... checks: cancelled", exit 1). The same pair of runs happened at ad0e823. No failed job was run again |

Five of the eleven examples are English only (`languages: ["en"]`: Move with anything, Music and sounds, Open a
window, Save and come back, Settings for everyone), so their Spanish runs repeat the English ones: 68 different looks
in the 88. CI's `games` job does not play the cases on a pull request (it checks and tests); the cases ran here.

Evidence: project files `step-10c-slice-end/i1-pin-review/` (`pr-local/`, `main-preview/`, `site-frame-pr/`,
`site-frame-main/`, `edges/`, `edges-main/`, each with its pictures; `log.jsonl` in the first two; the scripts).

## Edge cases

- Leaving mid-request: PASS. The diff adds no request. A reload in the middle of the wait (Wide world, the box,
  Bigger 2, on this preview): the game comes back and plays, no error; see P1 for what the note does then.
- Slow or failed network: PASS. On this preview at 1.6 Mbit/s with 400 ms of delay the game reached play in 11 s and
  the pop-up waited; with the network then gone, pause showed it whole (33,178 to 607,249) and Resume held it again.
- The smallest phone: PASS. 360 by 640 in 44 of the runs above, and the phone profile in piece 1.
- WebKit: not run here (the container has none) and no CI job plays an example on WebKit (queue row, #79 review P2).
  The shell's change ran on WebKit in Framework's CI at 42d7476, #243's head (run 49854545836, all green, with the four
  "10c-d I1" cases in `small-screens.spec.ts`).

## Standing rules

A changed picture: a pop-up that waits is #243's, judged in its own review ("42d7476 PASS") and due in the design
round's last look and on step 10c's screens page for the owner. No two controls overlap in the 88 runs. No copy, input
or journey changed in this repo; the feature map is untouched and its test is green in CI. No private name in the
diff. Four flaky records are open, under the cap of five.

## Findings

UNIT: the "may run slowly" note (Framework shell, `features/start/start.ts` lines 561 to 563). TAG: Pre-existing (P1).
REQUIREMENT: #243's own promise, "waits for the next screen". REASON: the note is marked as said (`gpuNoted`) when it
is raised, not when it is seen, so a player who reloads or leaves while it waits never reads it. EVIDENCE:
`edges.cjs` on this preview: before the reload the pop-up waits; after it, in play and on pause, there is none. On
`main`'s preview the same reload also drops it, but there it had been on screen first. EXPECTED: a note that waited
unseen is said again next time. FIX: none here; one line for Framework's row 6-p, which rebuilds this note as a modal
the player closes (mark it said when it is closed). Only `start.ts` and its journey.
