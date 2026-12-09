# Step 5 Saves example (S5-2), implementation audit 1

- Current task: the one review of Examples pull request #73 (`examples/core/save-and-come-back`), lane 2.
- Last commit: judged 386ce44 (the pull request's head); this file is the only thing this branch adds.
- Next step: the builder fixes I1 to I3, then this reviewer rechecks only the fix diff.
- Open decisions: none.

**386ce44 FAIL: 3 important**

Reviewer: Fable 5.2, medium, a fresh session, 2026-12-09 00:04 to 00:20 UTC. Read from `main`: `REVIEW.md`,
`CLAUDE.md`, `docs/superpowers/owner-rules.md`, `docs/superpowers/features.md`. Spec: Framework `main`,
`docs/superpowers/specs/2026-12-08-step-5-saves-design.md`, criterion 14, D1 to D7. The example itself is sound: it
plays, saves, comes back, and every check passes. The three findings are one misleading line of words and two holes
in what the cases prove. Each is small.

## What ran, at 386ce44 (Node 22.23.5, Chromium 1243 on SwiftShader, WebGL; no WebGPU adapter here)

- `pnpm install --frozen-lockfile`; `pnpm lint` clean; `bun check` no errors in 87 files; `pnpm test` 195 pass, 0 fail.
- `node harness/run.ts check` (5 examples, all good) and `build`.
- The 15 new cases, one by one with `--case`: 15 of 15 pass (12 in `harness/cases/core/save-and-come-back.ts`, 3
  generated `core/controls-strip-save-and-come-back-*`).
- By hand with Playwright on the local build, at 375 by 667 (touch), 820 by 1180 (touch) and 1440 by 900, plus 667 by
  375 and 320 by 568: every screen, every control's box measured, by touch, and by keys alone start to finish.
- The live preview (`https://pr-73-automata-examples-preview.ruken-beta.workers.dev/save-and-come-back/`, status
  200) at the three sizes, at 2x: 33 pictures in `/mnt/project-files/audits-step-5-saves-example-review/`
  (`live-<size>-NN-*.png`). Play seen twice: phone 0.5 s tick 32, square y 257; 3.6 s tick 211, y 328 (tablet 254 to
  328, computer 254 to 328). "Your saves" seen 0.5 s and 3.5 s apart: it holds still, as it should.

## CI at 386ce44

| Job | Result |
| --- | --- |
| ci: plan, commit-authors, rules, games, checks, static, ruken, gate | success, every step |
| preview | success |
| private-names (`pull_request_target`) | startup_failure, no log to read |
| fork-guard (`pull_request_target`) | startup_failure, no log to read |

The two that did not start are P1 below: they fail the same way on #72's branch and pass on `main` and in the merge
queue. I looked for the private game name in the diff by hand: not there.

## Criterion 14, line by line

| Part | Result | Evidence |
| --- | --- | --- |
| On the stack: square and star are Koota entities with `position2D`, count in the store | PASS | `main.ts`: `trait('walker')`, `trait('star')`, `world.spawn`, `state.store.setKey('stars')`; the saved file's `entities` and `game.stars` |
| Files in `config/` and `screens/`, no `content/` | PASS | the diff; `tests/examples/layout.test.ts` in the 195 |
| Top bar and "Click to try" | PASS | `live-*-01-cover.png`; name left, Full screen, Mute, See the code right; first frame dimmed |
| Menu: Continue only with a save, New game | PASS | no save: New game alone; after a star: Continue then New game; last save deleted: Continue gone |
| HUD counts stars; pause has Resume, Save, Load, Main menu; both lists show Stars | PASS | measured, three sizes |
| No file buttons | PASS | none on any screen; README says how to add them |
| README in step 4's form | PASS | what it shows, when it saves, how made, file buttons, patterns (all three kinds) |
| Play seen 0.5 s and 3.5 s apart | PASS | `core/collects-stars-seen-apart-*`, and the live looks above |
| A star shows the sign and writes the Autosave; pausing writes nothing | PASS | `core/star-saves-then-comes-back-*`; sign 36 px, bottom right, on no control |
| After a reload: picture not blank, stars, play time, square back **with the same state hash** | **GAP (I3)** | the case checks the square and stars, but only that `loaded` is not null |
| "A second New game makes a second save" | PASS as read | see "The builder's reading" |
| Save 2 from pause, play on, Load, square back | PASS | `core/saves-into-a-slot-and-loads-it-*`, hash compared |
| A save deleted, its slot reads "Empty" | PASS | `core/two-saves-side-by-side-then-one-deleted-*` |
| Controls strip cases; feature-map rows; preview link | PASS | 15 rows in `features.md`; `tests/feature-map.test.ts` in the 195; link on line 4 of the body |

## The builder's reading (a second New game)

Sound. The criterion's words "a second New game makes a second save and both cards show" were written before D6 and
were not changed with it. Since D6 (owner, 2026-12-08 19:00 UTC) a new game takes no slot and the game writes only
the Autosave, so a second New game can only write over the one Autosave. What the words were for, several saves
side by side with the Autosave first even when another save is newer, is what the case proves: a star's Autosave,
then a newer Save 2 by hand, listed Autosave then Save 2. The owner's decision outranks the stale sentence, and the
pull request says so openly. The spec sentence itself is N1.

## Findings

**I1. The menu's one line tells the player to do the thing that does not save.**
UNIT: `examples/core/save-and-come-back/messages/en.json`, `howTo`. TAG: Important. REQUIREMENT: `REVIEW.md`
standing rule, the drunk-grandma test (plain words, nothing that needs explaining); D7 (pausing never saves).
REASON: "Collect stars. Pause, reload the page, and carry on." Pausing before a reload is the one way to lose play
here. EVIDENCE (1440 by 900, local build): New game, walk, pause, reload: nothing kept, the menu has no Continue, the
game is gone. New game, star at (487, 74), walk on to (487, 194), pause, reload: Continue puts the square back at
(487, 74). The same walk reloaded without pausing keeps everything (square (562, 74) in play, Autosave (562, 74)).
The README already says "Pausing does not save". EXPECTED: a line a stranger can follow and get what it promises,
for example "Collect a star. Reload the page, then press Continue." FIX: that one string; `messages/en.json` only.

**I2. No case writes over a save.**
UNIT: `harness/cases/core/save-and-come-back.ts`. TAG: Important. REQUIREMENT: `REVIEW.md` standing rule: every
journey creates, reads, updates and deletes what a person can make in it, and the journey tests cover all four.
REASON: the cases make a save, read it and delete it; none saves over one, and none catches a second star, so the
Autosave is never written twice either. EVIDENCE: no "Save over" in the file. It does work by hand: Save 1 filled,
pressed again, "Save over Save 1?" with "Keep it" focused, "Save over it" wrote the slot again (`savedAt`
1796775095420 to 1796775097072) by keys alone; by touch the question shows and "Keep it" changes nothing. EXPECTED: one case saves into a slot that holds a save,
sees the question, and checks the slot changed on "Save over it" (and did not on "Keep it"). FIX: add the steps to
the slot case or the delete case; that file only, plus its `features.md` row's words.

**I3. The come-back case does not check the state hash.**
UNIT: `harness/cases/core/save-and-come-back.ts`, `core/star-saves-then-comes-back-*`. TAG: Important.
REQUIREMENT: criterion 14: "picking it puts the square where it was with the same state hash". REASON: the case
ends on `loaded !== null`; any loaded state passes that, and the pull request's own criteria line dropped the words.
EVIDENCE: the last check of the case. The product is right: reading `__automata.hash()` at the moment the Autosave
is written, then pause, reload, Continue, Autosave, gives the same `loaded` on all three profiles (phone
8024d70815a14554, tablet 908d9bd14d6d1701, computer 1c87500f7322be58). EXPECTED: the case compares `loaded` with the
hash at the save. FIX: before catching the star, wrap `Storage.prototype.setItem` in the page so a write to the
`:save:auto` key records `window.__automata.hash()` (the save is written in the same step, so it is that state's
hash; a per-frame sampler misses ticks, do not use one); after picking the Autosave, `loaded` must equal it. That
file only.

**N1 (Nit).** Framework's spec, criterion 14, still says "a second New game makes a second save". Change it to what
D6 allows the next time the spec is touched. Framework repo, a doc.

**N2 (Nit).** `harness/cases/core/save-and-come-back.ts`: `<T>` on `shell`, and `dx`, `dy` in `catchStar`, are not
full words (owner, 2026-12-02 04:55 UTC). Copied from `settings-for-everyone.ts`, which has the same `<T>`.

**N3 (Nit).** On a phone turned sideways (667 by 375, not in this repo's device matrix, but the way the shell asks
a phone to be held), "Your saves" has room for less than one card between the title and Back; the list scrolls and
Back is reached. For the slice-end design round (SE-2), not for this pull request.

**P1 (Pre-existing).** `private-names.yml` and `fork-guard.yml` fail to start on every `pull_request_target` run
(#72 and #73 alike) and pass on `main` and in the merge queue. Wants a queue row.

**P2 (Pre-existing, Framework shell).** After Enter on "Click to try", the menu has no focused button until an arrow
key is pressed (the same in `move-with-anything`). Wants a Framework queue row.

**P3 (Pre-existing, Framework shell, software drawing only).** On the small phone the "no graphics card" notice's
close button sits over the pause button (40 by 28 px shared) until it is closed. Seen only where there is no GPU.

One thing for the owner's walk, not a finding: a game that is paused and then closed or hidden keeps nothing since
the last star, because D7's "save as they leave" is written for play, not pause. It is as the spec says.

## Owner rules asked about

- Header banner and "Click to try": PASS (above).
- Uses the framework's ECS and state: PASS. Input comes through `stick` and `isDown`, no window listeners.
- Full words: PASS in the example (`walker`, `somewhere`, `picture`, `pace`); N2 in the harness file.
- Name the dimension: PASS (`position2D`, `shape2D`, `clear2D`, `drawSet2D`); `walker` and `star` have no 3D twin.
- No needless captions: PASS. Nothing new carries a caption; the saving sign has no words.
- No "Bring in a save": PASS. English only, as every example's own words are today.

## Reaches

Graphify (Examples, index d2df649, the branch's base): `harness/pieces.ts` is read by `harness/run.ts` and
`tests/harness/harness.test.ts`, as the body lists. No exported symbol that existed before changed; the new
`cases` is loaded by `harness/cases.ts`. The tests listed ran (above).

## Edge cases

- Leaving mid-save: ran. A reload straight after a star, 10 times on the computer profile: 10 of 10 came back with
  an Autosave that reads and Continue on the menu. PASS.
- Slow or failed network: ran. The live page made 0 requests after the star through save, load and the saves list
  (three sizes). With the network cut after the page loaded, a star, Save 1 and Load all worked, 0 failed requests.
  PASS.
- The smallest phone: ran. 375 by 667 upright by touch: no two controls overlap on the menu, play, pause, "Save
  your game", the save-over question, "Your saves" and the delete question; no sideways scroll; every control 44 px
  or more. Finger held on the star and the on-screen stick both walk the square. 320 by 568 the same (the list
  scrolls inside the panel). PASS. Sideways: N3.
- WebKit: cannot run here (the container has Chromium only) and Examples CI has no WebKit job. The saves screens
  and saving ran on WebKit in Framework CI at aacc992, the commit these packages are built from: jobs "browser 1 of
  10" to "browser 10 of 10" and "browser-all", all success (the `tablet` profile is WebKit). The example's own page
  on WebKit, WebGPU, and the owner's Mac, iPad and gamepad: assumed to pass, not tested.
- Keys alone (1440 by 900): cover, menu, play, star, pause, Save, save over, Load, the bins, delete, Main menu, all
  reached and worked; focus came back to a card after each question. Gamepad: not run here; Framework's journeys
  cover the pad on these screens.

## Changed tests

`tests/harness/examples.test.ts`: the expected list gains `core/save-and-come-back`. Named in the body, and right.
No golden and no `verify` step changed.
