Current task: review Examples #57 (config, screens and content folders), round 1.
Last commit: 85d2ae5 examined (2026-12-02 13:44 UTC).
Next step: the builder fixes finding 1; this reviewer rechecks only that fix.
Open decisions: none for the owner. One note for the coordinator (REVIEW.md wording, finding 3).

# Examples #57, round 1: 85d2ae5 FAIL: 1 important

Reviewer: Fable 5.2, medium. Lane 2. `REVIEW.md` read from `main` (b30b0a0). Graphify: Examples index at c013779.
The review began at 03d315b; the builder then pushed 85d2ae5 (the layout test only), and everything below was run
again or read at 85d2ae5.

## What ran, at 85d2ae5

| Check | Result |
| --- | --- |
| `pnpm test` | 181 pass, 0 fail |
| `pnpm lint` | clean |
| `bun check` | no type errors in 78 files |
| `node scripts/check-content-license.ts` | "All 204 files are fine" |
| CI on 85d2ae5 | all 11 check runs green (gate, ruken, static, checks, games, plan, commit-authors, rules, preview, private-names, fork-guard) |
| Live preview walk | 4 examples at 3 sizes, all play (below) |

Not run here: the harness pieces and `pnpm check:games` (CI's `games` and `ruken` jobs ran them, green).

## Criteria

1. Layout: PASS. All three manifests list `controls` and `page` under `config/` and `screen`, `flow`, `hud` under
   `screens/`. The moves are pure renames (100% similarity). No tracked file is left at the old paths, and no code,
   harness, CI or preview script still names `screens/page.json` or `screens/controls.json`.
2. What counts as content: PASS as written; see finding 1 for what it does not cover.
3. Licence check on the tree: PASS.
4. Every example plays: PASS (walk below; CI `games` green).
5. CI green and the preview plays: PASS.

## Reaches

Graphify agrees with the body: `isContent` is called by `findProblems`, `contentFiles` and its test; `contentFiles`
by `main` in `check-ruken-built.ts` and its test. No caller is left out. The tests listed ran.

## The licence check

A script compared the rule on `main` with the rule here over every tracked file: the tree holds no content file
under either rule, and no file changed sides. So nothing the owner has in the repo today lost its protection. The
only notice is `games/CONTENT-LICENSE.md`, and `games/` holds nothing else.

Probes of made-up paths show what changed for files that may arrive later (old rule, new rule):

| Path | main | #57 |
| --- | --- | --- |
| `examples/core/x/public/content/hero.png`, `song.ogg`, `font.woff2`, `sprite.webp`, `hero.PNG` | content | content |
| `games/2d/story/chapter-1.json`, `games/2d/Story/chapter-1.json` | content | content |
| `examples/core/x/public/content/art.tiff`, `voice.aiff`, `shot.jxl`, `atlas.ktx` | content | **not content** |
| `ruken/test-game/story/a.json`, `spikes/ruken-test-game/public/story/a.json` | content | **not content** |
| `Games/2d/story/chapter-1.json` (capital G) | content | **not content** |

## The live preview, played

https://pr-57-automata-examples-preview.ruken-beta.workers.dev, Chromium, the three harness profiles (phone 375 by
667, tablet 820 by 1180, computer 1440 by 900). Every request answered 200, including `config/page.json` and
`config/controls.json`; no page error, no console error. No example showed the flashing-lights warning. Phone and
tablet first show "Turn your screen sideways"; "Play upright anyway" was tapped.

| Example | Size | About 0.5 s | About 3.5 s | Result |
| --- | --- | --- | --- | --- |
| Open a window | phone | Seconds 1 | Seconds 4 | PASS |
| Open a window | tablet | Seconds 1 | Seconds 4 | PASS |
| Open a window | computer | Seconds 0 | Seconds 4 | PASS |
| Page around the game | phone | Seconds played 0 | Seconds played 3 | PASS |
| Page around the game | tablet | Seconds played 0 | Seconds played 3 | PASS |
| Page around the game | computer | Seconds played 0 | Seconds played 3 | PASS |
| Move with anything | phone | Colour changes 0 | Colour changes 1, square at the right edge, red | PASS |
| Move with anything | tablet | Colour changes 0 | Colour changes 1 | PASS |
| Move with anything | computer | Colour changes 0, yellow square centre | Colour changes 1, red square at the right edge | PASS |
| Splat | all three | picture A | a different picture (it moves) | PASS |

