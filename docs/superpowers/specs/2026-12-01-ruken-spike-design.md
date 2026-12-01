# Stage 0 spike: a test game on Ruken

Lane 3: it deploys a server to the owner's Fly.io account (money, a credential) and puts a game on the owner's Ruken
account (acts outside the repo). Staged: this spec, a plan (added to this file by a plan session), a plan audit, the
build, one review, fixes, the owner's walk. Expected duration: about 1 working day of build after the plan audit.

## Why

The roadmap's Stage 0 asks one question before Stage 1a moves the framework onto the stack: can a game made with
Automata run on Ruken the way a player needs it to? Four things must work there, together, in one test game:

1. It **loads**.
2. It **keeps a save across a reload**.
3. It **takes a gamepad**.
4. It **connects to an online room**.

The answer feeds Stage 1a (Framework queue: "Stage 1a ... waits on Stage 0 spike (Examples)"). A spike's output is
knowledge: a working game plus a short findings file saying what held, what broke and what the framework must change.

## What Ruken does (read from RukenApp through Graphify, commit cf2f399, 2026-11-29)

- **Files.** Ruken copies a folder from a GitHub repo, branch and optional folder (`src/features/games/pull.ts`
  `folderEntries`, `scanFolder`). It does not build anything. `checkGameFiles` (`src/features/games/files-check.ts`)
  refuses: no `index.html` at the top; symbolic links; Git LFS pointers; names it cannot serve; more than 1,500 files;
  a file over 50 MB; more than 400 MB in all; and an `index.html` that asks for a top-of-site address (`/x`).
- **Address.** A play opens `https://g-<publicId>.<games host>/<pass>/` (`src/features/play/sessions.ts`
  `startPlay`). The pass is the first folder of every path, so only relative paths work. The same person gets the same
  pass for most of a day; a new pull or an expiring pass gives a new one. Until the games domain exists, every game may
  share one host with the game in the path (`GateDeps.pathHost`), so games can share one origin and one
  `localStorage`. Service workers are refused.
- **Headers** (`serveGameFile`): `content-security-policy: frame-ancestors <ruken>; connect-src 'self' blob: data:`
  plus `https://<host> wss://<host>` for each host the maker listed (up to 5), a `permissions-policy` whose exact text
  the index did not show, and `cache-control: private` until the pass runs out.
- **Gamepad.** Ruken's own play screen reads the gamepad for its menu (`src/lib/gamepad.ts`, `PlayScreen.svelte`
  `padMenu`), so one button may open Ruken's menu instead of reaching the game.
- **Test play.** A maker can play their own game's files before staff say yes (`createPlayService.testPlay`); it records
  no play time. Whether a draft can test-play before it is sent for review is not yet known.

## What the framework has (Framework `main`, 2a1944d, through Graphify)

- Saves: `createSaves(store, gameId, now)` keys every slot `automata:<gameId>:save:<slot>`, and `browserStore()` falls
  back to memory when `localStorage` throws. The game id in the key already keeps games apart on a shared origin.
- Input: `readInputs(controls, bindings)` reads keys, touch and `navigator.getGamepads()`
  (`packages/core/src/features/input/read.ts`). Examples already has `examples/input/move-by-gamepad`.
- Rooms: nothing. Colyseus is on the stack (`this-repo`) but no package uses it yet. Current npm versions, read
  2026-12-01: `@colyseus/core` 0.18.30, `@colyseus/sdk` 0.18.10, `@colyseus/ws-transport` 0.18.5. The plan pins exact
  versions after checking them again.

## Outcome

One test game in this repo, published as a built folder Ruken can copy, plus one small room server on Fly.io, plus a
findings file. The owner plays it on Ruken with a real gamepad and a second device.

## The test game (what a player sees)

One screen. Copy passes the drunk-grandma test.

- A square the player moves with the left stick or pad, arrow keys, or by dragging a finger.
- A big number with one big button under it: **"Tap or press A to add one"**. Space and Enter add one too. The number
  is saved at once and is still there after a reload.
- One line at the top about the room: **"Finding other players..."**, then **"You're online. 2 players here."** (the
  count is live), or **"Can't reach other players. Playing alone."** with a **"Try again"** button. Other players'
  squares show in another colour.
- Nothing else: no menus, no settings.

## Acceptance criteria

Each is checked by a program unless it says "owner's walk". Automated browser checks run in Chromium in CI
(`AUTOMATA_CHROMIUM` in cloud sessions) on the three device profiles (small phone, tablet, computer).

1. **Ruken's file rules hold.** A test checks the built folder against every rule in `checkGameFiles` above: top-level
   `index.html`, no link, no LFS pointer, at most 1,500 files, no file over 50 MB, at most 400 MB, and no
   top-of-site address in `index.html` or in any built JS or CSS. The test fails on a fixture that breaks each rule.
2. **The built folder is current.** CI rebuilds the folder and fails if it differs from the committed one.
3. **Loads like on Ruken.** A local stand-in serves the folder the way Ruken does: under `/<pass>/`, inside a
   cross-origin iframe, with Ruken's CSP headers (`connect-src` listing only the room host), service workers refused.
   The game draws its first frame and shows the room line with no console errors and no CSP violation.
4. **Keeps a save across a reload.** In the stand-in: add one three times, reload with a **different** pass in the
   path (same origin), and the number reads 3. A second game id on the same origin does not see that save.
5. **Takes a gamepad.** In the stand-in, an emulated pad (`navigator.getGamepads` stubbed) moves the square and its A
   button adds one. Keyboard alone does both, with visible focus on the button. A touch drag moves the square and a
   tap adds one.
6. **Connects to an online room.** Two pages join the same room on a locally run copy of the room server through the
   stand-in's CSP; each shows "2 players here" and the other's square moves when it moves, within 2 seconds. With the
   server stopped, the page shows the "Can't reach" line and "Try again" reconnects once the server is back.
7. **The room server on Fly.io** is one app on the owner's account, on the smallest machine, set to stop when nobody
   is connected and to start on the first connection. A check run after deploy reads the app's machines and passes
   only when each is the smallest size and auto-stop is on; a second read after the idle time shows it stopped.
