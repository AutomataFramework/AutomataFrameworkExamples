- Current task: the one review of Examples #75 (step 6, S6-2, `examples/core/music-and-sounds`), round 1.
- Last commit: 9d9b6cc (the head judged), 2026-12-09 08:49 UTC.
- Next step: the builder fixes findings 1 and 2; this reviewer rechecks only the fix diff and gives a new verdict line.
- Open decisions: none.

# Step 6 Music and sounds example: implementation audit 1

**9d9b6cc FAIL: 2 important**

Reviewer: Fable 5.2, medium. Pull request: AutomataFrameworkExamples #75, lane 2. Read from `main`: `REVIEW.md`,
`docs/superpowers/features.md`. Spec: Framework `docs/superpowers/specs/2026-12-09-step-6-sound-design.md`, criterion 23
(Framework main at 46812cb). Everything below ran at 9d9b6cc in a cloud container (Node 22, Chromium on SwiftShader).

## Findings

### 1. The version move breaks an existing journey's test, and nothing in CI would show it

- UNIT: `harness/cases/core/move-with-anything.ts`, case `core/moves-by-mouse-and-trackpad`.
- TAG: Important.
- REQUIREMENT: `REVIEW.md` Order 3 (every journey the change touches still has its test) and Tags (breaks a test). The
  pull request's own Reaches says the version move reaches every example.
- REASON: with `@automataframework/*` at preview.169 the case fails wherever the harness runs. The pull request body
  says so and leaves it for CI, but no CI job plays harness cases (`ci.yml` plays only the Ruken piece), and the GPU pod
  row was dropped by the owner (owner-rules, 2026-12-08 20:53 UTC). So `main` would carry a feature-map journey whose
  test fails on every run anyone can make.
- EVIDENCE: `AUTOMATA_CHROMIUM=/opt/pw-browsers/chromium node harness/run.ts --case core/moves-by-mouse-and-trackpad` at
  9d9b6cc: "Pixels a held click pulled the square down: 0, wanted at least 60." At the case's click spot (picture 320,
  330; page 640, 606 at 1280 by 720) `document.elementFromPoint` gives the shell's popup, "This device has no graphics
  card the game can use, so it may run slowly.", which S6-1 moved to the bottom middle. The product is right; the case's
  spot is under the notice.
- EXPECTED: the case passes on the new packages in a container.
- FIX: in that case only, do what a person does: close the notice when it shows (as this pull request's Sound case
  already does) before the held click, or hold the click at a spot clear of the notice. Name the changed case in the
  body with why. Files: `harness/cases/core/move-with-anything.ts` (and a shared helper in `harness/` if the close is
  lifted out of `music-and-sounds.ts`, so it is written once).

### 2. One fact is kept twice in the store: `tune` beside `room`

- UNIT: `examples/core/music-and-sounds/main.ts`, `public/screens/hud.json`, `messages/en.json`, `README.md`.
- TAG: Important.
- REQUIREMENT: the owner's standing principles (DRY, separation of concerns; Framework owner-rules 2026-12-09), and
  "examples use the stack like a real game": an example teaches what belongs in the store.
- REASON: `state.game.tune` is always `♫ ` plus `state.game.room`; the two are written on neighbouring lines of `listen`
  every tick, and both go into every save and the state hash. A note sign is how the HUD looks, not what the game knows.
