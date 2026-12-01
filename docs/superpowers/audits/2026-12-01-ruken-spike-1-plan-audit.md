- Task: plan audit of the Stage 0 Ruken spike, the Plan section of `docs/superpowers/specs/2026-12-01-ruken-spike-design.md`.
- Last commit examined: 0f183a5 (the fix recheck; first round at 2032030), pull request #22.
- Next step: none for this auditor; the plan passed.
- Open decisions: the owner's yes to permissions 4, 5 and 6, asked by name before Tasks 9 and 10.

# Plan audit 1: Stage 0 spike, a test game on Ruken

**Verdict: 2032030 FAIL: 3 important.** Auditor: a fresh session, Opus 5.5, medium effort, 2026-12-01 17:03 UTC.

Read: `CLAUDE.md`, `REVIEW.md`, the `review`, `release`, `build` and `this-repo` skills, `docs/superpowers/history.md`
and `owner-rules.md` (from `main` 8157702), the spec and plan at 2032030, and the code they name. Graphify: Examples
(index 8157702), Framework (2a1944d), RukenApp (cf2f399). Nothing was built or run; this is a reading of the plan
against the rules and the code.

The plan is careful and mostly right. The stand-in's headers, the 308, the service-worker 403 and the 405 match
RukenApp's `serveGameFile`, `commonHeaders` and `handleGameRequest` at cf2f399. `readInputs(controls, bindings, env)`
takes the `{ events, pads }` the plan passes (Framework `packages/core/src/features/input/read.ts` L47), and
`touch('add', true)` then `false` in one tick still counts once, through `touchPending`. `createSaves(store, gameId,
now)` and `padStandIn` exist where the plan says. `pieces` stays within the test's limit of 3, `loadCases` accepts a
`ruken/` slice with `ruken/` ids, and `types` in `harness/ready.ts` has no reader outside that file (Graphify shows no
caller; a text search agrees). The patterns named fit the code they describe.

## Important

**I1. The committed built folder fails the content-licence check.**
- UNIT: Task 5, `spikes/ruken-test-game/vite.config.ts` and `ruken/test-game/`.
- REQUIREMENT: CI's `checks` job runs `node scripts/check-content-license.ts`; the plan's own Task 8 runs `pnpm test`.
- REASON: Vite writes the built scripts and styles into an `assets/` folder by default, and `assets` is one of the
  check's content folders, whatever the file ending (`CONTENT_FOLDERS` in `scripts/check-content-license.ts`). The
  check reads the file list from git, and `ruken/test-game/` is committed, so `ruken/test-game/assets/*.js` fails it.
  Adding a `CONTENT-LICENSE.md` there would wrongly mark MIT code as all rights reserved.
- EVIDENCE: `vite.config.ts` in the plan sets `base`, `outDir`, `emptyOutDir` and no sourcemap, and no `assetsDir`.
- EXPECTED: the built folder holds no folder the check treats as content.
- FIX: in Task 5, set `build.assetsDir` to a name outside `CONTENT_FOLDERS` (for example `files`), and add to
  `check-ruken-built.test.ts` or the `check:ruken` command a check that `isContent` is false for every built file.
  Touches only the plan text.

**I2. Deferring the uptime check breaks `release`, which names this server.**
- UNIT: "Not in this plan, reported", first bullet; Task 9.
- REQUIREMENT: `release`, "Uptime and rollback": "Once there is a deployed service (the shared Fly.io examples room
  server, once it exists), an uptime check calls its health address on a schedule and opens one GitHub issue per
  outage". A rules file is changed or set aside only with the owner's yes (`CLAUDE.md`), and the owner asked to be
  told whenever a rule is broken (`owner-rules.md`, handoff).
- REASON: the plan defers the check to a queue item on its own say. Its reasons are sound (a new GitHub token in a
  Worker is a new credential; a timed call wakes a machine criterion 7 wants stopped when idle; no player uses the
  server yet), but they make the case for the owner's card, not a waiver.