Move with anything: the right arrow was held 1.2 s and Space pressed once between the two looks. Then Escape, then
Controls: it lists "Move" and "Change colour" at all three sizes, so `config/controls.json` is read. Page around the
game went language, menu, New game. The pictures were looked at and are not kept (scratchpad only).

## Findings

### 1. Art with an ending the list does not know is no longer caught outside `games/`

- UNIT: `scripts/check-content-license.ts` (`isContent`, `CONTENT_ENDINGS`).
- TAG: Important.
- REQUIREMENT: the brief ("art dropped into an example still fails"; "pictures, sound, music, video, models and
  fonts still count by their ending in every folder"), the check's own purpose (a picture in the wrong folder must
  not quietly become MIT), and the coordinator's ask that the narrowing leaves no loophole.
- REASON: on `main` the folder's name was the safety net for any ending the list misses. Outside `games/` that net
  is gone, and `content/` is now exactly where an example's pictures and sounds will be put.
- EVIDENCE: `isContent('examples/core/x/public/content/art.tiff')`, `.../voice.aiff`, `.../shot.jxl` and
  `.../atlas.ktx` are true on `main` and false at 85d2ae5. The same holds for splat files (`.ply`, `.splat`, `.spz`),
  which the splat spike in this repo is built to show. `Games/2d/story/a.json` also passes, since the new prefix
  test is case-sensitive while the folder names are compared in lower case.
- EXPECTED: art, sound, video, models and fonts fail without a notice in every folder, whatever common ending they
  carry.
- FIX: add the missing common endings to `CONTENT_ENDINGS` (at least `tif`, `tiff`, `heic`, `heif`, `jxl`, `apng`,
  `dds`, `ktx`, `basis`, `aif`, `aiff`, `wma`, `m4v`, `avi`, `mkv`, `eot`, `ply`, `splat`, `spz`, `ksplat`, `usdz`,
  `dae`, `stl`), compare the `games/` prefix in lower case, and add a failing-first test for both. Files:
  `scripts/check-content-license.ts`, `tests/scripts/check-content-license.test.ts`. Nothing else.

### 2. Written story is protected only inside `games/`

- UNIT: `scripts/check-content-license.ts`.
- TAG: Nit (by design; said once).
- REASON: a `story/` or `content/` folder of words outside `games/` (for instance under `ruken/` or `spikes/`) is
  now MIT with no warning. No ending can tell the owner's story from an example's level file, so this is the price
  of letting examples have `content/`. It is safe while the owner's writing only ever goes in `games/`, which the
  new owner-rules line and the check's comments say. No change asked.

### 3. `REVIEW.md` still says "Every content folder carries its `CONTENT-LICENSE.md`"

- UNIT: `REVIEW.md` line 24 (not in this diff).
- TAG: Nit, for the coordinator.
- REASON: an example's `public/content/` folder is now MIT data with no notice, so the line reads wrong the day the
  first example gets one. It should say "every folder of the owner's content". A rules change needs the owner's yes,
  so it is not for this pull request.

### 4. A stale comment

- UNIT: `spikes/ruken-test-game/vite.config.ts` line 2.
- TAG: Nit.
- REASON: it says built scripts go in `files/` because the licence check reads `assets/` as art. That is no longer
  true outside `games/`.

### 5. The layout test judges only files the manifest lists

- UNIT: `tests/examples/layout.test.ts`.
- TAG: Nit.
- REASON: a file sitting in `public/screens/` that `automata.json` does not list is not seen, and a path such as
  `config/../screens/x.json` passes. Fine for today's examples; the framework's `automata check` is the better
  home for the full rule.

### 6. The body's "Checked" names the old head

- UNIT: the pull request body.
- TAG: Nit.
- REASON: it says "At 03d315b" and "All 203 files"; the head is 85d2ae5 and the check now prints 204.

### 7. On a phone with no graphics card, the note covers the count

- UNIT: the shell (Framework), seen on Move with anything at 375 by 667.
- TAG: Pre-existing.
- REASON: "This device has no graphics card the game can use" sits over the "Colour changes" chip until it is
  closed. Only on devices without a graphics card, and not from this change.

## Verdict

85d2ae5 FAIL: 1 important (finding 1). Everything else passes: the layout matches the owner's rule, nothing in the
tree lost its protection, and every example plays at all three sizes.
