# Queue

The work list, in roadmap order. The coordinator reads it on every wake and starts the next item whose wait is met whenever a writer place is free. One line per item: what it is, its lane, what it waits on, and where it stands (waiting, building, in review, merged).

| Item | Lane | Waits on | Status |
|---|---|---|---|
| Kit v8 setup: rules, hooks, CI gate, previews | 2 | nothing | merged |
| Stage 0 spike: a test game on Ruken that loads, keeps a save across a reload, takes a gamepad and connects an online room | 3 (an outside account and a live server) | nothing | merged (#38 at 0b5f54a; gamepad and second-device checks assumed to pass, not tested) |
| GPU pod check rebuilt from the old RunPod gate (`1e7df06`), with a sweep for stray `ax-ci-*` pods | 3 | a writer place (3 writers at most; the Stage 0 spike goes first) | waiting |
| `bun check` fails on `main`: "Cannot find name 'process'" in `harness/` and `scripts/`; the repo has no `tsconfig.json` (found before the kit v8 setup) | 1 | a writer place | merged (#35) |
| Uptime check for the room server `automata-examples-rooms`, landing before any example players rely on it (owner, 17:06 UTC) | 2 | Stage 0 spike | waiting |
| `ci.yml` header: line 2 runs past 120 columns, and it leaves out `static` for docs-only runs | 3 (CI workflow file) | nothing | merged (spec #41, #43) |
| Docs: the feature map `docs/superpowers/features.md` is missing on `main`; `tests/feature-map.test.ts` checks every row and every harness case | 1 | nothing | merged (#41) |
| `harness/ruken/serve.ts:14-15`: two unneeded `!` non-null assertions | 2 (`harness/`) | nothing | merged (#41) |
| Example rules hook: set `exampleRules` to `enforce` in `.claude/hooks/rules.json` after a day in observe (release, The hooks), once its false blocks are fixed | 3 (`.claude/`) | #61 merged and one day of observe | waiting |
