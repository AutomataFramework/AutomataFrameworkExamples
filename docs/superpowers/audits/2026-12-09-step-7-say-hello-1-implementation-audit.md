Task: the one review of Examples #79 (step 7 Languages, the Say hello example; every example moved to preview 175).
Last commit judged: 698b59e. Next: the builder posts the verdict line and queues the merge; one recheck only if a fix lands.
Open decisions: none. Written 2026-12-09T17:22Z (`date -u`). Reviewer: Fable 5.2, medium. Changed nothing but this file.

# 698b59e PASS

Examples #79 at 698b59e2962a344199e064ce2fdd87eade4934b6, against Framework's spec
`docs/superpowers/specs/2026-12-09-step-7-languages-design.md`, criterion 15. Lane 2 (root `package.json`, the
lockfile, `harness/`). No Important finding. Five nits and two pre-existing notes, below.

Read from `main` (93a29e9): `REVIEW.md`, `docs/superpowers/features.md`, `docs/superpowers/owner-rules.md`. Read at
698b59e: the whole diff (28 files, +831 −49), the body and its `## Reaches`. Also read: the G17 critic's report
(`/mnt/project-files/audits-step-7-example/g17-critique.md`, MEETS at 698b59e) and the screens list
(`/mnt/project-files/screens-step-7-examples/README.md`).

## What ran (all at 698b59e, in a cloud container: Node 22, Chromium on SwiftShader, no graphics card)

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | the four `@automataframework/*` at 0.0.1-preview.175.sha-ba090cb |
| `pnpm lint` | clean |
| `bun check` | no type errors in 97 files |
| `pnpm test` | 208 pass, 0 fail (29 files) |
| `pnpm check:games` | "All good" for all seven examples, say-hello included |
| `pnpm build:games` | all seven build; each has the same `noto-sans-latin-BYSzYMf3.woff2`, and ja, zh, ko fonts and the four packs as files of their own |
| The 24 say-hello cases and the 21 controls strip cases, one at a time (`node harness/run.ts --case <id>`) | 45 of 45 |
| My own runs on the live preview `https://pr-79-automata-examples-preview.ruken-beta.workers.dev/say-hello/` | Edge cases and Measures, below |

Not run here: the rest of piece 1 (the other examples' own cases; the builder reports 95 of 98, the three `splat/*`
needing `pnpm build:splat`), WebKit (none in this container) and a real pad.

## CI at 698b59e (every job, read from GitHub after each had ended)

| Run | Job | Result |
|---|---|---|
| ci 48358694534 (`pull_request`) | plan, rules, commit-authors, static, checks, games, ruken, gate | success, all eight |
| preview 48358685699 | preview | success |
| ci 48358686199 (`pull_request`, started 2 s earlier) | plan, rules, commit-authors, static, checks, games, ruken | cancelled |
| ci 48358686199 | gate | failure |
| private-names 48358685432 and 48358695052, fork-guard 48358689187 (`pull_request_target`) | none started | startup_failure |