8. **On Ruken (the owner's walk, by hand, from written steps; a session on the Mac does only the account steps):** the game loads in Ruken's test
   play; the number survives a page reload; a real gamepad moves the square and adds one (and the findings say which
   button, if any, Ruken keeps for its own menu); a second device (phone) joins the same room and both show
   "2 players here". Safari on the iPhone and Chrome or Dia on the Mac.
9. **Findings.** `docs/ruken-spike.md` records each of the four with pass or fail, the evidence (commit, run, screen
   recording or screenshot), the measured first-frame time on Ruken, and every change the framework needs for
   Stage 1a (for example a room package, Ruken's permissions-policy, storage partitioning in Safari's iframe).

## Boundaries

- No change to Framework packages. The game uses the published preview packages this repo pins. What the framework
  lacks (rooms) is written inside the example and listed in the findings for Stage 1a.
- One Fly.io app, the shared examples/test room server (budget in `history.md`): smallest machine, stopped when idle,
  no volume, no database, no accounts, no data kept. Stop and report if Fly's bill for it passes $5 a month.
- Ruken: one test game on the owner's maker account, played as test play only. Never sent live and never shown to
  players. Its listed website is the room host only.
- Design patterns (owner rule, 2026-12-01): the game uses the framework's Game Loop and Update Method; the room uses
  Observer for state changes; input goes through the framework's Command-style bindings. Name each in the plan.
- Public repo: no private game name anywhere, no secret in the repo.

## Owner permissions this needs (asked by name before execution, kept in `history.md`)

1. Deploy the room server to the owner's Fly.io account (one app, smallest machine, stopped when idle), from the
   owner's Mac through Remote Control, where `flyctl` is signed in, or by a Fly deploy token stored as an Actions
   secret if the owner prefers CI deploys.
2. Add one test game to the owner's Ruken maker account pointing at this repo, branch `main`, the built folder, and
   list the room host as its one website.

## Open questions for the plan

- Where the built folder lives. Recommended: a committed folder on `main` (for example `ruken/test-game/`), which
  Ruken copies with its folder option; it keeps to the branch limit, unlike a long-lived deploy branch.
- Whether a Ruken draft can test-play before it is sent for review, and Ruken's exact `permissions-policy` (gamepad,
  fullscreen). Found on the owner's walk if not readable from RukenApp.
- The room server's code home (for example `servers/test-room/`) and its Fly app name and host.

## Plan

Written by the plan session, 2026-12-01, from Examples `main` 7d965c9, Framework `main` 2a1944d and RukenApp cf2f399
(all three read through Graphify), and from the pinned packages in `node_modules` (`0.0.1-preview.16.sha-dfb9cf4`).
The implementer follows it with superpowers:executing-plans and ticks the boxes here as the tracking document.

**Progress: 70% (7 of 10 tasks; Task 8 is in review on #29).** Pull request A merged as #27. Bun 1.4.4 and Node both start the pinned Colyseus server and take an SDK client, so `room-server.test.ts` runs it in-process under bun. Plan audit 1 (`docs/superpowers/audits/2026-12-01-ruken-spike-1-plan-audit.md`)
failed 2032030 on three findings; this text carries their fixes (I1 in Task 5, I2 in permission 6 and Task 9, I3 in
Task 10) and its nits.

**Goal.** One test game, built into a folder Ruken can copy, that loads, keeps a save, takes a gamepad and joins an
online room, proven first against a local stand-in for Ruken and then on Ruken itself.

**Shape.** The game is a small Vite app on the pinned preview packages, built into the committed folder
`ruken/test-game/`. A stand-in in the harness serves that folder the way Ruken's gate does (pass in the path,
cross-site frame, Ruken's headers), and harness cases play it there in Chromium. The room is one Colyseus server in
`servers/test-room/`, run in-process by the cases and deployed to Fly.io by a workflow.

**Builder.** One implementer session, Opus 5.5, high (marked hard: three new moving parts and lane 3).
Estimated duration: 1 hour for pull request A, 1 working day for pull request B, 2 hours of session time for the
deploy and the walk, plus the owner's own time on the walk.

### Answers to the spec's open questions

- **Built folder:** `ruken/test-game/` on `main`, committed. Ruken's folder option points at it.
- **Draft test play:** yes, at cf2f399. `testPlayPullId` (`src/features/games/test-play.ts`) gives a draft its newest
  copy, so the game never needs sending for review. The walk confirms it on the live site.
- **Ruken's `permissions-policy` and the frame's `allow`:** still not readable. The constant `PERMISSIONS` in
  `src/features/play/gate.ts` and the frame's markup in `PlayScreen.svelte` are not in the index. The stand-in sends
  no `permissions-policy` and frames the game with `allow="gamepad"`; both are assumptions, named in the stand-in and
  in the findings, and the walk reads the real header and attribute from the browser's network panel.
- **Ruken's own pad buttons** (`src/lib/gamepad.ts` `heldNow`): Home opens Ruken's menu; A, B, the shoulders and the
  stick are read by Ruken only for its menu. So the game's A should reach the game. The walk says whether it does.
- **Room server:** code in `servers/test-room/`. Fly app `automata-examples-rooms`, host
  `automata-examples-rooms.fly.dev`, region `ord`. If the name is taken, `automata-examples-rooms-2`, and the host
  constant in `spikes/ruken-test-game/src/config.ts` changes with it, with a rebuild.

### What the plan adds that the owner must say yes to

The spec lists two permissions. The plan needs these as well; the coordinator asks each by name before the task that
uses it starts.

3. **CI workflow files in Examples change** (lane 3): one new job in `ci.yml` and a new `deploy.yml`. Task 1.
   Covered by the standing merge permission in `history.md` (plan audit 1); no card.
4. **A Fly deploy token as the Actions secret `FLY_API_TOKEN`**, scoped to the one app. This is the second way
   permission 1 offers, and the plan picks it: `release` wants a deploy workflow with a one-command rollback, and on a
   public repo no session builds or runs repo code on the owner's Mac. The Mac only creates the app and the token,
   with the three commands in Task 9, which the card names. Asked by name: a credential.
5. **Ruken's GitHub app may read `AutomataFrameworkExamples`**, if it does not already (`checkReachable` in
   RukenApp refuses a repo its installation does not hold, public or not). This one repository, contents read.
   Asked by name. Task 10.
