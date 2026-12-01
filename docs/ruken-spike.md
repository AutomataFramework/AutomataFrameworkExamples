# Stage 0 spike: a test game on Ruken (findings)

The question: can a game made with the framework load on Ruken, keep a save across a reload, take a gamepad and
join an online room? Plan and spec: `docs/superpowers/specs/2026-12-01-ruken-spike-design.md`. Written 2026-12-01.

## The four, in short

| Check | In CI, in Ruken's stand-in | On Ruken itself |
|---|---|---|
| Loads | Pass: `ruken/loads-on-phone`, `-tablet`, `-computer` | **Pass** on the Mac (Dia): first load 3.08 s to the frame loaded, 0.89 s after a reload |
| Keeps a save across a reload | Pass: `ruken/keeps-save-across-pass`, `ruken/save-kept-apart-by-game` | **Pass** on the Mac: 3 stayed 3 after a reload. iPad Safari: **not tested** |
| Takes a gamepad | Pass with a stand-in pad: `ruken/pad-moves-and-adds` (also keys and touch) | **Not tested, assumed to pass** (the owner's choice). Ruken's frame does allow `gamepad` |
| Joins an online room | Pass: `ruken/two-players-see-each-other`, `ruken/alone-then-try-again` | **Pass** for one player ("You're online. 1 player here."). Two devices: **not tested, assumed to pass** |

"Assumed to pass" is the owner's word (2026-12-01 19:31 UTC): "assume they pass, but mark that we didn't actually
do it". Nothing in this file counts those as proven.

## Evidence

- **Build and checks:** pull requests #27 (CI `ruken` job, deploy workflow) and #29 (game, built folder, room
  server, stand-in, 11 journeys), both merged. #29's CI on `ad10cba`: the `ruken` job passed `check:ruken` (20 files,
  the built folder matches a fresh build) and 11 of 11 cases.
- **Room server (criterion 7):** deploy run 46708502459 from `main` `4ffb136`: one `shared-cpu-1x` machine, 256 MB, in
  `ord`, auto-stop `stop`, no minimum running. `check-fly-room.ts --wait-stopped 900` saw it stop by itself at
  18:03:41 UTC, about 7 minutes after the deploy. `/health` answered 200 at 18:35 UTC (the machine woke on request).
- **On Ruken (Mac, Dia, 2026-12-01 about 19:10 UTC),** test play at `ruken.io/make/automata-test-game/play`:
  - Top line "You're online. 1 player here."; the yellow square in the dark blue field; count 0.
  - First open: the game's frame finished loading at 3.08 s. After a reload: frame at 0.56 s, page at 0.60 s, game on
    screen by 0.89 s at the latest. The frame opened alone: first paint at 0.92 s. These are browser timings, not a
    frame-by-frame count from a recording.
  - Three presses of the button, a reload: the number read 3.
  - The console showed no error, no refused connection and no policy message.
  - Screenshots kept on the owner's Mac (`~/Developer/Business/Automata/ruken-walk/`), not in this public repo.

## Ruken's frame, as read on the live page

- `allow="gamepad; fullscreen; autoplay; clipboard-write; web-share"`, `sandbox="allow-scripts allow-same-origin
  allow-pointer-lock"`.
- `permissions-policy`: gamepad, fullscreen, autoplay, clipboard-write and web-share for the game's own origin only;
  camera, microphone, geolocation, payment and usb off.
- `content-security-policy`: framed only by `ruken.io` and `ruken.ruken-beta.workers.dev`; `connect-src 'self' blob:
  data: https://automata-examples-rooms.fly.dev wss://automata-examples-rooms.fly.dev`. This matches the stand-in's
  `connect-src`; the stand-in's `frame-ancestors` names one site where Ruken names two.
- `cross-origin-resource-policy: same-origin`, as the stand-in sends.

Where the stand-in differs from Ruken: its passes are valid for every game (Ruken binds a pass to a game), its iframe
has no `sandbox` attribute and allows only `gamepad`, and it sends no `permissions-policy`.

## Not measured

- A real gamepad on Ruken, including which buttons Ruken keeps for its own menu.
- A second real device in the room, and a drag on it seen on the other screen.
- Safari on iOS or iPadOS keeping a framed game's number after Safari is closed (the owner has an iPad, not an iPhone).
- The first-frame time from a screen recording (the timings above are the browser's own).
- Fly's bill for the app. The machine stops when idle, so it should stay well under the $5 a month the owner set;
  read the bill before relying on that.

## What Stage 1a needs from the framework

- **A rooms package.** The game's Colyseus link (`spikes/ruken-test-game/src/features/room/`) is a small State machine
  behind an Adapter. It belongs in the framework, with the room server's protocol shared the same way.
- **`run()` should size its canvas to its container,** not the window. The test game overrides it with
  `width: 100% !important` so the page's other rows fit.
- **Saves in a framed game on Safari.** Not measured here. Test it on the iPad before a game relies on it.
- **Ruken's frame allows what a game needs:** gamepad, fullscreen, pointer lock. A game reaches only the hosts its
  maker lists (up to 5), so a framework game must name its room host at build time.
- **Touch:** a tap right after a fast drag is spent by Chromium stopping the fling. Worth watching in real games.

## What setting it up on Ruken took (for the next game)

- Ruken's GitHub app (GH-To-RKN) installed on the AutomataFramework org with read access to this repo only. Linking
  it from Ruken failed for one GitHub account ("GitHub didn't connect") and worked when the owner linked it.
- Ruken's form wants an upright and a wide video (10 to 30 s). The test game uses 12-second placeholders, fine for a
  draft that is never sent for review.
- The owner accepted Ruken's Maker agreement (version 3) by hand.
- The game is a draft, "Ready to send", never sent for review: `ruken.io/make/automata-test-game`.
- The Android emulator on the owner's Mac does not start under the Remote Control session's sandbox.
