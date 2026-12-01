---
name: verify
description: Use when a change alters what the product does, before calling it done and before each commit that changes behavior: starts this repo's app or game from a clean checkout and drives it the way a person would.
---

# Verify

The examples, and the Ruken test game: a square to move, a number to add to, and an online room, played inside a stand-in for Ruken's game page.

## Start it

From a clean checkout in a cloud container, in order. First pick the Node version (or other runtime) that `engines` in `package.json` asks for. Then install, build, and start every stand-in for an outside service (a database, payments, mail, sign-in), never the real one.

```bash
export AUTOMATA_CHROMIUM=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome   # Node 24 in CI; Node 22 also runs it
pnpm install --frozen-lockfile
pnpm build:ruken      # builds spikes/ruken-test-game into ruken/test-game/
pnpm serve:ruken      # the room server (port 2567, or ROOM_PORT) and Ruken's stand-in, never the real ones
```

It is ready when `pnpm serve:ruken` prints a `Play:` address and a `Second pass:` address. Last clean start, timed with `date` before and after: under 1 second (17:29:05 to 17:29:05 UTC, from start to the addresses printed), on commit 97aa74d.

## Drive it

Open it in a real browser: the Chromium and Playwright the container already has (`require('playwright')`, then `chromium.launch()`), at the sizes the change affects (see "Shoot what the change touches" in `visual-check`). Tap, click, type and press keys the way a person would, and find things by their label or role. Take a screenshot at deviceScaleFactor 1 for your own check, and save it in the scratchpad, never in the repo. The main screen, what it shows and how to use it:

Open the `Play:` address: the stand-in's page frames the game from another site, as Ruken does. Inside the frame, top
to bottom: the room line ("You're online. 1 player here."), "Try again" (shown only when playing alone), the dark blue
game with a yellow square (other players are light blue), the number, and the big "Tap or press A to add one" button.
Reach inside with `page.frameLocator('iframe')`.

## The journeys

One line each, from a person's side: where it starts, the steps, and what they see at the end.

- Move: click the game, hold an arrow (or drag on it, or push a pad's left stick): the square moves that way.
- Add: press the button, Space, Enter or a pad's A: the number goes up by exactly one.
- Keep: add, reload, or open the `Second pass:` address: the number is still there.
- Together: open the game twice: both read "2 players here" and each sees the other's square move.
- Alone: stop the server: the line reads "Can't reach other players. Playing alone." and the game still plays; start
  it again and press "Try again": back online.
- All of these run as `pnpm test:ruken` (piece 2 of the harness).

## Stop it

Stop every server it started and clear what it wrote, so the next run starts clean.

Ctrl+C on `pnpm serve:ruken` closes the stand-in and the room server. The game keeps its number in the browser
profile only, so a new browser context starts at 0.

## When it breaks

A step that breaks or flakes is fixed in this skill first. Each known way a start or a step fails, what it looks like, and the fix:

- A 404 on the play page with no address: the browser asked for a favicon. The stand-in's page has an empty icon.
- A tap right after a fast drag does nothing: Chromium spends it stopping the fling. Rest the finger before lifting.
- A mouse click on the button keeps the focus ring when Tab focused it first: click the game, then the button.
- `EADDRINUSE` on 2567: a room server is still running; stop it or set `ROOM_PORT`.