- EVIDENCE: plan lines 176 to 179; `release` line 99.
- EXPECTED: Task 9 does not deploy until the owner has said yes to the deferral, or the check is built.
- FIX: add to "What the plan adds that the owner must say yes to" a sixth item: defer the uptime check to a queue item
  that must land before any example a player uses relies on the room server (recommended), with the reasons above;
  Task 9 waits on it. Touches only the plan text.

**I3. Task 10 has a session play the game on the owner's Mac; this repo is public.**
- UNIT: Task 10, first two steps; spec criterion 8's "with a session driving the owner's Mac where it can".
- REQUIREMENT: `release`, "Where work runs": "On a public repo no session runs anything on the owner's computer: no
  test, build, app, game, measurement or command. What needs real hardware is measured by the owner by hand ... from
  steps the session writes out". The owner's bend of that rule (`owner-rules.md` 2026-12-01 15:45 UTC) covers repo
  settings only; the handoff line lets owner-side steps (the owner's own accounts) go through the Mac.
- REASON: Task 10 says "in the owner's browser on the Mac" and lists playing, reloading, reading the first-frame time
  from the performance panel and copying headers, without saying who does them. A session doing those runs this
  public repo's game, and a measurement, on the owner's computer.
- EVIDENCE: plan lines 598 to 606.
- EXPECTED: the session on the Mac does only owner-side account steps (create the Ruken draft, read the Fly bill);
  every play and measurement step is the owner's, by hand, from steps the session writes out, and an unmeasured step
  is reported as not measured.
- FIX: rewrite Task 10's steps to say who does each, and add a step that writes the owner's walk as numbered plain
  steps (with what to screenshot). If the planner wants a session to drive the game there, that is a card to the
  owner naming the rule it breaks. Touches only the plan text.

## Nits

- **N1. Colyseus under bun.** `pnpm test` is `bun test`, and `tests/harness/harness.test.ts` imports every case
  through `loadCases`, so the `ruken/` cases and the in-process room server they start are imported under bun in
  the `checks` job, and `room-server.test.ts` runs the server under bun while Fly runs it on Node 24. Task 4 should
  first prove `@colyseus/ws-transport` starts and accepts a client under bun 1.4.4, and keep the case files' imports
  of the server lazy (inside `run()`).
- **N2. The stubbed pad cannot test the frame's policy.** A stubbed `navigator.getGamepads` answers whatever the
  `allow` attribute or `permissions-policy` says, so `ruken/pad-moves-and-adds` proves the game's reading of a pad,
  not that Ruken lets the pad through. The findings should say the pad half of criterion 5 is proven on Ruken only by
  the walk.
- **N3. Mouse and trackpad drag.** Owner rule (handoff): touch first, then gamepad, then keys and mouse, "with the Mac
  trackpad first class". The canvas drag is planned on pointer events, which covers a mouse, but only phone and
  tablet check it. Add a mouse drag on `computer` to `ruken/touch-drags-and-taps`.
- **N4. Keys reach a framed game only when the frame has focus.** The keyboard cases should focus the frame the way a
  person would (a click on the game) before pressing keys, and say so, so a pass does not depend on Playwright's
  default focus.
- **N5. Fly's token header.** Task 7 tells the builder to read the Machines API field names from Fly's page; it should
  say the same for how a deploy token is sent (`fly tokens create deploy` prints a `FlyV1 ...` token), not assume
  `Bearer`. Not checked against Fly's page in this audit.
- **N6. Stand-in status codes.** "Exactly what Ruken sets" holds for headers. For codes: Ruken answers 404 for a path
  that is not `/g-<id>/...` on the path host and for a missing file, 403 for a pass of another game, and 400 for a name
  `normalizePath` refuses. State these in Task 2 so the stand-in matches on errors too.
- **N7. `this-repo` layout** should name `spikes/`, `ruken/` and `servers/` once they exist (lane 1 alongside B).
- **N8. Open pull requests.** #22, #24 and #25 are open now, the limit of 3. A waits on the spec merging, so it takes
  #22's place; say so in Unit A's wait.

## Pre-existing

- **P1.** `CLAUDE.md` names `bun check`, and Examples has no `check` script and no `tsconfig.json`. Already queued by
  pull request #25 ("Queue: bun check fails on main"). The plan's handling (no typecheck, said in each `Checked:`
  line) is right until that lands.
