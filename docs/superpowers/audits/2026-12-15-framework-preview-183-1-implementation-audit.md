Task: the one review of Examples #82 (the examples move to framework preview 183; step 7 design round finding F2).
Last commit judged: 63ab3d9. Next: the builder posts the verdict line and queues the merge; one recheck only if a fix lands.
Open decisions: none. Written 2026-12-15T11:43Z (`date -u`). Reviewer: Fable 5.2, medium. Changed nothing but this file.

# 63ab3d9 PASS

Examples #82 at 63ab3d94203f1b519f222cf51b845dfa439fc237, against its own acceptance criteria (short path). Lane 2
(root `package.json`). No Important finding. Three nits and four pre-existing notes, below.

Read from `main` (7591492): `REVIEW.md`, `docs/superpowers/features.md`. Read at 63ab3d9: the whole diff (2 files,
+49 −28), the body, its `## Reaches`, and the commit (author and committer McThayDT, a `Checked:` line, no trailer).
Read in Framework: `git log ba090cb..b52a409` and the packages' diff between the two previews.

## The diff

- `package.json`: the four `@automataframework/*` lines go from `0.0.1-preview.175.sha-ba090cb` to
  `0.0.1-preview.183.sha-b52a409`. Nothing else.
- `pnpm-lock.yaml`: the same four, their integrity lines, and three new entries: `mediabunny@1.66.4` (a dependency
  of the shell, `packages/shell/package.json` at b52a409) with `@types/dom-mediacapture-transform@0.1.12` and
  `@types/dom-webcodecs@0.1.13`, which mediabunny asks for. No other package moves. The Ruken spike stays on
  preview 16 (`tests/examples/framework-version.test.ts` passes).
- b52a409 is Framework's merge of #202, and #198 (4cc906a) is behind it: the preview carries both, as the body says.

## Criteria

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Both files name preview 183 for all four; the only other lock change is mediabunny and its two type packages | PASS | the diff, read whole |
| 2 | install, lint, `bun check`, `pnpm test` (208), `pnpm build:games` (7) pass | PASS | run again here, below |
| 3 | This pull request's CI is green | PASS | every job, below |
| 4 | Sideways phone (640x360, box 212 tall): the whole Keep question with both answers, en, es, ja | PASS | measured, below |

## What ran (all at 63ab3d9, in a cloud container: Node 22, Chromium on SwiftShader, no graphics card)

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | the four `@automataframework/*` at 0.0.1-preview.183.sha-b52a409 |
| `pnpm lint` | clean |
| `bun check` | no type errors in 97 files |
| `pnpm test` | 208 pass, 0 fail (29 files) |
| `pnpm build:games` | all seven build |
| `pnpm harness --piece 1` (every core journey on the feature map, and the splat spike) | 94 of 95 core cases; the one failure is P1, below. The three `splat/*` failed only because I had not run `pnpm build:splat`; they import none of the moved packages, and `splat/shows-on-phone` passed once built |
| `core/star-saves-then-comes-back-phone` 13 more times at 63ab3d9, 24 times at `main` (a count, not a retry to green) | 12 of 13 here, 24 of 24 on `main`; cause found, P1 |
| The Keep question, measured (`keep.cjs`) on `main`'s build and on this one | below |
| Slow network, failed network, a reload mid-load (`edges.cjs`) | Edge cases, below |

Scripts and pictures: `/mnt/project-files/step-7-slice-end/review-82/` (`keep.cjs`, `edges.cjs`, `autosave.cjs`,
`repeat.cjs`, `shots/`).

