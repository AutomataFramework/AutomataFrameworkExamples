# Open a window

The smallest game there is: a window opens and plays by itself. Three balls bounce around it, and a counter at the top
says how many seconds it has run. Escape, or the pause button, stops it; Resume starts it again. On a phone held
upright, it first asks you to turn the screen sideways; "Play upright anyway" plays it as it is.

## How it was made

Everything is in `main.ts`, plus a few small files in `public/` and one word file.

**The loop.** The framework owns the clock. 60 times a second it runs one tick: every system in the `update` group,
in the order listed. As often as the screen can, it draws a frame: the game's `draw`, then the `draw` group. A slow
phone and a fast computer run the same ticks, so the balls move the same on both. The game never reads the time: the
seconds come from `state.tick`, the tick count the framework hands it.

**Things are entities.** Each ball is one entity in the game's world (Koota), with three traits:

- `position2D` from `@automataframework/core`, where it is;
- `speed`, made in this file with `trait('speed', { x: 0, y: 0 })`, how far it moves each tick;
- `shape2D` from `@automataframework/2d`, a filled circle, which the 2d draw system (`drawSet2D`) draws.

The `spawn` system makes them once, at the start. The `move` system moves them every tick with
`state.world.query(position2D, speed).updateEach(...)`. Give every trait a name: saves and replays call it by that name.

**The rest is in the store.** The game's other numbers are not things, so they are not in the world. Here there is
one, `seconds`. Read it as `state.game.seconds`, and change it with `state.store.setKey('seconds', 3)`: listeners
such as the HUD hear the change. The `count` system writes it only when it changes, once a second.

**The page around it** is one line, `startGame(game)` from `@automataframework/shell`, and the files in `public/`
(how the game is set up is in `config/`, what the player sees is in `screens/`, and what the game is made of, such
as levels, would go in `content/`):

- `automata.json`: the name, the size (320 by 180), the language and the files. `"start": "play"` opens straight into
  the game, with no menu.
- `config/page.json`: turns the flashing-lights warning off, since nothing here flashes.
- `screens/flow.json`: play, and pause.
- `screens/hud.json`: the seconds at the top. The shell adds the pause button.
- `screens/pause.json`: the pause screen, with Resume.

The words "Open a window" and "Seconds" are in `messages/en.json`; `automata()` in `vite.config.ts` brings them in.

To make your own: copy this folder, change what `spawn` makes and what `move` does, and keep your numbers in the store.

## Patterns

- **Architecture: layered** (the shell runs the page and calls the game; the game knows nothing of the page) and
  **entity-component-system** (a ball is its traits; the systems hold the rules).
- **Design: dependency injection.** The clock is the framework's: it hands the game each tick, so the game is the same
  on any device and in a replay.
- **Game: Game Loop** (fixed ticks, apart from drawing) and **Update Method** (each system runs once a tick).
  **Double Buffer** is not in the game's code: the browser draws each frame whole before it shows it, so the example
  adds none.
