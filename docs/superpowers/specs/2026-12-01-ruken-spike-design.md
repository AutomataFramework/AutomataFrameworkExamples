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
8. **On Ruken (owner's walk, with a session driving the owner's Mac where it can):** the game loads in Ruken's test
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

To be added by the plan session (superpowers writing-plans), then audited by a fresh session.