6. **The uptime check waits.** `release` asks for one once a service is deployed, and names this server. The plan
   asks the owner to put it off to a queue item that must land before any example a player uses relies on the room
   server: it needs a Cloudflare cron and a GitHub token in a Worker (a new credential), no player depends on this
   server yet, and a timed call would keep waking a machine criterion 7 wants stopped when idle. Task 9 does not
   deploy until the owner has said yes to this, or the check is built. Asked by name: it sets a rule aside.

### Not in this plan, reported

- **The uptime check**, if the owner says yes to permission 6. It is not the plan's call.
- **Typecheck.** `CLAUDE.md` names `bun check`, but this repo has no such script and no `tsconfig.json` (queued by
  pull request #25). The plan adds none; commits say `Checked:` without it.
- **Spanish.** The game is English only, as the four small examples are. A game default the spike does not cover.
- **The feature map** (`docs/superpowers/features.md`) does not exist yet, so no journey is added to it.
- **The queue** lists this item as lane 2; the spec and this plan treat it as lane 3.
- **Lessons** in `REVIEW.md` and `history.md`: none are written yet, so none carry.

### Global constraints

- No change to Framework packages. Pinned versions stay `0.0.1-preview.16.sha-dfb9cf4`.
- Colyseus, exact versions, checked again with `npm view <name> version` on the day and written without a range:
  `@colyseus/core`, `@colyseus/ws-transport`, `@colyseus/schema` in `servers/test-room/package.json`;
  `@colyseus/sdk` in the root `devDependencies`. Read each package's own README and types in `node_modules` for its
  API; do not write it from memory.
- Copy, exact: **"Tap or press A to add one"**, **"Finding other players..."**,
  **"You're online. 1 player here."** / **"You're online. N players here."**,
  **"Can't reach other players. Playing alone."**, **"Try again"**.
- Only relative addresses in everything built. No service worker. No secret, no private game name.
- Every commit is by McThayDT, carries a `Checked:` line, and each check runs through
  `node .claude/hooks/check.mjs <name> -- <command>`. In cloud sessions `AUTOMATA_CHROMIUM=/opt/pw-browsers/chromium`.
- Browser cases wait on a condition, never on a sleep. Clocks and timers are passed in.
- Hashes (action commits, image digests) are read with a command, never typed.

### Patterns (owner rule, 2026-12-01)

- **Game Loop** and **Update Method:** the framework's `run()` owns the loop; `play.ts` is a pure `update` and `draw`.
- **Command:** `controls.json` names the actions `move` and `add`; keys, pad and touch all arrive as those actions
  through `readInputs` and `defaultBindings`. Nothing in the game reads a key or a button by itself.
- **Observer:** `room.ts` tells its subscribers when the room's view changes; the screen's top line subscribes.
- **State:** the room link is a small machine with three named states, `finding`, `online`, `alone`.
- **Adapter:** `colyseus.ts` wraps the Colyseus client behind `RoomHandle`, so the link is tested with a fake.
- **Dirty Flag:** the square's place is sent only when it changed, at most 10 times a second.

### Files

```
spikes/ruken-test-game/             the game's source
  index.html                        one screen: top line, canvas, number, button, "Try again"
  style.css                         a three-row grid, so nothing overlaps at any size
  main.ts                           wiring only: the one file that touches window and document
  vite.config.ts                    base './', outDir ../../ruken/test-game, assetsDir 'files', emptyOutDir, no sourcemap
  public/automata.json              id "ruken-test-game", size [320, 180], languages ["en"], content: controls
  public/controls.json              move (stick: arrows, stick:left, dpad), add (button: Space, Enter, button:0)
  src/config.ts                     where the room server is
  src/features/play/play.ts         the game: move the square, count on a fresh press
  src/features/save/save.ts         the number, kept with the framework's createSaves
  src/features/room/room.ts         the room link (State, Observer) and its top line
  src/features/room/colyseus.ts     the Colyseus client behind RoomHandle (Adapter)
  src/features/hud/hud.ts           the top line, the number and the two buttons, as DOM
ruken/test-game/                    the built folder Ruken copies (committed, never edited by hand)
servers/test-room/                  the room server, a workspace package named "test-room"
  package.json  protocol.ts  room.ts  room-server.ts  main.ts  Dockerfile  fly.toml
harness/ruken/stand-in.ts           Ruken's gate and play page, stood in for
harness/cases/ruken/*.ts            the journeys, as harness cases in piece 2
scripts/check-ruken-files.ts        Ruken's file rules, on a folder
scripts/check-ruken-built.ts        rebuilds and compares with the committed folder
scripts/check-fly-room.ts           the Fly app's machines: one, smallest, auto-stop, stopped when idle
tests/                              mirrors each of the above (bun)
.github/workflows/ci.yml, deploy.yml
docs/ruken-spike.md                 the findings; docs/ruken-spike-walk.md, the owner's steps
```

Changed files that exist today: `harness/pieces.ts` (a second piece), root `package.json` (scripts, one dependency,
lint ignore for `ruken/test-game/**`), `harness/ready.ts` (`types` gains `export`), `pnpm-workspace.yaml` (`servers/*`), `pnpm-lock.yaml`, `knip.json` (entries
for `spikes/` and `servers/`, ignore the built folder), `.claude/skills/verify/SKILL.md` and
`.claude/skills/this-repo/SKILL.md` (its layout names `spikes/`, `ruken/` and `servers/`), `.github/workflows/ci.yml`.

### Reaches (Graphify, Examples 7d965c9)

- `harness/pieces.ts` `pieces`: read by `harness/run.ts` `main()` and by `tests/harness/harness.test.ts` (every case
  in exactly one piece, at most 3 pieces). Both keep passing with a second piece.
- `harness/ready.ts` `launch`, `address`, `types` and `harness/profiles.ts` `profiles`: imported. Only `types`
  changes, by gaining `export`; its one reader today is `files()` in the same file. The other callers of that file
  are `harness/run.ts` and `harness/newcomer.ts`, and they see no change.
- `harness/cases.ts` `loadCases`: unchanged; it picks up `harness/cases/ruken/` by folder. Its test
  (`tests/harness/examples.test.ts`, "every example is played by a case") reads only `page` cases, so node cases do
  not disturb it. `smallExamples()` never sees `spikes/`, so "there are four" still holds.
- Journeys and screens that exist today: none change. New journeys: the eleven cases in Tasks 3 and 6.
- Framework and RukenApp: read only.

### Units

One implementer runs them in order; a unit waits on another where it reads its output.

| Unit | Waits on | Owns | Output | Its check |
|---|---|---|---|---|
| A. Workflows | spec merged (A takes #22's place among the 3 open) | `.github/workflows/` | pull request A | CI on A is green with `ruken` skipped; B's run is its proof |
| B. Stand-in | nothing | `harness/ruken/` | `startStandIn` | `tests/harness/ruken/stand-in.test.ts` |
| C. Room server | nothing | `servers/test-room/` | `startRoomServer` | `tests/servers/test-room/*.test.ts` |
| D. Game | C (protocol) | `spikes/ruken-test-game/` | the source | `tests/spikes/ruken-test-game/**` |
| E. Built folder | D | `ruken/test-game/`, two scripts | the folder | `pnpm check:ruken` |
| F. Journeys | B, C, E | `harness/cases/ruken/` | piece 2 | `pnpm test:ruken` |
| G. Fly check | nothing | `scripts/check-fly-room.ts` | the check | its bun test, then the deploy run |
| H. Deploy | pull request B merged, permissions 1, 4 and 6 | the Fly app | the host | criterion 7 in the deploy run |
| I. Walk and findings | H, permissions 2 and 5, the owner's own walk | `docs/ruken-spike.md` | pull request C | criteria 8 and 9 |

Three pull requests, because `build` lands a CI workflow change before the code that needs it and the findings
cannot be written before the walk: **A** workflows only (lane 3), **B** the implementation (lane 3, the one review),
**C** the findings (a doc, lane 1). B is built while A waits, and opens once A is merged, so its first run has the
`ruken` job. A's own run skips that job, so B's run is the first to use its container and steps: a fix to them is
another workflow-only pull request before B, never a change inside B.

### Review focus

What the spec implies but its criteria do not test. Each has its test in the task named.

1. **A key press on the focused button counts once.** Space or Enter with focus on the button reaches the game as
   the `add` action and would also click the button. Expected: the number goes up by exactly 1. Task 6.
2. **A browser that refuses storage or gamepads.** `localStorage` or `navigator.getGamepads` throwing (a strict
   frame, private browsing). Expected: the game loads and plays by keys and touch; nothing is kept. Task 6.
3. **A damaged or foreign save.** Text that is not this game's save in the slot. Expected: the number starts at 0 and
   the next add writes a good save. Task 5.
4. **The room going away mid-play, and a forgotten open tab.** The server stops, or a player sends nothing for 10
   minutes. Expected: "Can't reach other players. Playing alone.", the square still moves, and the server is left
   with nobody connected so Fly can stop it. Tasks 4 and 6.
5. **Rude messages to a public server.** Not numbers, places outside the field, a flood. Expected: ignored or
   clamped; more than 30 messages a second from one player are dropped; at most 64 players in all. Task 4.

---

### Task 1: The workflows (pull request A, lane 3)

**Files:** modify `.github/workflows/ci.yml`; create `.github/workflows/deploy.yml`. Nothing else.

- [x] `ci.yml`, job `plan`: a new output `ruken`, true unless `harness/cases/ruken` is clearly not found at the
  commit, written the way the `games` step is (only an HTTP 404 turns it off).
- [x] `ci.yml`, new job `ruken`: `needs: plan`, runs when `docs != 'true'` and `ruken == 'true'`, 15 minutes, in the
  container `mcr.microsoft.com/playwright:v1.65.1-noble` pinned by the digest Framework's `ci.yml` `browser` job
  uses (read it there, `--user 1001 --ipc=host`). Steps: checkout, pnpm, Node 24.21.0, bun 1.4.4,
  `pnpm install --frozen-lockfile`, `pnpm check:ruken`, `pnpm test:ruken`; on failure it uploads the cases'
  screenshots as an artifact. Actions pinned to the commits `ci.yml` already uses.
- [x] `ci.yml`, job `gate`: `needs` gains `ruken`; it must be `success` when it applies and `skipped` when it does
  not, as `games` is judged.
- [x] `deploy.yml`: `on: workflow_dispatch` only, with one optional input `rollback` (a Fly release, such as `v3`).
  `permissions: contents: read`. `concurrency: deploy-test-room`, never cancelled. One job, 25 minutes, that
  refuses any ref but `refs/heads/main`. Steps: checkout; flyctl from `superfly/flyctl-actions/setup-flyctl` pinned
  to a commit read with `git ls-remote`; then `flyctl deploy --remote-only --ha=false --config
  servers/test-room/fly.toml --dockerfile servers/test-room/Dockerfile .`, or with `--image <that release's
  image>` (from `flyctl releases --image --json`) when `rollback` is set; then `curl --fail
  https://<host>/health`; then `node scripts/check-fly-room.ts automata-examples-rooms --wait-stopped 900`.
  `FLY_API_TOKEN` comes from the secret and is never printed.
- [x] Open A as a draft with `## Lane` 3, `## Acceptance criteria`, `## Reaches`. Check: its own CI run is green and
  prints `ruken` as not applying. One review, then a merge commit under the standing merge permission.

### Task 2: Ruken's stand-in

**Files:** create `harness/ruken/stand-in.ts`, `tests/harness/ruken/stand-in.test.ts`.

**Produces:**

```ts
export const connectSources = (hosts: string[]): string            // ' https://h wss://h' for each, as Ruken writes it
export function gameHeaders(site: string, connect: string, secondsLeft: number): Record<string, string>
export type StandIn = {
  site: string                                   // http://127.0.0.1:<port>, the page that frames the game
  games: string                                  // http://localhost:<port>, a different site, as Ruken's games host is
  play(game: string, pass: string, search?: string): string   // the site's page framing /g-<game>/<pass>/
  strays: string[]                               // every request the games host got outside a valid /g-<game>/<pass>/
  close(): Promise<void>
}
export function startStandIn(options: {
  folders: Record<string, string>                // public id -> built folder; ids are 10 lower-case letters or digits
  passes: string[]
  connect: string                                // the literal connect sources; a case passes its local room's origins
}): Promise<StandIn>
```

`gameHeaders` returns exactly what `serveGameFile` and `commonHeaders` set at cf2f399:
`content-security-policy: frame-ancestors <site>; connect-src 'self' blob: data:<connect>`,
`cross-origin-resource-policy: same-origin`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`,
`x-robots-tag: noindex`, `cache-control: private, max-age=<secondsLeft>`. The games host answers `GET` and `HEAD`
only (405 otherwise), with Ruken's codes: 403 for a request whose `service-worker` header is `script`, for an unknown
pass and for a pass used on another game; 404 for a path that is not `/g-<id>/...` and for a missing file; 400 for a
name `normalizePath` refuses; 308 from `/g-<game>/<pass>` to the same with a slash; `index.html` for a folder; file types from `harness/ready.ts`
(export `types` for this). The site's page is one `<iframe allow="gamepad">` filling the window, with the `search`
passed on to the frame. The games host must answer at `http://localhost:<port>` in Chromium, which may try `::1`
first: listen on both loopback addresses.

- [x] Write `stand-in.test.ts` first, with real requests to a started stand-in over a two-file fixture folder:
  the header set above, equal by value; `connectSources(['a.example'])` is `' https://a.example wss://a.example'`;
  the 403s, the 404s, the 400, the 308 and a 405 for `POST`; a request to `/main.js` at the top of the games host lands in `strays`;
  a second pass serves the same files. Run `bun test tests/harness/ruken` and see it fail because the file is
  missing.
- [x] Write `stand-in.ts` until it passes. Commit.

### Task 3: The first journey, failing

**Files:** create `harness/cases/ruken/loads.ts`, `harness/ruken/play.ts` (the cases' shared helpers); modify
`harness/pieces.ts`, root `package.json`.

- [x] `harness/pieces.ts`: a second piece holding the three `loads` ids (Task 6 adds the rest), and its comment says
  piece 2 runs on a GitHub runner. `package.json` scripts: `"test:ruken": "node harness/run.ts --piece 2"`,
  `"build:ruken": "vite build spikes/ruken-test-game"`,
  `"check:ruken": "node scripts/check-ruken-files.ts ruken/test-game && node scripts/check-ruken-built.ts"`.
- [x] `harness/ruken/play.ts` produces, for every case:
  `openOnRuken(browser, profile, options: { room: string; pass?: string; game?: string; folders?: Record<string,
  string>; before?: (context) => Promise<void> }): Promise<{ page; frame; standIn; problems: string[]; close() }>`.
  It starts a stand-in on `ruken/test-game` (failing with "ruken/test-game is not there. Run pnpm build:ruken." when
  it is missing), opens the play page in the profile, waits for `window.__automata.ready` inside the frame, and
  collects into `problems` every console error, every page error, every `securitypolicyviolation` in the frame and
  every stray. Case files import the room server inside `run()`, never at the top, because `bun test` imports every
  case through `loadCases`. `room` is a local origin such as `http://127.0.0.1:4000`: it goes to the game as `room=` in the
  search and into the stand-in's `connect` as that origin and its `ws:` twin, so no case ever calls the real server. It also gives `padStandIn(context)`, written as Framework's `packages/shell/tests/lib/fixture.ts`
  `padStandIn` is: 17 buttons, 4 axes, `window.__pad`, `navigator.getGamepads` answering with it.
- [x] `loads.ts`, three node cases, `ruken/loads-on-phone`, `-tablet`, `-computer` (criterion 3), each with a room
  server in-process (Task 4; until then the case fails earlier): the first frame is drawn; the top line
  (`getByRole('status')`) reads "You're online. 1 player here."; `problems` is empty; no service
  worker is registered; and the measured boxes of the top line, the canvas, the number, the button and (when shown)
  "Try again" do not intersect, with the button at least 48 CSS pixels high.
- [x] Run `pnpm test:ruken`: it fails on the missing folder. That is the failing test the rest builds under. Commit.

The other cases, added in Task 6, all in `harness/cases/ruken/`: `ruken/keeps-save-across-pass`,
`ruken/save-kept-apart-by-game`, `ruken/pad-moves-and-adds`, `ruken/keys-move-and-add-once`,
`ruken/touch-drags-and-taps`, `ruken/two-players-see-each-other`, `ruken/alone-then-try-again`,
`ruken/plays-without-storage-or-pads`.

### Task 4: The room server

**Files:** create `servers/test-room/{package.json,protocol.ts,room.ts,room-server.ts,main.ts,Dockerfile,fly.toml}`,
`tests/servers/test-room/{protocol,room-server}.test.ts`; modify `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `knip.json`.

**Produces:**

```ts
// protocol.ts: no imports, shared with the game
export const ROOM_NAME = 'test'
export const MAX_PLAYERS = 8          // in one room
export const MAX_CONNECTED = 64       // on the whole server
export const MAX_MESSAGES_PER_SECOND = 30
export const IDLE_MS = 600_000
export const SENDS_PER_SECOND = 10
export const FIELD = { width: 320, height: 180, square: 16 }
export type Spot = { x: number; y: number }
export function spotFrom(value: unknown): Spot | null   // null unless x and y are finite numbers; else clamped into the field

// room-server.ts
export function startRoomServer(options: { port: number; now?: () => number }): Promise<{ port: number; close(): Promise<void> }>
```

The room's state is a map from session id to a `Spot`, as a Colyseus schema written with the package's
no-decorator form (`schema()`; `defineTypes` if this version has no `schema()`), so Node runs the file as it is.
A player joins at the middle (152, 82), sends `'move'` with a spot, and leaves the map on leave. The server answers
`GET /health` with `ok`, lets any origin reach matchmaking (a game's origin on Ruken is not known ahead), keeps no
data and writes no player's address to its log. `main.ts` is `startRoomServer({ port: Number(process.env.PORT ?? 2567) })`.

`fly.toml`: app `automata-examples-rooms`, `primary_region = "ord"`, one `[http_service]` with `internal_port =
2567`, `force_https = true`, `auto_stop_machines = "stop"`, `auto_start_machines = true`, `min_machines_running =
0`, a `/health` check, and `[[vm]]` `size = "shared-cpu-1x"`, `memory = "256mb"`. No volume, no secrets.
`Dockerfile`: `node:24-slim` pinned by a digest read from the registry, the workspace's lockfile, `pnpm install
--frozen-lockfile --filter test-room --prod`, `CMD ["node", "main.ts"]`; the build context is the repo root.

- [x] Before anything else, prove the pinned `@colyseus/core` and `@colyseus/ws-transport` start and take one
  `@colyseus/sdk` client under bun 1.4.4 (what `pnpm test` runs) and under Node (what Fly and the cases run). If
  bun cannot, `room-server.test.ts` starts the server as a Node child process instead, and the plan's tracking line
  says so.
- [x] `protocol.test.ts` first: `spotFrom` gives null for `null`, `'a'`, `{ x: 1 }`, `{ x: NaN, y: 0 }` and
  `{ x: Infinity, y: 0 }`; `{ x: -5, y: 999 }` becomes `{ x: 0, y: 164 }`; `{ x: 304, y: 164 }` is kept.
- [x] `room-server.test.ts` first, with two real `@colyseus/sdk` clients against `startRoomServer({ port: 0 })`:
  both see 2 players; a move by one reaches the other, clamped; a message that is not a spot changes nothing; the
  31st message inside one second (clock passed in) is dropped; a 9th player lands in a second room; the 65th
  connection is refused; a player silent for `IDLE_MS` (clock passed in) is removed; `/health` answers 200 `ok`;
  a matchmaking request with `Origin: http://localhost:1` is allowed; after `close()` the port is free.
- [x] Write the server until both pass (`bun test tests/servers`). Commit.

### Task 5: The game and its built folder

**Files:** create everything under `spikes/ruken-test-game/`, `scripts/check-ruken-files.ts`,
`scripts/check-ruken-built.ts`, `ruken/test-game/` (by the build), `tests/spikes/ruken-test-game/{play,save,room,
config}.test.ts`, `tests/scripts/check-ruken-{files,built}.test.ts`; modify root `package.json`, `knip.json`.

**Consumes:** `protocol.ts` (Task 4); from the pinned packages `run`, `clear`, `drawRect`, `Game`, `State`,
`content`, `Controls`, `defaultBindings`, `createSaves`, `readInputs`, `browserStore`.

**Produces:**

```ts
// play.ts
export type Play = { x: number; y: number; count: number; addWasDown: boolean }
export function makeGame(startCount: number, others: () => Spot[]): Game<Play>
// save.ts
export function counterSave(saves: ReturnType<typeof createSaves>): { load(): number; keep(state: State<Play>): boolean }
// room.ts
export type RoomView = { status: 'finding' | 'online' | 'alone'; players: number; others: Spot[] }
export type RoomHandle = { count(): number; others(): Spot[]; send(spot: Spot): void; leave(): void
                           onChange(fn: () => void): void; onLeave(fn: () => void): void }
export function createRoomLink(deps: { join(): Promise<RoomHandle>; now(): number; after(ms: number, fn: () => void): void
                                       joinTimeoutMs?: number }):   // 10_000 by default
  { start(): void; retry(): void; moveTo(spot: Spot): void; view(): RoomView; subscribe(fn: (view: RoomView) => void): () => void }
export function roomLine(view: RoomView): string
// colyseus.ts
export function colyseusJoin(endpoint: string): () => Promise<RoomHandle>
// config.ts
export const ROOM_HOST = 'automata-examples-rooms.fly.dev'
export function roomEndpoint(at: { hostname: string; search: string }): string
// hud.ts
export function createHud(doc: Document): { showCount(n: number): void; showRoom(view: RoomView): void
                                            onAdd(fn: () => void): void; onRetry(fn: () => void): void }
```

Decisions the signatures leave open:

- **play.ts.** The square starts at (152, 82) and moves 2 a tick by the `move` stick, kept inside the field. `count`
  goes up by 1 on the tick `add` goes from up to down. `draw` clears to `#1d2b53`, draws the others in `#29adff`,
  then the player's square in `#ffec27`. `others` is read in `draw` only, so `update` stays pure.
- **save.ts.** Slot `auto`. `load` gives the saved state's `game.count` when it is a whole number of 0 or more, else
  0. `keep` writes the whole state and says whether it was kept.
- **room.ts.** `start` goes to `finding` and joins; a join that resolves goes to `online`; one that rejects or
  passes `joinTimeoutMs` goes to `alone`; `onLeave` goes to `alone`. `retry` does `start` again, from `alone` only.
  There is no retry by itself, so an open tab never keeps waking the server. `moveTo` sends when the spot changed
  and 100 ms have passed since the last send. `roomLine` returns the spec's exact lines, "1 player" in the singular.
- **config.ts.** `roomEndpoint` gives `https://<ROOM_HOST>`, except that on the hostnames `localhost` and
  `127.0.0.1` a `room=` in the search wins, which is how the cases point the game at a local room.
- **hud.ts and index.html.** The top line is `role="status"`. The number and the buttons are real elements; "Try
  again" is hidden unless the status is `alone`. Space and Enter on the focused add button are stopped from
  clicking it (the keys already arrive as `add`); a click or a tap calls `onAdd`. `:focus-visible` draws a 3 pixel
  outline. `style.css` is a grid of three rows (top line, canvas, number with button), and the canvas is sized to its
  row with `width` and `height` at `100% !important` and `object-fit: contain`, because `run()` sizes a canvas to the
  whole window. That last point is a finding for Stage 1a.
- **main.ts.** In order: read `automata.json` for the game's id; `createSaves(browserStore(), id, Date.now)`;
  `counterSave(...).load()`; start the room link with `colyseusJoin(roomEndpoint(location))`; subscribe the hud;
  then `run(...)` with the page's own canvas, wrapping `update` as `examples/input/move-by-gamepad/main.ts` does.
  The wrapper reads inputs through `readInputs(controls, defaultBindings(controls), { events: window, pads })` where
  `pads` returns `[]` when `navigator.getGamepads` throws; turns a drag on the canvas into `touch('move', ...)` as
  `examples/input/move-by-touch/main.ts` does; turns `onAdd` into `touch('add', true)` then `touch('add', false)`;
  after each update keeps the save when `count` changed, shows the count and calls `moveTo`. It also sets
  `window.__room = () => link.view()` for the cases.
- **check-ruken-files.ts** exports `rukenFileProblems(files: { path: string; size: number; kind: 'file' | 'link' |
  'lfs' }[], texts: Record<string, string>): string[]` with Ruken's limits as named constants (1,500 files, 50 MB,
  400 MB, path length and the path rules of `normalizePath`: no empty, `.` or `..` part, no backslash), plus the
  spec's wider rule: no top-of-site address in `index.html` (an `src`, `href`, `action` or `poster` starting with
  one `/`), in CSS (`url(/`), or in JS (a quoted string starting with one `/` and ending in a file ending Ruken
  serves). Its command reads a folder, finding links with `lstat` and LFS pointers by their first line.
- **vite.config.ts** sets `build.assetsDir` to `files`. Vite's default, `assets`, is one of the folder names
  `scripts/check-content-license.ts` treats as content whatever the file ending, and the built folder is committed,
  so built scripts there would fail the `checks` job. A content notice there would wrongly mark MIT code as all
  rights reserved.
- **check-ruken-built.ts** exports `folderDifferences(a: string, b: string): string[]` (missing, extra, changed)
  and `contentFiles(paths: string[]): string[]`, the built paths for which `isContent` from
  `scripts/check-content-license.ts` is true. Its command builds into a temporary folder and fails, listing them,
  when it differs from `ruken/test-game/` or when `contentFiles` of the committed folder is not empty.

- [x] Unit tests first, each seen failing: `play.test.ts` (moves and stops at each edge; one count for a press held
  30 ticks; two for two presses); `save.test.ts` over an in-memory `KeyValue` (round trip of 3; empty slot gives 0;
  damaged text gives 0 and the next `keep` works; another game's save gives 0; a store that throws on `set` makes
  `keep` false and nothing throws); `room.test.ts` with a fake `RoomHandle` and a hand-moved clock (the three
  states; timeout; `retry` only from `alone`; `onLeave`; `moveTo` sends at most once per 100 ms and never an
  unchanged spot; `roomLine` for 1, 2 and `alone`); `config.test.ts` (`room=` honoured on `localhost`, ignored on
  `example.com`).
- [x] `check-ruken-files.test.ts` first: a good fixture passes, and one fixture per rule fails with that rule's
  words (no `index.html`, a link, an LFS pointer, 1,501 files, a 50,000,001 byte file, over 400 MB in all, a `..`
  path, `src="/main.js"`, `url(/a.png)` in CSS, `"/assets/a.js"` in JS). `check-ruken-built.test.ts`: equal folders
  give `[]`; a changed, a missing and an extra file are each named; `contentFiles` names `assets/a.js` and
  `files/a.png` and passes `files/a.js` and `index.html`.
- [x] Write the code until they pass. `pnpm build:ruken`, then `pnpm check:ruken` and
  `node scripts/check-content-license.ts` pass. Build twice into two
  temporary folders and show `folderDifferences` is empty; if Node 24 can be had in the container
  (`pnpm env use --global 24.21.0`), build with it too. A difference between CI's build and the committed one is
  fixed by pinning what differs, never by loosening the comparison.
- [x] `pnpm test:ruken`: the three `loads` cases pass. Commit the source and the built folder together.

### Task 6: The other journeys

**Files:** create the eight case files named in Task 3; modify `harness/pieces.ts`. Each case is written, seen
failing or passing for the right reason, and fixed in the game where it fails. A case that passes at once is shown
able to fail by breaking the code on purpose, then putting it back.

- [x] `ruken/keeps-save-across-pass` (criterion 4, computer): add one three times, open the same game under a
  second pass, and the number reads 3.
- [x] `ruken/save-kept-apart-by-game` (criterion 4): a copy of the built folder whose `automata.json` id is
  `other-game` is served as a second game on the same games host; after three adds in the first, the second reads 0.
- [x] `ruken/pad-moves-and-adds` (criterion 5, computer): the stand-in pad's left stick moves the square right and
  not up or down; button 0 pressed and let go adds exactly 1.
- [x] `ruken/keys-move-and-add-once` (criterion 5, review focus 1, computer): the case first clicks the game, as a
  person would, so the frame holds the focus (this case and every other that presses keys); arrows move the square; Tab reaches
  the button and its outline is at least 2 pixels and not `none`; Space adds exactly 1 and Enter adds exactly 1 with
  the focus on the button; after a mouse click the button shows no outline.
- [x] `ruken/touch-drags-and-taps` (criterion 5, phone and tablet): a CDP touch drag on the canvas moves the square;
  a tap on the button adds exactly 1. On `computer`, a mouse drag on the canvas moves the square too, and a click on
  the button adds exactly 1 (the owner's rule: mouse and the Mac trackpad are first class).
- [x] `ruken/two-players-see-each-other` (criterion 6): a room server in-process; one page on `computer` and one on
  `phone`; both read "You're online. 2 players here."; the first moves and the second's `__room().others[0]`
  follows within 2 seconds; `problems` stays empty, so the connection passed the stand-in's `connect-src`.
- [x] `ruken/alone-then-try-again` (criterion 6, review focus 4): with no server the line reads "Can't reach other
  players. Playing alone." and the square still moves; the server starts on the same port, "Try again" is pressed,
  and the line reads "You're online. 1 player here."; the server closes and the line returns to "Can't reach...".
  This case checks page errors and policy violations only: a refused connection is a console error by design.
- [x] `ruken/plays-without-storage-or-pads` (review focus 2): with `localStorage` and `navigator.getGamepads` made
  to throw before the game starts, it loads, the arrows move the square and Space adds 1, with no page error.
- [x] `pnpm test:ruken` passes whole, three times in a row. A case that fails once and passes again is a flake:
  record it in `docs/superpowers/flaky/` and fix it, never retry it. Commit.

### Task 7: The Fly check and the workflow tests

**Files:** create `scripts/check-fly-room.ts`, `tests/scripts/check-fly-room.test.ts`, `tests/workflows/ruken.test.ts`.

**Produces:** `machineProblems(machines: FlyMachine[]): string[]` and `allStopped(machines: FlyMachine[]): boolean`,
over the shape Fly's Machines API returns from `GET https://api.machines.dev/v1/apps/<app>/machines` (read Fly's
API page for the field names and for how a deploy token is sent in the request; do not write either from memory). The command reads that address with `FLY_API_TOKEN`,
prints one line a machine, fails on any problem, and with `--wait-stopped <seconds>` asks again every 15 seconds
until every machine is stopped or the time runs out.

- [x] `check-fly-room.test.ts` first: one `shared-cpu-1x` machine with 256 MB, auto-stop `stop`, auto-start on and
  no minimum running gives `[]`; and one problem each for two machines, 512 MB, a `performance` cpu, 2 cpus,
  auto-stop off, auto-start off and a minimum of 1. `allStopped` is true only when every state is `stopped`.
- [x] `tests/workflows/ruken.test.ts` first, reading the two workflow files as text: `gate` needs `ruken`; the
  `ruken` job's image and every `uses:` are pinned (a digest, a 40-character commit); `deploy.yml` has no trigger
  but `workflow_dispatch`, one `permissions:` block of `contents: read`, the `main`-only guard, `--ha=false`, and
  never echoes the token.
- [x] Write the script until both pass. Commit.

### Task 8: Verify, the pull request, the review (pull request B)

- [x] Fill `.claude/skills/verify/SKILL.md` for this repo's first screen: start (`pnpm install --frozen-lockfile`,
  `pnpm build:ruken`, a room server and a stand-in), the main screen, the journeys in a person's words, stop, and
  the failures met while building. Time one clean start with `date`.