- **P2.** `.claude/skills/verify/SKILL.md` is still the kit's placeholders. Task 8 fills it for this repo's first
  screen, which is in scope because this change needs `verify`.
- **P3.** `docs/superpowers/features.md` does not exist, and `review` makes it the review and walk rubric. Queue it;
  the eleven `ruken/` journeys go on it when it lands.

## Rulings on the planner's four points

1. **Three pull requests: agreed.** `build` requires it: "CI workflow files ... change only in a pull request that
   changes no product code and no tests", and "a code change that needs a CI workflow change lands the workflow
   change first". So A carries no test, and `tests/workflows/ruken.test.ts` rightly lands in B. Risk to name: A's
   `ruken` job is skipped in A's own run, so its container and steps are first exercised by B; a fix to them is
   another workflow-only pull request before B, never a change inside B. C as a lane 1 doc is right.
2. **Permissions.**
   - Workflow files (3): **covered** by the standing merge permission in `history.md` ("any pull request ... lane 3
     included, once its required reviews pass and CI is green"); workflow files are not among its exclusions. No card.
   - `FLY_API_TOKEN` (4): **needs the owner by name.** It is a credential, which the merge permission excludes. The
     spec's permission 1 offered it as the owner's preference; the plan chose it. The card should also name the three
     Mac commands, because the recorded Stage 0 permission in `history.md` does not mention the Mac and the owner's
     15:45 bend covers repo settings only. The Mac session acts on the owner's typed words.
   - Ruken's GitHub app on Examples (5): **needs the owner by name, and is required.** RukenApp's `repositoryToken`
     (`src/features/games/github.ts`) throws `NOT_CONNECTED` when the app has no installation holding the repository,
     public or not. Scope it to this one repository, contents read.
   - Permissions 1 and 2 are already recorded under "Standing permissions" on `main` (8157702).
3. **No uptime check: not the plan's call.** See I2; recommend the owner defers it to a queue item.
4. **Found on the way:** see P1 to P3. All three are reported, not fixed here, as `CLAUDE.md` asks.

The builder as Opus 5.5, high, fits Settings ("high for a job marked hard").

## Recheck of the fix: 0f183a5 PASS

Read only the fix diff, 62d172b..0f183a5, 2026-12-01.

- **I1 fixed.** `vite.config.ts` sets `build.assetsDir` to `files`, which is not in `CONTENT_FOLDERS`.
  `check-ruken-built.ts` gains `contentFiles`, built on `isContent` (exported, and the script's `main()` runs only
  when called directly, so importing it is safe), with a test that names `assets/a.js` and `files/a.png` and passes
  `files/a.js` and `index.html`; `check:ruken` fails on any content file, and Task 5 runs the licence check too.
- **I2 fixed.** Permission 6 asks the owner by name to put off the uptime check, with its reasons, and Task 9's first
  step stops and reports without that yes on record.
- **I3 fixed.** Task 10 says no session plays, measures or runs the game on the Mac; the Mac session does the
  account steps only (Ruken's app on this repo, the draft game, the Fly bill) by the owner's typed word and stops
  before Play; the owner walks by hand from `docs/ruken-spike-walk.md`, and an undone step is reported as not
  measured.
- **Nits:** N1 to N8 are taken in as written. Criterion 8's wording in the spec now matches Task 10.
