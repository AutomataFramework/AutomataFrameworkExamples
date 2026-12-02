# Move with anything

One yellow square. Move it with whatever you have: hold a finger on the screen, push a gamepad's stick, press the
arrow keys, hold the mouse on the picture, or scroll with two fingers on a trackpad. Space, a gamepad's A, a right
click (or Control and a click on a Mac), or the round button on a touch screen changes its colour. The number at the
top counts the changes. Controls, on the menu or the pause screen, moves any of them to another key or button.

## How it was made

Everything is in `main.ts`, plus a few small files in `public/` and one word file.

**Actions, not devices.** The game never asks which device was used. `public/config/controls.json` names two actions:

- `move`, a stick: the four arrow keys, a gamepad's left stick or its d-pad, and a two-finger scroll (`"mouse":
  ["scroll"]`);
- `paint`, a button: Space, a gamepad's first button (A), and a right click (`"mouse": ["click:right"]`; a Mac's
  Control and a click counts as one).

The framework reads every device into those two actions, 60 times a second. The game reads them with three plain
calls from `@automataframework/core`: `stick('move')` (a push from -1 to 1 each way), `wasPressed('paint')` (true only
on the tick it goes down, so holding it changes the colour once) and `isDown(...)`. Because the game only knows
actions, a player can move them to other keys in Controls, and nothing in the game changes.

**The finger and the mouse on the picture.** A finger or a mouse button held on the game's picture is the built-in
`pointer` action: `isDown('pointer')` while it is held, and `stick('pointer')` is where, in the game's own pixels. The
`move` system walks the square toward it. On a touch screen the shell also shows an on-screen stick and a round
button for every action; "Move the on-screen buttons", under Controls, lets the player place them.

**Things are entities.** The square is one entity in the game's world (Koota), with three traits: `position2D` from
`@automataframework/core`, `shape2D` from `@automataframework/2d` (a filled square the 2d draw system draws), and
`mover`, made here with `trait('mover', { speed: 4 })`. The `move` system finds it with
`state.world.query(mover, position2D)`; the `paint` system with `state.world.query(mover, shape2D)`.

**The rest is in the store.** How many times the colour changed is not a thing, so it is in the store: read it as
`state.game.changes`, write it with `state.store.setKey('changes', ...)`. The HUD listens to it, and the colour comes
from it, so a save or a replay brings back the same colour.

**Remapping is files, not code.** The menu and the pause screen open Controls (`screens/controls-screen.json`): a
`list` of the actions from `controls.json`, each a row that reads, for example, "Change colour: Space". Tap a row, then
press the new key, pad button or mouse button. "Put the controls back" undoes every change. The choice is kept on the
device. Escape and Tab can never be taken: they pause and move between buttons.

The page around it is `startGame(game)` from `@automataframework/shell` and the files in `public/`. How the game is
set up is in `config/`, what the player sees is in `screens/`, and what the game is made of would go in `content/`
(this one has none):

- `automata.json`: the name, the size (640 by 360), the language and the files.
- `config/controls.json`: the two actions, as above.
- `config/page.json`: turns the flashing-lights warning off, since nothing here flashes.
- `screens/flow.json`: the menu, play, pause, Controls and "Move the on-screen buttons".
- `screens/menu.json`: one line on how to play, New game and Controls.
- `screens/pause.json`, `screens/controls-screen.json`, `screens/move-controls.json`, `screens/hud.json`.

The words ("Move", "Change colour", the line on the menu) are in `messages/en.json`.

To make your own: copy this folder, name your actions in `controls.json`, and read them in your systems with `stick`,
`isDown` and `wasPressed`.

## Patterns

- **Game: Command.** Each action is a command, and the bindings say which keys, pad buttons and mouse buttons give it,
  so a remap changes the bindings and never the game. **Update Method** runs `move` and `paint` once a tick, and
  **Game Loop** reads the inputs once a tick, so a press that came and went between two ticks still counts once.
- **Architecture: entity-component-system** (the square is its traits; the systems hold the rules) and **layered**
  (the shell reads the devices and shows the screens; the game knows nothing of either).
- **Design: Adapter.** Each device (keys, pad, touch, mouse, trackpad) is adapted into the same actions, and
  **Observer** for the HUD, which listens to the store.
