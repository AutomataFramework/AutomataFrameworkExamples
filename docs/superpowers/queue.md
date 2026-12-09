# Queue

The work list, in roadmap order. The coordinator reads it on every wake and starts the next item whose wait is met whenever a writer place is free. One line per item: what it is, its lane, what it waits on, and where it stands (waiting, building, in review, merged).

| Item | Lane | Waits on | Status |
|---|---|---|---|
| Kit v8 setup: rules, hooks, CI gate, previews | 2 | nothing | merged |
| Stage 0 spike: a test game on Ruken that loads, keeps a save across a reload, takes a gamepad and connects an online room | 3 (an outside account and a live server) | nothing | merged (#38 at 0b5f54a; gamepad and second-device checks assumed to pass, not tested) |
| `bun check` fails on `main`: "Cannot find name 'process'" in `harness/` and `scripts/`; the repo has no `tsconfig.json` (found before the kit v8 setup) | 1 | a writer place | merged (#35) |
| Uptime check for the room server `automata-examples-rooms`, landing before any example players rely on it (owner, 17:06 UTC) | 2 | Stage 0 spike | waiting |
| `ci.yml` header: line 2 runs past 120 columns, and it leaves out `static` for docs-only runs | 3 (CI workflow file) | nothing | merged (spec #41, #43) |
| Docs: the feature map `docs/superpowers/features.md` is missing on `main`; `tests/feature-map.test.ts` checks every row and every harness case | 1 | nothing | merged (#41) |
| `harness/ruken/serve.ts:14-15`: two unneeded `!` non-null assertions | 2 (`harness/`) | nothing | merged (#41) |
| `private-names.yml` and `fork-guard.yml` never start on a pull request: every `pull_request_target` run ends in `startup_failure` with no log (#72, #73), while both pass on `main` and in the merge queue (Examples #73 review P1, audit `2026-12-09-step-5-saves-example-1-implementation-audit.md`). Fix: find why the run cannot start and make both checks run on pull requests | 3 (CI workflow files) | nothing | waiting |
| The harness top bar cuts the example's name on an upright small phone: "Save and come ba…" at 360 wide, "Save and co…" inside the Site's frame (step 5 design round E1, Framework `audits/2026-12-09-step-5-saves-design-round.md`). Fix: the name whole or wrapped at that width (a smaller name, or the icons without their words); a harness case at 360 by 640 reads the whole name | 2 (`harness/`) | nothing | waiting |
| Say-hello "not before the pick" checks miss start-up: `watchFiles` in `harness/cases/core/say-hello.ts` is attached after the page opens, so a font or pack fetched at start-up is never seen as early (G17, `/mnt/project-files/audits-step-7-example/g17-critique.md`). Fix: also read `performance.getEntriesByType('resource')` for the language's files before the pick | 2 (`harness/`) | nothing | waiting |
| Framework (for its queue): the HUD is drawn over the touch stick on an upright phone: at 360 by 640 and 375 by 667 the bottom greeting chip covers the stick's ring (it takes no touch). The HUD should keep its items off the on-screen controls and off each other (G17) | 2 (Framework `packages/shell/`) | nothing | waiting |
| Framework (for its queue): a HUD place that follows an entity (board 5's sign by the square), drawn in the shell's letters. Only if the owner asks (YAGNI) (G17) | 2 (Framework `packages/shell/`) | the owner's word | waiting |
| Framework (for its queue): a label-only HUD text item: say-hello reads `game.greeting`, which never exists, to get a chip with only its word; an item with no `shows` would say it plainly (G17) | 2 (Framework `packages/shell/`) | nothing | waiting |
| Framework (for its queue): Japanese pack spacing: "日本語 のままにしますか？" and "日本語 のままにする" have a space before の that Japanese does not use (G17) | 1 (copy) | nothing | waiting |
| Framework (for its queue): "Pick your language" by keys: on opening nothing has the focus, so Enter does nothing until an arrow is pressed; the ticked row (or Go on) should have it (G17) | 2 (Framework `packages/shell/`) | nothing | waiting |
| Framework (for its queue): the "no graphics card" notice covers the Keep question's count and line in the 568 by 360 frame (G17; also seen by S7-2 at 640 by 360) | 2 (Framework `packages/shell/`) | nothing | waiting |
| Say-hello stars: board 5 draws ★, the example draws circles. Only if the owner wants it after the step 7 screens page (G17) | 1 | the owner's word | waiting |
| Delete `docs/superpowers/live/claude-project-thread-d5tnxu.md` before #79's review (G17) | 1 | nothing | merged with #79 |
