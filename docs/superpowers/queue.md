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
