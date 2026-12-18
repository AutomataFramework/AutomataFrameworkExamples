# Settings for everyone

A yellow square on a floor. Walk with the arrow keys (or a gamepad's stick, or the on-screen stick), jump with Space
(A on a pad), run with Shift (X on a pad). The number at the top counts the jumps. The point is the Settings: a player
sets the game up for their own hands and eyes, and the game's own code never reads a setting.

- **A splash that holds.** The game opens on its name. For 2 seconds a press does nothing and nothing says how to skip;
  then "Tap or press any key to skip" shows; at 4 seconds it moves on by itself.
- **Ready-made layouts.** Settings, Controls has two drop-downs, closed at first. "Ready-made layouts" flips between
  "Normal", "Letter keys" and "Easier", shows the keys each one gives, and "Use this layout" uses it. Easier makes Run a
  tap (one press on, the next off) and lets a jump pressed a moment before landing still count.
- **Up to three keys an action.** "Your keys" ("Your buttons" after a pad) shows each action's keys; "Add a key" gives
  it another. A line under them says what each change did. "Put Jump back" undoes one row.
- **Colours.** Settings, Colours offers "Red is hard to see", "Green is hard to see" and "Blue is hard to see", for eyes
  that mix colours up. The square uses a brighter shade of the menu colour so it stands out against the dark sky.
- **Dyslexia-friendly letters.** One switch puts every word of the menus and the HUD in OpenDyslexic.
- **On-screen buttons.** On a touch screen they fade to 30% two seconds after the last touch and come back at the next.
  A slider, "How much the buttons show", sets their strength. "Move the on-screen buttons" places them on a grid, with
  Save and Cancel.
- **Sections that follow the device.** The slider and "Move the on-screen buttons" show only on a touch screen; the
  keys under Controls show only where there are keys or a pad.
- **Back is Back.** The browser's Back button, or a phone's Back gesture, closes the screen on top.

## How it was made

Everything the game does is in `main.ts`. Everything a player can set is switched on by small files in `public/`; the
framework does the rest.

**Things are entities.** The square is one entity in the game's world (Koota) with four traits: `position2D` from
`@automataframework/core`, `shape2D` from `@automataframework/2d`, and two made here: `walker` (how fast it walks) and
`jumper` (how fast it falls, and whether it stands). The floor is drawn, not a thing: `draw` paints it across all the
screen shows (`view2D()`), so a phone held upright or a wide window shows more floor, never an empty strip.

**The rest is in the store.** How many jumps there were is not a thing, so it is in the store: read it as
`state.game.jumps`, write it with `state.store.setKey('jumps', ...)`. The HUD listens to it.

**Three actions.** `public/config/controls.json` names `move` (a stick), `jump` and `run` (buttons; `run` has
`"canTap": true`, so a layout may make it a tap). The `walk` system reads `stick('move')` and `isDown('run')`; the
`jump` system asks `takePress('jump')`, and only while the square stands. `takePress` is true once a press, on the tick
it is asked; when a layout gives Jump an early time, a press made up to that long before still counts. The game asks
it only where a jump can happen, so a press in mid-air waits for the landing instead of being lost.

**Layouts are rows of data.** The controls file's `layouts` list: the first is the file's own ("Normal"); "Letter keys"
gives other keys; "Easier" gives `"tap": ["run"]` and `"early": { "jump": 0.2 }`. The Controls screen
(`screens/controls-screen.json`) folds them into two `section` rows: "layouts" holds
`{ "type": "list", "from": "layouts" }` and "keys" holds the actions' `{ "type": "list", "from": "controls" }`. Below
them, Tap instead of hold and "Move the on-screen buttons" stay plain rows. The choice is kept on the device.

**The splash** is a flow state in `screens/flow.json` with `"skipAfter": 2000` and `"after": 4000`. The flow check
refuses a `skipAfter` that is not less than `after`.

**Colours and letters** are on Settings and its Colours screen: `{ "type": "list", "from": "palettes" }` draws the four
palettes, and `{ "type": "switch", "setting": "readableFont" }` the letters. The shell ships no font, so `main.ts`
imports OpenDyslexic (`@fontsource/opendyslexic`, open licence, OFL-1.1) as a game imports any font. The switch shows
only on a page that has the font, and the browser fetches the font's files only once it is on.

**Sections follow the device** with `when` on a screen item: `"has-touch"` on the slider and on "Move the on-screen
buttons". `"has-pad"` and `"has-keys"` work the same way.

The files in `public/`, set up in `config/`, shown in `screens/` (this game has no `content/`):

- `automata.json`: the name, the size (640 by 360), the language and the files.
- `config/controls.json`: the three actions and the three layouts.
- `config/page.json`: the top bar's link, "Click to try" and the controls strip; the flashing-lights warning is off.
- `screens/flow.json`: the splash, the menu, play, pause, Settings, Colours, Controls and "Move the on-screen buttons".
- `screens/splash.json`, `screens/menu.json`, `screens/pause.json`, `screens/settings.json`, `screens/colours.json`,
  `screens/controls-screen.json`, `screens/move-controls.json`, `screens/hud.json`.

The words the game brings ("Walk", "Jump", "Run", the layouts' names and lines, the line on the menu) are in
`messages/en.json`; the rest ("Use this layout", the palettes' names, "Dyslexia-friendly letters") are the shell's.

To make your own: copy this folder, name your actions and layouts in `controls.json`, and keep only the screen items
you want.

## Patterns

- **Game: Command.** Each action is a command; a layout or a remap changes which inputs give it, never the game.
  **Type Object**: a layout is a row of data, not a class. **State**: the flow, with a timed splash. **Update Method**
  and **Game Loop**: `walk` and `jump` run once a tick, and `takePress` reads that tick's recorded inputs, so a replay
  jumps on the same tick. **Observer**: the HUD and the screens listen to the store and the settings.
- **Architecture: entity-component-system** (the square is its traits; the systems hold the rules),
  **data-driven** (every setting is switched on by a file) and **layered** (the shell reads the devices and shows the
  screens; the game knows nothing of either).
- **Design: Decorator** (a palette is laid over the theme's colours), **Memento** (the on-screen buttons' draft: Save
  keeps it, Cancel puts it back), **Chain of Responsibility** (Back: a dialog, then the screen, then the page) and
  **Adapter** (each device into the same actions).