Not green, read: run 48358686199 was stopped by the workflow's own rule (`concurrency`, `cancel-in-progress` on pull
requests) when the second `pull_request` event for the same head started run 48358694534; its `gate` log shows every
input "cancelled" and `exit 1`, nothing else. The run that replaced it is green on the same commit. The three
`startup_failure` runs have no log and no job: the known fault already in `docs/superpowers/queue.md` (lane 3 row,
from #73's review); both checks pass on `main` and in the merge queue. P1 below.

## Criterion 15, line by line

| Part | Verdict | Evidence |
|---|---|---|
| On the stack: Koota entities with `position2D`, count in the store | PASS | `main.ts`: `world.spawn(walker, position2D, shape2D)`, `star`, `state.store.setKey('stars', …)`; 50 lines |
| Six languages, own words per language, `automata check` passes, no font and no pack | PASS | `automata.json` `languages`, `assets: []`; six `messages/*.json` with the same five names; `check:games` |
| Unit test fails on a letter outside the shell's letters file | PASS | `tests/examples/say-hello.test.ts` (`missingLetters`, with its own failing input) |
| README: machine-written words said, what it shows, how to add a language, patterns | PASS | `README.md`: "were written by a machine. No native speaker has checked them yet", "How a game adds a language", "Patterns" |
| Top bar, "Click to try", "Pick your language", menu with Play and Language, pause with Resume, Language, Main menu | PASS | my runs (keys and touch); screens files |
| HUD counts stars under the word, greeting in the language on, drawn by the HUD, no blank box | PASS | "スター 0 こんにちは！スターを集めよう。"; `document.fonts.check` in the cases |
| Each named harness case, on three sizes, each a feature-map row | PASS | 24 ids in `pieces.ts` and `features.md`; 24 of 24 here |
| Controls strip cases cover it, floating bar before the first tap | PASS | `controls-banner.ts` `floatingBarBeforeFirstTap`; 21 of 21 here, every example |
| Playable preview link | PASS | body's first link; preview job green |
| Every example on the new versions, cases run, changed pictures listed | PASS | root `package.json`; `framework-version.test.ts`; 45 pictures and the list in the project's `screens-step-7-examples/` |

Board 5's two differences (greeting as a HUD chip at the bottom, stars as circles) follow criterion 15's own words
("drawn by the HUD") and are named on the screens list for the owner's look at row 7-s. Not a finding.

## Reaches (Graphify, Examples index at 93a29e9, the branch's base)

- `waitReady` (now exported): called by `pressToTry` only at the base; the diff adds `controls-banner.ts`. Listed.
- `pressToTry` (changed): called by `openGame` and by `listenForStarts` in `harness/cases/core/music-and-sounds.ts`.
  The body says "`openGame` and the cases call"; the music-and-sounds cases ran in the builder's piece 1 run. Listed,
  in general words (nit N5).
- `controls-banner.ts` reads `smallExamples()` and makes three cases per example: all 21 ran here.
- New files have no callers beyond `harness/cases.ts` and `tests/feature-map.test.ts`, as the body says.

No changed test, golden or `verify` step was weakened: `controls-banner.ts` and `ready.ts` only gain checks and a
language-free way to find the cover; `tests/harness/examples.test.ts` gains one id.

## Edge cases (each by a run on the live preview, Chromium)

| Case | What ran | Evidence | Verdict |
|---|---|---|---|
| Leaving mid-request | Small phone: Español picked, page reloaded 1.5 s into the count | kept language "es" during, "en" after; menu title "Say hello"; no question | PASS |
| Failed network, fonts | Both `noto-sans-ja-*.woff2` aborted, 日本語 picked and kept | question and HUD in Japanese in the device's letters, no page error | PASS |
| Failed network, pack | `ja-*.js` aborted, 日本語 picked | question in English ("Keep 日本語? 10"), one warning "The menus' words in "ja" could not be fetched: they show in English instead."; count ran out, English back; Play still works | PASS |
| Slow network | ja pack and fonts held 4 s | question at once in English, in Japanese from 4 s on, count 10, 7, 4, then English back | PASS |
| Smallest phone | 360 by 640 upright and 640 by 360 sideways, by touch, English and Japanese | nothing wider or taller than the page; pause's three buttons end at 422 px (en) and 530 px (ja), above the strip at 544 px; "Main menu" tapped, "Leave the game?" came up | PASS |
| WebKit | Cannot run here, and the Examples repo runs no WebKit anywhere | Framework's ci run 48342523619 at ba090cb (the commit these packages were built from): `browser 1 of 10` to `browser 10 of 10` all success, which hold the shell's language journeys on its WebKit profile. This example itself on WebKit: assumed to pass, not tested | PASS for the shell; P2 |

## Measures (device matrix, in play, English then Japanese; boxes in page pixels)

| Size | Stars chip | Greeting chip (en / ja) | Pause button | Controls or chips that meet |
|---|---|---|---|---|
| Small phone 375 by 667 | 8-100 × 60-105 | 90-286 × 511-563 | 311-367 × 60-116 | none (see N1 for the stick) |
| Tablet 820 by 1180 | 8-100 × 60-105 | 295-526 / 263-557 × 1063-1108 | 756-812 × 60-116 | none |
| Computer 1440 by 900 | 11-128 × 63-119 | 572-868 / 531-909 × 768-824 | 1373-1429 × 63-119 | none |

Keys alone at the computer: Enter on the cover, arrows through the six languages to "Go on", Enter, menu "Play",
down to "Language English ›", Enter, down to "Español": every stop took the focus, and the ring is a 3 px blue line
round the row (`/tmp/review/shots/keys-language.png`, seen by eye; the ring is not drawn by `outline`).

## Findings

UNIT: `examples/core/say-hello/main.ts` (`somewhere`). TAG: Nit (N1). REQUIREMENT: none written; the drunk-grandma
test's "nothing that needs explaining". REASON: in a short box the greeting chip covers the bottom of the picture, so
a star can sit almost wholly under it. EVIDENCE: at 640 by 360 the picture is 132-508 × 52-264 and the chip
173-467 × 211-256, which is the game's y 270 to 347; stars are put at y 60 to 280 (radius 12), so a star with its
middle past 258 is partly under the chip and past 270 more than half; the critic's
`short568-11-play-japanese.png` shows one. The square can walk under it too. EXPECTED: every star in full view at the
Site's frame size. FIX: keep stars above the chip's band (for example `60 + random × (down − 140)`), `main.ts` only;
or the Framework HUD row already queued (HUD keeps off what matters). Queue row below.

UNIT: `public/screens/hud.json` on an upright small phone. TAG: Nit (N2), already queued by G17. REASON: at 375 by 667
the greeting chip (90-286 × 511-563) is drawn over the right of the touch stick's ring at rest. It takes no touch and
is not a control, so the standing rule on two controls does not apply, and no HUD place avoids it. FIX: the Framework
row in `queue.md`. The owner sees it on the screens page.

UNIT: `harness/cases/core/say-hello.ts` (`keepsFarLanguage`). TAG: Nit (N3). REASON: it presses "Main menu" and
"Leave" by their English names while `toMenu` was made language-free in 46b7e30; the case holds only while the
harness browser starts in English. FIX: the same `button.primary` or class way, when the file is next touched.

UNIT: `harness/cases/core/say-hello.ts` (`size = 32`). TAG: Nit (N4). REASON: the square's size is written in
`main.ts` and again in the case (DRY). FIX: read it from the entity's `shape2D`, when the file is next touched.

UNIT: the body's `## Reaches` and `features.md`. TAG: Nit (N5). REASON: `listenForStarts` is a named caller of
`pressToTry` and is covered only by "the cases"; some feature-map rows shorten their case's `check` words. Nothing
fails. FIX: name it next time; none here.

UNIT: `private-names.yml`, `fork-guard.yml`. TAG: Pre-existing (P1). REASON: neither starts on a pull request
(`startup_failure`, three runs at this head). Already a lane 3 row in `queue.md`. No new row.

UNIT: the Examples harness. TAG: Pre-existing (P2). REASON: no example is ever played on WebKit, in CI or locally;
every review leans on Framework's WebKit journeys. Queue row below.

## Queue rows (paste as they are)

- Say-hello: a star can sit under the greeting chip in a short box (640 by 360: chip over the game's y 270 to 347,
  stars placed to y 280). Fix: place stars above the chip's band in `examples/core/say-hello/main.ts`, and a case at
  640 by 360 that reads every star's box clear of the HUD's | 1 | nothing | waiting
- Examples never run on WebKit: add a WebKit profile to one harness piece (or one case per example), so each review's
  WebKit line is a run and not Framework's | 2 (`harness/`) | nothing | waiting

## Pictures

The critic's in `/mnt/project-files/audits-step-7-example/` (looked at: phone and short568 play in Japanese, phone
pause in Japanese). Mine in `/tmp/review/shots/` (not kept): play in Japanese at five sizes, the failed font and
failed pack screens, the keyboard ring, pause on the upright phone in English and Japanese.
