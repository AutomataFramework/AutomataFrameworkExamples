# Implementation audit: step 1, the page around the game on the stack (Examples #55), round 1

- Current task: review of Examples pull request #55, round 1, at `2473b44`.
- Last commit: this audit file, on `claude/project-thread-scehxv` (the pull request's head is `2473b44`).
- Next step: the builder merges on green; N1 to N4 are fixed when their files are next touched, P1 and P2 go to the
  Framework queue.
- Open decisions: none.

**Verdict: `2473b44` PASS.** Written 2026-12-02 11:48 to 11:57 UTC. Reviewer: Fable 5.2, medium.

The example is built on the stack as the owner asked, every link in the pull request text opens, and the live
preview plays in English and Spanish at all three sizes. No Important finding; four nits and two things that were
there before, both in the Framework shell.

## What was read and run

Read from `main` (`c013779`): `REVIEW.md`, `docs/superpowers/features.md`. Read from Framework `main`:
`docs/superpowers/specs/2026-12-02-back-on-track-design.md` (step 1's row, its patterns row and "Step 1's example"
under the calls made in writing) and the queue's step 1 row. Then the pull request body, #54's audit (whose nits this
carries) and the whole diff at `2473b44` (20 files, 392 lines added).

Run in a cloud container at `2473b44`, after `pnpm install --frozen-lockfile`:

| Check | Result |
| --- | --- |
| `pnpm lint` | pass |
| `pnpm typecheck` | pass, 74 files |
| `pnpm test` | 173 pass, 0 fail |
| `pnpm check:games` | pass (both examples: "All good. The game is ready to play.") |
| `pnpm harness --piece 1` | not run: the container's browser is not the version the harness pins. CI's `games` job passed at `2473b44`. |
| The case failing with `messages/es.json` removed | not run again: a reviewer changes no file but its audit. |

CI at `2473b44` (latest runs): `gate`, `games`, `checks`, `ruken`, `static`, `rules`, `plan`, `commit-authors`,
`private-names`, `fork-guard` and `preview` all pass. An earlier run of the same commit was cancelled when the second
started; nothing is red. Both commits are authored by McThayDT and carry a `Checked:` line.

Graphify (Examples index at `c013779`, the base): `harness/pieces.ts` is read by `harness/run.ts` and
`tests/harness/harness.test.ts`, as `## Reaches` says; `harness/cases/core/open-a-window.ts` is imported by nothing
(`harness/cases.ts` reads the folder) and imports only `harness/screen.ts` and `harness/cases.ts`. No exported symbol
changes its shape; the new case file exports only `cases`. `## Reaches` is complete. The three tests changed on
purpose are named in the body, and none loosens a check: `examples.test.ts` lists the second example, `pieces.ts`
lists the four cases, and `open-a-window.ts` only renames.

## Every link in the pull request text

| Link | Answer |
| --- | --- |
| `https://pr-55-automata-examples-preview.ruken-beta.workers.dev` (the play link, also in the bot's comment, "Built from `2473b44`") | 200; "Pick an example" lists Open a window, Page around the game, Splat |
| `/page-around-the-game/` on it (the "Try it" address) | 200, and plays |
| `?debug` on that address | opens the debug window |
| The project thread link | needs the owner's sign-in; not opened from here |

No 404 this time (#54's N0 does not recur).

## The live preview, played

`https://pr-55-automata-examples-preview.ruken-beta.workers.dev/page-around-the-game/`, Chromium, at small phone
(375 by 667, touch), tablet (820 by 1180, touch) and computer (1440 by 900). Each size was walked three times: in
English, in Spanish, and with `?debug`; the computer once more with the keyboard alone. Play was looked at about
0.5 s in and 3 s later; pause twice, 3 s apart. Numbers are read from the shell and match the pictures.

| Size | Play at 0.5 s | 3 s later | Paused, twice 3 s apart | Resumed at 0.5 s, then 3 s later | New game after Main menu |
| --- | --- | --- | --- | --- | --- |
| Small phone | Seconds 0, tick 30 | Seconds 3, tick 213 | tick 217 both times | Seconds 4, then 7 | Seconds 0, tick 31, 3 dots back at the start |
| Tablet | Seconds 0, tick 30 | Seconds 3, tick 212 | tick 218 both times | Seconds 4, then 7 | Seconds 0, tick 30, 3 dots |
| Computer | Seconds 0, tick 31 | Seconds 3, tick 214 | tick 217 both times | Seconds 4, then 7 | Seconds 0, tick 30, 3 dots |

- **Order:** phone and tablet held upright first show "Turn your screen sideways" with "Play upright anyway"; then
  "Pick your language" (English ticked, Español, Go on); then the menu. The computer starts at the language. After a
  reload the computer goes straight to the menu, so the language is asked once.
- **Spanish:** picking Español turns the question itself to "Elige tu idioma" and "Seguir", the menu to "La página
  alrededor del juego", "Juego nuevo", "Ajustes", the HUD to "Segundos jugados", pause to "En pausa", "Seguir
  jugando", "Menú principal", and settings to "Idioma", "Sonido", "Gráficos", "Pantalla completa", "Mostrar cuadros
  por segundo". The page's `lang` follows. Switching back in Settings, Language turns every word back.
- **Play:** all three dots moved between every pair of looks and held still while paused. The HUD showed the store's
  seconds at every look. A new game after Main menu starts from 0 with three dots, not six.
- **Settings and sound:** Language (shows the picked one), Sound, Graphics, Full screen, Show frame count. The mixer
  shows Everything 80, Music 60, Effects 80 and "Mute all sound", which turns On when pressed. Back leads sound to
  settings to pause.
- **Keyboard alone (computer):** Tab reaches English, Español and the go-on button, Enter picks; arrows move in the
  menus; Enter starts play; Escape pauses with the focus on Resume; Enter resumes (Seconds 4, then 7); Escape steps
  back from sound to settings to the menu. Focus was on a named control at every step.
- **`?debug`:** the window opens at every size and lists 12 lines on the menu and 15 in play (frames a second, tick,
  hash, screen, graphics, sounds played, "entities 3", "things position 3, shape 3, speed 3", and the time of
  `spawn`, `move`, `count` and drawing), with "Hold still" and "Step one tick". Without `?debug` there is none.
- **Measured:** every control is at least 44 by 44 (the smallest are the 44 by 44 graphics steps and the 48 by 48
  pause button); none is outside the screen; nothing scrolls sideways; no two controls overlap, but for P2. The dots
  (`#ffec27`) on the field (`#1d2b53`) are about 11 to 1, worked out from the two colours.
- No page errors, no failed requests and no answer of 400 or more in any walk.

Pictures: project files, `audits/step-1-page-around-the-game-screens/` (with `log.json`, every step's numbers).

## Acceptance criteria

1. Language first; Español gives the menu and the game's own HUD in Spanish: **met** (seen live at three sizes).
2. New game plays, seen twice 3 s apart; Escape pauses and the tick holds; Settings, Sound shows the mixer: **met**.
3. A phone held upright is asked to turn sideways first; "Play upright anyway", then the language, reaches the menu:
   **met**.
4. `?debug` opens the debug window, which lists what it watches; without it there is none: **met**.
5. Things in the world, numbers in the store, `startGame`, a readme with both headings; `automata check` passes on
   both: **met** (`tests/harness/examples.test.ts` and `pnpm check:games` pass; `main.ts` read).
6. CI is green and the preview link plays the example: **met**.

## The owner's rules

- **On the stack like a real game:** yes. The dots are Koota entities (`position` from core, a `speed` trait named
  in the file, `shape` from 2d), made by a `spawn` system in `start`, moved by
  `state.world.query(position, speed).updateEach` in `update`, drawn by `drawSet`. The seconds are in the store,
  written with `state.store.setKey('seconds', …)` only when they change, read as `state.game.seconds` and shown by
  the HUD (`"shows": "game.seconds"`). It starts with `startGame(game)`. The debug window's own count agrees: 3
  entities, 3 of each trait.
- **Full words in names:** `main.ts` holds (`speedX`, `speedY`, `at`, `by`, `Played`). #54's N2 is fixed in both case
  files (`automata`, `dot`, `index`). What is left is N1.
- **Patterns named:** the readme and the pull request name layered, event driven, Facade (`startGame`), Mediator
  (the flow) and Abstract Factory (screens from their files), as the spec's step 1 row lists, and add
  entity-component-system, Game Loop, Update Method and Component, which the game half now earns. Each fits the code.
- **English and Spanish:** the example's own words are in both (#54's N3 does not recur here).
- **Drunk-grandma test:** one main button a screen (New game, Resume, Go on), plain words in both languages.
- **#54's nits carried:** N1 (`this-repo` Layout says `core` so far) and N2 are done. N5 holds: the screens are in
  `public/screens/`, with no content folder and so no notice needed.
- **No private game name** in the diff; CI's `private-names` passes.

## Findings

### N1

- UNIT: `harness/cases/core/page-around-the-game.ts` and `open-a-window.ts`, line 15; `tests/harness/examples.test.ts`,
  line 10.
- TAG: Nit.
- REQUIREMENT: owner, 2026-12-02 04:55 UTC, full words over single letters (`Game<GameState>`, not `Game<G>`).
- REASON: both case files still name a type `T` (`const shell = <T>(...)`), and the test line this pull request
  edits keeps `(e) => e.id`.
- FIX: `Seen` for the type, `example` in the test. Those three files only.

### N2

- UNIT: `examples/core/page-around-the-game/main.ts`, `move`.
- TAG: Nit (#54's N4, copied into the new file).
- REASON: a dot turns back the tick after it crosses the line, so it pokes up to 1.5 pixels past the edge (y 351 read
  live, with a radius of 10 on a field 360 high). Nobody can see it; an agent copying the rule copies the overshoot.
- FIX: when either example is next touched, turn back by where the dot would land, in both.

### N3

- UNIT: the built page's `<title>` (`harness/`, the page the build writes).
- TAG: Nit; the same on `main` for `open-a-window`.
- REASON: the browser tab says `page-around-the-game`, the folder's name, where the game calls itself "The page
  around the game" (`automata.json`, `name`).
- FIX: when the harness build is next touched, take the title from the manifest's `name`.

### N4

- UNIT: commit `ab1a671`, its message.
- TAG: Nit, no fix.
- REASON: the message says the screens come from `public/content`; they are in `public/screens/`. The code, the
  readme and the pull request text are right, and history is never rewritten.

### P1

- UNIT: Framework, `packages/shell/src/features/hud/Hud.svelte`, line 55.
- TAG: Pre-existing (not in this diff).
- REQUIREMENT: accessibility first; plain words.
- REASON: while the game plays, the pause button's spoken name is "Paused" ("En pausa"): `aria-label={$t('paused')}`.
  A screen reader says the game is paused when it is not; the button should say what it does.
- EVIDENCE: `<button class="chip pausebtn" aria-label="Paused">` read live in play at all three sizes.
- EXPECTED: "Pause" ("Pausar").
- FIX: a `pause` word in both languages and that one attribute, in Framework; a row in its queue.

### P2

- UNIT: Framework shell, the no-graphics-card notice (the shell's known N11).
- TAG: Pre-existing; seen only because the container has no graphics card.
- REASON: on the small phone the notice covers the HUD's "Seconds played" and overlaps the pause button by 40 by 28
  pixels until it is closed or goes away by itself (gone by the 3 s look).
- FIX: already in the Framework's list as N11; nothing here.

## Not findings

- The debug window opens unfolded and cannot be dragged: the owner's follow-up (04:43 UTC) is on the Framework's
  list, and the example shows whatever the shell does.
- The front page of the preview calls it "Page around the game" and the game "The page around the game": both read
  plainly.
- The readme's line that `automata check` names a missing word was not tried, for the same reason as the second
  "not run" row above.
- The step's Site row and Framework feature-map row are other pull requests in the same step.