- EVIDENCE: `main.ts` lines 48 to 49; the Autosave holds `"room":"Garden","tune":"♫ Garden"`.
- EXPECTED: the store holds the room once; the HUD draws the sign.
- FIX (tried here in a scratch build, then put back): drop `tune` from `Walk`, `init` and `listen`; in `hud.json` make
  the item `{ "type": "text", "shows": "game.room", "label": "<a word of the game's>", "where": "top" }`; in
  `messages/en.json` give that word the value "♫". The chip then reads "♫ Garden" as board 6 draws it (the sign in
  regular weight, the room bold), `automata check` and `bun check` pass, and the harness needs no change (it reads
  `game.room` and looks for `♫\s*Garden`). Update the README's store paragraph. Files: those four only. The shell's
  chip name for screen readers (critic G18's note) is the shell's and not part of this fix.

### Nits (do not block)

- N1 `.gitignore`: `examples/*/*/public/sounds/` and `.../pictures/` hide those folders in every example. A later
  example that commits a picture there would be dropped without a word. Name this example's two folders instead.
- N2 `messages/en.json` `howTo`: the spec's words table (line 529) gives "Walk between the rooms and listen. Collect
  stars."; the example says "Walk from the Garden into the Cave and listen. Catch a star to hear it." Both are plain;
  say in the body which stands.
- N3 `harness/cases/core/music-and-sounds.ts`: the rooms' edge and walk goals (320, 440, 120, 360) are typed again
  beside `content/rooms.json` and `automata.json`.
- N4 `docs/superpowers/live/claude-project-thread-uis39x.md` is still in the diff; it goes before the merge, as its own
  next step says.

## Acceptance criteria (criterion 23)

| Criterion | Result | Evidence |
| --- | --- | --- |
| On the stack: square and stars are entities with `position2D`; stars and room in the store | PASS | `main.ts`; store read on the preview: `{stars, room}` |
| Two rooms; `content/rooms.json` names `music` and `background`; one system asks every step with `{ resume: true }` | PASS | `listen`; rooms spawned from the file |
| A star chimes with `playSound`; `"touchStick": "floating"` | PASS | `collect`; `config/controls.json`; stick cases |
| Top bar, "Click to try", menu, HUD (stars, room), pause (Resume, Sound, Main menu), Sound (four sliders, Mute) | PASS | screens files; played on the preview at three sizes |
| Sounds made by a script in the example, each under 200,000 bytes | PASS | `tests/examples/music-and-sounds.test.ts`; largest 128,044 bytes |
| README in step 5's form | PASS | read |
| The harness cases, each a feature-map row, three sizes | PASS | 17 of 17 below; `tests/feature-map.test.ts` in `bun test` |
| Playable preview link | PASS | played, below |

A save lands in the right room: `checkpoint()` only sets a mark and the shell saves at the end of the step, so the
caught star has already moved on in the save (Framework `core/src/features/context/context.ts`).

## Reaches

Graphify (Examples, index at 0b802cb): `harness/pieces.ts` is read by `harness/run.ts` and
`tests/harness/harness.test.ts`; `harness/run.ts` reads `ready.ts`, `examples.ts`, `pieces.ts`, `cases.ts`. This matches
the body. No exported symbol changed its shape (`makeAssets` is private to `run.ts`). The version move reaches every
example: see finding 1.

## What ran at 9d9b6cc

- `pnpm lint`: clean. `bun check`: 92 files, no errors. `pnpm test`: 199 pass, 0 fail.
- `node harness/run.ts check` and `build`: every example good and built; the script made 5 sounds and the star.
- The 17 new cases, one by one: 17 of 17 (seen-apart, fades, save, pause and Sound on phone, tablet, computer; the
  stick on phone and tablet; the three strip cases).
- `core/moves-by-mouse-and-trackpad`: FAIL (finding 1).
- The preview https://pr-75-automata-examples-preview.ruken-beta.workers.dev/music-and-sounds/ at 1280 by 720, 1024 by
  768 with touch and 667 by 375 with touch, play looked at 0.5 s and 3.5 s: the room went Garden to Cave, the music bus
  from `garden-music` (part way up its fade) to `cave-music` alone with `drips`, stars counted 0 to 2 on the computer.
  Measured: the HUD's three chips (Stars, the room, Pause) and the pause button never overlap at any of the three
  sizes; the pause button is 48 by 48 at each. No page error.

## CI at 9d9b6cc

gate, games, static, ruken, checks, rules, plan, commit-authors: success (run 48262423309). preview: success (run
48262114068). None was red, so no log needed reading. No job plays the harness's page cases (finding 1).

## Edge cases

- Leaving mid-request: on the preview at 375 by 667, into the Cave and straight out through pause, Main menu ("Leave
  the game?", Leave) while both tracks were mid-fade, then New game: Garden's music and birds alone, room Garden, no
  page error. PASS.
- Slow network: every `.wav` held back 6 s: play starts in silence, the tracks join when they come, the Cave's music
  alone after the crossing, no page error. PASS.
- Failed network: every `.wav` refused: the game plays, stars count, the HUD says "♫ Cave", no track, no page error.
  PASS.
- The smallest phone: the phone cases run at 375 by 667 ("Play upright anyway") and passed; the three probes above ran
  at that size. PASS.
- WebKit: cannot run in a cloud container, and no Examples CI job runs it. The sound itself ran on WebKit in
  Framework's CI tablet browser pieces for S6-1 (Framework #177). The example on WebKit: assumed to pass, not tested.