- [x] Add `spikes/`, `ruken/` and `servers/` to the layout in `.claude/skills/this-repo/SKILL.md`.
- [x] Drive the game by hand through `verify` at the three sizes: move, add, reload, second page, stop the server,
  "Try again". Fix what a person would trip on.
- [x] `pnpm lint`, `pnpm knip`, `pnpm test`, `pnpm check:games`, `pnpm check:ruken`, `pnpm test:ruken`.
- [ ] Open B as a draft: `## Lane` 3, the spec's criteria 1 to 6 with the check that proves each, `## Reaches` from
  this plan made current, and the tests it adds. Delete the live-state file. One fresh reviewer; fix every
  Important finding; the same reviewer rechecks. Merge commit once green and the review passed, under the standing merge
  permission. Watch `main` after.

### Task 9: Deploy (waits on pull request B merged and permissions 1, 4 and 6)

- [ ] Check that the owner's yes to permission 6 is on record (or that the uptime check is built). Without it, stop
  here and report.
- [ ] On the owner's Mac through Remote Control, by the owner's typed word, three commands and nothing from the repo:
  `fly apps create automata-examples-rooms`,
  `fly tokens create deploy -a automata-examples-rooms -x 8760h | gh secret set FLY_API_TOKEN -R
  AutomataFramework/AutomataFrameworkExamples`, and `fly apps list` to read the name back. The token is never shown.