Not run here: WebKit (none in this container), a real phone, a real pad, and the live preview link (the same
commit's build was measured locally instead).

## CI at 63ab3d9 (every run, read from GitHub after each had ended)

| Run | Job | Result |
|---|---|---|
| ci 49527375724 (`pull_request`) | plan, rules, commit-authors, static, checks, games, ruken, gate | success, all eight |
| preview 49527375929 | preview | success |
| private-names 49527377839, fork-guard 49527375570 (`pull_request_target`) | none started | startup_failure (P4, as on every pull request since #73) |

## The Keep question, measured (criterion 4)

Say hello's built page at 640x360 (Pixel 5 sideways), game box 640x212 in both builds. Each part of the question
(title, count, line, both answers) is checked against the box and every clipping parent; an answer under 44 px tall
or two answers overlapping would also fail. The container's own "no graphics card" notice was closed first (P2).

| Question in | Look | `main` (preview 175) | 63ab3d9 (preview 183) |
|---|---|---|---|
| English | Normal | answers cut (201-261 in 191-252) | whole |
| English | Bigger text 2 | answers cut | whole |
| English | Dyslexia letters | answers cut | whole |
| Español | Normal | whole | whole |
| Español | Bigger text 2 | answers cut | whole |
| Español | Dyslexia letters | whole | whole |
| 日本語 | Normal | answers cut (215-274 in 205-252) | whole |
| 日本語 | Bigger text 2 | answers cut | whole |
| 日本語 | Dyslexia letters | answers cut | whole |

7 of 9 cut before, 0 of 9 after. Both answers show, side by side, 44 px or taller, with no overlap. The check fails
by itself on `main` and passes here.

## Reaches, checked

No exported symbol of this repo changes. Graphify indexes this repo, but a version line has no symbol to ask about,
so the importers were found by text: each example's `main.ts` and `vite.config.ts` (seven examples),
`harness/cases/core/say-hello.ts`, `tests/examples/say-hello.test.ts` and `tests/examples/framework-version.test.ts`.
The body's "every example under `examples/core/`" covers them. The framework's public surface only grows between the
two previews (`slowMotion`, `takeSlowMotion`, `restoreState`, `recordRound`, `seekRound`, `takeSounds`, two types,
and `replay()` and `speed()` on the page's test handle); nothing an example imports is removed, and the typecheck
agrees.

## Edge cases

- Leaving mid-request: PASS. Small phone (375x667), the Japanese pack and fonts held 3 s, 日本語 picked, the page
  loaded again 300 ms later: the menu comes back in English, `language` kept as `en`, no page error (`edges.cjs`).
- Slow network: PASS. The same files 2.5 s late: the question shows at once, in English words ("Keep 日本語?") until
  the pack arrives; no page error.
- Failed network: PASS. The same files fail: the question still shows in English words with both answers and its
  count running, the game does not stop, no page error.
- The smallest phone: PASS. 28 of the 29 phone-profile core cases passed (375x667); the other is P1. The sideways
  phone was measured above.
- WebKit: not run here (the container has none) and this repo's CI has no WebKit job (queued in #80). The shell's own
  journeys ran on WebKit (the tablet and `phone-webkit` profiles) in Framework's CI at b52a409, jobs `browser 1 of 10`
  to `browser 10 of 10`, all success. PASS on that evidence; assumed to pass in the examples, not tested.

## Findings

No Important finding.

UNIT: the pull request body, `## Reaches`. TAG: Nit. REQUIREMENT: `REVIEW.md` Order 2 (the tests listed ran).
REASON: "The browser journeys in CI cover them" is not so: CI's `ruken` job plays only the Ruken piece, and no job
plays the core cases. EVIDENCE: `.github/workflows/ci.yml` at 63ab3d9; the commit's `Checked:` line names no harness
run. EXPECTED: the body says who played them. FIX: reword the sentence to "The core journeys do not run in CI; the
reviewer played piece 1 at 63ab3d9 (94 of 95, audit)". The body only.

UNIT: the pull request body, first paragraph. TAG: Nit. REQUIREMENT: report honestly. REASON: preview 183 carries more
than #198 and #202: also Framework #193 (step 8, record and replay, where mediabunny comes from), #194, #195, #196,
#199 and #200. EVIDENCE: `git log --merges --first-parent ba090cb..b52a409`. EXPECTED: the body names what arrives.
FIX: one sentence in the body. No example has a `watch-replay` button, so no round is kept and no replay shows.

UNIT: every example's built page. TAG: Nit. REQUIREMENT: none broken; a note. REASON: each example's main script
grows from about 634 kB to about 672 kB, and a new 241 kB `encode` chunk (video saving) is built beside it, loaded
only when asked for. EVIDENCE: `pnpm build:games` on `main` and here. EXPECTED: nothing now. FIX: none; weigh it
when load budgets are set.

UNIT: `harness/cases/core/save-and-come-back.ts` and `examples/core/save-and-come-back/main.ts`. TAG: Pre-existing
(P1). REQUIREMENT: `build`, flaky tests. REASON: `core/star-saves-then-comes-back-phone` failed once in the full run
and once in 13 more with "A new game wrote the Autosave before any star". Cause: randomness. The first star's place
comes from the new game's seed, and about one new game in 20 puts it under the square, which catches it on tick 1
and saves. EVIDENCE: `autosave.cjs`: 2 of 40 new games here and 4 of 80 on `main` wrote the Autosave at tick 1 with
`stars` 1 and the square still at 40,164. Not caused by this change. EXPECTED: a new game never starts on a star.
FIX: its own record in `docs/superpowers/flaky/`, then keep the first star clear of the square in `somewhere`
(`main.ts`), with a test; those two files and the record only. The sibling save cases share the risk.

UNIT: Framework, the shell's question card. TAG: Pre-existing (P2). REQUIREMENT: `REVIEW.md`, no two controls
overlap; Framework #202's criterion. REASON: with a notice showing (here the "no graphics card" one), the Keep
question in the 212 px box is squeezed and its answers are cut, at Normal in Japanese and at Bigger text 2 in English
and Spanish. EVIDENCE: `keep.cjs` before the notice was closed: 5 of 9 cut on preview 183. A phone with a graphics
card shows no such notice, so criterion 4 stands. EXPECTED: a notice never takes room from a question. FIX: a
Framework queue row; the shell's dialog and popups only.

UNIT: other examples' shell screens. TAG: Pre-existing (P3). REQUIREMENT: `REVIEW.md`, a changed picture has the
owner's approval. REASON: #193 to #196 change shared shell parts (lists that fold, the controls screen, the HUD), so
screens of the other six examples may look different on preview 183. Not measured here; every journey still passes.
EXPECTED: the step 7 last look and step 8's screens page show them. FIX: none in this pull request.

UNIT: `private-names` and `fork-guard` workflows. TAG: Pre-existing (P4). REASON: neither starts on a pull request
(`startup_failure`), as noted since #73 and already queued. FIX: its queue row.

## Verdict

`63ab3d9 PASS`. The change is the version move it says it is, every check that can run here passes, CI is green, and
the Keep question is whole on a sideways phone in all three languages. The two body nits are worth fixing before the
merge since they cost one body edit; neither blocks.
