**3f79d8f PASS**

Task: the one review of Examples #86 (the examples move to framework preview 199; step 8's last Examples notes).
Last commit judged: 3f79d8f. Next: the builder cherry-picks this file and queues the merge; one recheck only if a fix lands.
Open decisions: none. Written 2026-12-16T01:31Z (`date -u`). Reviewer: Fable 5.2, medium. Changed nothing but this file.

Examples #86 at 3f79d8f57095b2d1b7840742e2084846910ac29a, against its own acceptance criteria (short path). Lane 2
(root `package.json`). No Important finding, no nit. Two pre-existing notes, both already queued.

Read from `main` (46159d6): `REVIEW.md`, `docs/superpowers/features.md`. Read at 3f79d8f: the whole diff (4 files,
+33 −29), the body, its `## Reaches`, and the commit (author and committer McThayDT, a `Checked:` line, no trailer).
Read in Framework: the packages' diff `df54e57..226c948` and the step 8 design round audit.

## The diff

- `package.json`: the four `@automataframework/*` lines go from `0.0.1-preview.187.sha-df54e57` to
  `0.0.1-preview.199.sha-226c948`. Nothing else.
- `pnpm-lock.yaml`: the same four and their integrity lines. No other package moves, none is added. The shell's
  integrity line matches what npm serves for that version (`npm view`, `sha512-FyWTyXAd...`). The Ruken spike stays on
  preview 16 (`tests/examples/framework-version.test.ts` passes).
- Framework `df54e57..226c948` under `packages/`: `ControlsBanner.svelte` (+8), `debug.ts` (+5), `replay.css` (+24),
  three journey specs and `packages/tools/tests/lib/run-within.ts`. As the body says; nothing else rides along.
- `queue.md`: one new row (design round N5 with #85 review N2) and one row grown (N6). Both match their sources:
  Framework `audits/2026-12-15-step-8-record-and-replay-design-round.md` lines 116 and 118, and
  `audits/2026-12-15-record-and-replay-flag-1-implementation-audit.md` N2.
- The flaky record: the "Stars 2" sighting, word for word what #85's audit P1 saw.

## Criteria

| Criterion | Result | Evidence |
|---|---|---|
| The four packages pinned at `0.0.1-preview.199.sha-226c948`; lockfile matches | PASS | The diff; `pnpm install --frozen-lockfile` here took the lockfile as it is and installed the four at that version |
| Every example's harness cases pass on the new pin | PASS | `node harness/run.ts --piece 1` here, once: 122 of 122 (Chromium on SwiftShader, `build:games` and `build:splat` first) |
| Queue rows for N5 with #85 N2, and N6 folded into the top bar name row | PASS | The diff, read against both audits |
| The "Stars 2" sighting in the flaky record | PASS | The diff |
| The playable preview link | PASS | Line 4 of the body; https://pr-86-automata-examples-preview.ruken-beta.workers.dev/record-and-replay/ played at five sizes, below |

## Reaches

Graphify (Examples, index at 46159d6, the base): the diff changes no exported symbol; `package.json`'s
`@automataframework/shell` node is what every example and every harness case stands on, and the cases that read the
shell's changed parts are `harness/cases/core/controls-banner.ts` (the strip, every small example, three sizes) and
`harness/cases/core/record-and-replay.ts`. The body says "every example"; nothing left out. All of them ran in piece 1.

## What ran (all at 3f79d8f)

| Check | Result |
|---|---|
| `node harness/run.ts --piece 1`, once | 122 of 122. The known star-saves flake did not show this run |
| `bun test` | 218 pass, 0 fail |
| `pnpm lint`, `bun check` | Clean; no type errors in 102 files |
| The preview's Record and replay, driven to the replay (`/mnt/project-files/step-8-slice-end/review-86/`, 16 runs: 360 by 640, 640 by 360 by touch and by mouse, 810 by 1080, 1280 by 720; English and Spanish; Normal and Bigger 2 on the three small ones) | Every round won. The saved sign: `white-space: normal`, inside the shell in all 16, on 1 to 3 lines, never cut, meeting no button, chip or the replay bar (Spanish, Bigger 2, 640 by 360: three lines, 193,67 to 447,187, clear). The strip at 640 by 360: touch one hint, pad four on one row, keys four on two rows, none cut and none under Next, English and Spanish. No console error in any run. So #218's two shell fixes are in the examples |
| CI, every job at 3f79d8f | `plan`, `rules`, `commit-authors`, `checks`, `static`, `games`, `ruken`, `gate`, `preview`: all success (runs 49689266495 and 49689266476) |

## Edge cases

- Leaving mid-request: PASS, nothing to leave. The diff adds no request; the three shell changes are styles, wrapping
  and where a press lands. The replay was opened and a picture saved in all 16 preview runs with no error.
- Slow or failed network: PASS for this change, for the same reason; the preview loaded and played over the real
  network 16 times.
- The smallest phone: PASS. 360 by 640 on the preview (sign whole, touch slide whole) and the phone profile in piece 1.
- WebKit: not run here (the container has none) and no CI job plays an example on WebKit (queue row, #79 review P2).
  The shell's three changes ran on WebKit in Framework's CI at 226c948: `browser 1 of 10` to `browser 10 of 10` and
  `browser-all`, all success, with #218's new cases in `controls-banner.spec.ts`, `debug-window.spec.ts` and
  `save-replay.spec.ts`.

## Standing rules

A changed picture: the wrapped sign and strip are #218's, judged in the design round's last look ("226c948 PASS");
the step 8 screens page shows them to the owner from this preview. No control overlaps at the sizes measured, but for
P1 below. No copy, input or journey changed in this repo; the feature map is untouched and its test is green in CI.
No private name in the diff.

## Findings

UNIT: the controls strip on a 360 px wide stage (Framework shell). TAG: Pre-existing (P1). REASON: with a pad or keys
the strip is too short for its rows. EVIDENCE: on the preview at 360 by 640, keys slide: "Speed" and "Close Esc" out
of the line's box (English), "Velocidad" and "Cerrar Esc" (Spanish); pad slide in Spanish: "Cerrar B". The touch
slide, the one a phone shows, is whole. This is the design round's N9, in Framework's row 8-e. FIX: none here.

UNIT: the gates chip beside "Save the video", phone, Spanish, Bigger 2 (Framework shell). TAG: Pre-existing (P2).
REASON: the chip "Puertas 0 / 3" ends where the video button begins. EVIDENCE: `sign-phone-es-text2-picture.png`.
This is the design round's N3, which its last look left standing. FIX: none here.