- [ ] `gh workflow run deploy.yml -R AutomataFramework/AutomataFrameworkExamples`, watched to its end. Criterion 7
  is this run: the health call, one smallest machine with auto-stop, then stopped when idle.
- [ ] Replace the Fly check's hand-written fixture with the real response (no token in it). Record the standing
  permission and the app in `history.md` through the coordinator.

### Task 10: The walk and the findings (pull request C; waits on permissions 2 and 5 and the owner's walk)

This repo is public, so no session plays the game, measures it or runs anything of it on the owner's Mac
(`release`, "Where work runs"). A session on the Mac does only the owner's account steps. Every play and every
measurement is the owner's, by hand, from written steps. A step the owner does not do is reported as not measured,
never as met.

- [ ] **Session, on the Mac, account steps only, by the owner's typed word:** Ruken's GitHub app is given this one
  repository (permission 5); on Ruken a new game is made from `AutomataFramework/AutomataFrameworkExamples`, branch
  `main`, folder `ruken/test-game`, with the one website `automata-examples-rooms.fly.dev`. It stays a draft and is
  never sent for review. The session stops at the game's page, before Play.
- [ ] **Session, in the cloud:** write the owner's walk as `docs/ruken-spike-walk.md`, numbered plain steps a
  drunk grandma could follow, each saying what to do, what should be seen and what to capture, and post it to the
  owner with the game's address. The steps, in order:
  1. On the Mac, start a screen recording, open the game's page on Ruken and press its test play. Stop the recording
     once the yellow square shows. (Loads; the first-frame time is read from this recording, in the cloud.)
  2. Press the big button three times, reload the page, press test play again. Screenshot the number.
  3. Plug in or pair the gamepad. Push the left stick, then press A. Then press each other button once and note any
     that opens something of Ruken's. Record the screen for this step.
  4. On the iPhone, in Safari, sign in to Ruken and open the same test play while the Mac still shows the game.
     Screenshot both screens showing "2 players here".
  5. On the iPhone, press the button three times, close Safari fully, open it again and open the test play.
     Screenshot the number. (Safari may keep a framed game's storage only for the session.)
  6. Drag a finger on the iPhone and watch the Mac: say whether the other square moved.
- [ ] **Owner, by hand:** the walk above, sending the screenshots and recordings in the thread.
- [ ] **Session, in the cloud:** read the first-frame time from the recording in step 1 (the frames between the
  press and the square), and each result from what the owner sent. The frame's real `permissions-policy` header and
  `allow` attribute are read from RukenApp's source by a session that has that repo, which the coordinator arranges;
  if none can, they are reported as not read.
- [ ] **Session, on the Mac, account step:** read Fly's bill for the app on the owner's Fly billing page. Over $5 a
  month: stop and report.
- [ ] Write `docs/ruken-spike.md` (criterion 9): the four, each pass, fail or not measured, with its evidence; where
  the stand-in matched Ruken and where it did not; that the pad half of criterion 5 is proven on Ruken only by the
  walk, because a stubbed pad answers whatever the frame's policy says; and every change Stage 1a needs, among them
  a rooms package, `run()` sizing a canvas to its container, saves in a framed game on Safari, and what Ruken's
  policy allows. Open C as a draft, lane 1, with the walk file; it merges on green. The owner's review of the
  finished result follows.

### How each criterion is proven

| Criterion | Proof |
|---|---|
| 1 Ruken's file rules | `check-ruken-files.test.ts`, and `pnpm check:ruken` on the committed folder in the `ruken` job |
| 2 Built folder is current | `check-ruken-built.ts` in the `ruken` job |
| 3 Loads like on Ruken | `ruken/loads-on-*` |
| 4 Save across a reload | `ruken/keeps-save-across-pass`, `ruken/save-kept-apart-by-game` |
| 5 Gamepad, keys, touch | `ruken/pad-moves-and-adds`, `ruken/keys-move-and-add-once`, `ruken/touch-drags-and-taps` |
| 6 Online room | `ruken/two-players-see-each-other`, `ruken/alone-then-try-again` |
| 7 Fly.io server | the deploy run's `check-fly-room.ts` steps |
| 8 On Ruken | the owner's walk by hand, Task 10 |
| 9 Findings | `docs/ruken-spike.md`, pull request C |
