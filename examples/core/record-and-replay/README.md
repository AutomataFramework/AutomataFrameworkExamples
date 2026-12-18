# Record and replay

A yellow square, three green gates and a red flag, in six languages. Walk with the arrow keys (or a gamepad's stick,
the on-screen stick under your thumb, or a finger held on the picture) through all three gates, then to the flag.
The point is replays: once you win, you can watch your round again.

- **The HUD counts the gates.** It reads "Gates 0 / 3" at the start and goes up by one at each gate. A gate you
  have passed turns dark.
- **The game slows down at the flag.** For a moment (20 ticks, a third of a second at full speed) it runs at half
  speed, then the win card comes up. With Less motion on, it does not slow.
- **The win card offers "Watch the replay"** as its main button, then "Play again" and "Main menu".
- **The replay plays the round back by itself.** The count goes up as it did and the stick is gone. A bar under the
  picture has play or pause, a line with a dot for each gate, the time, and Slow, Normal and Fast. Tap anywhere on
  the line, or drag its handle, to jump there. The cross where pause was (or Escape, B or the browser's Back) brings
  you back to the win card. Two buttons beside the cross save a picture of the moment, or the whole replay as a video.
- **Game speed is under Settings, Accessibility, Playing.** Accessibility opens as four drop-downs: Quick help,
  Seeing, Hearing and speech, and Playing. Set Game speed to 70% and the whole game is slower; nothing else changes.

The Portuguese, Japanese, Chinese and Korean words were written by a machine. No native speaker has checked them yet.

## How it was made

Everything the game does is in `main.ts`, and none of it is about replays.

**Things are entities.** The square is `walker`, `position2D` from `@automataframework/core` and a yellow `shape2D`
rectangle from `@automataframework/2d`; each gate is `gate` (passed or not), `position2D` and a green rectangle; the
flag is a red rectangle.

**The rest is in the store.** How many gates are passed is not a thing, so it is in the store: `state.game.gates`,
and `state.game.gatesShown`, the "2 / 3" the HUD shows, written together. `finishing` counts down the slow moment.

**A game needs only the button to get replays.** `screens/win.json` has a button that does `watch-replay`, shown
`when` `has-replay`. Because a screen has that button, the shell keeps each round (its inputs, from the state it
started in) and shows it again exactly, at any speed and from any moment. A game with no such button keeps nothing
and pays nothing.

**`checkpoint()` puts the dots on the line.** The game calls it at each gate, as a moment worth keeping. The shell
autosaves there, and the replay's line gets a dot at that moment. A game that never calls it gets a plain line.

**`slowMotion(0.5)` asks for a slow moment.** The game calls it on each tick the moment lasts, here the 20 ticks
before the win. It is not part of the state, so the round and its replay are the same with or without it; the
shell leaves it out when Less motion is on.

**How a game offers Game speed.** List a slider row with `"setting": "gameSpeed"` in a screen, here under the
Playing drop-down of `screens/access.json`. It goes from 50% to 100% in tens. A game that lists none always runs at
100%. Drop-downs are rows of `"type": "section"`, each with its own `items`.

**The game brings only its own words.** `messages/en.json` and the five beside it hold its name, the line on the
menu, "Gates" and "Move". Everything else on screen (the win card, the replay's bar, Accessibility) is the
framework's, in all six languages.

The files in `public/`, set up in `config/`, shown in `screens/`:

- `automata.json`: the name, the size (640 by 360), the six languages and the files.
- `config/controls.json`: one action, `move` (a stick), and the floating stick.
- `config/page.json`: the top bar's link, "Click to try" and the controls strip.
- `config/theme.json`: the menu colours for each palette. `onSky` gives the square a brighter shade against the dark sky.
- `screens/flow.json`: the menu, play, pause, the win card, Settings, Language, Accessibility and Colours.
- `screens/menu.json` (New game and Settings), `screens/pause.json` (Resume, Settings, Main menu),
  `screens/win.json` (Watch the replay, Play again, Main menu), `screens/settings.json` (Language and
  Accessibility), `screens/language.json`, `screens/access.json` (the four drop-downs), `screens/colours.json`,
  `screens/hud.json` (the gates).

To make your own: copy this folder, put your own game in `main.ts`, and keep the button in `screens/win.json`.

## Patterns

- **Game: Update Method** and **Game Loop**: `walk` and `pass` run once a tick, at whatever speed the loop is asked
  for; a tick is always the same length of game time, so speed never changes what happens. **Type Object** in its
  data form: each screen and the HUD are files the shell reads, not code.
- **Architecture: entity-component-system** (the square, the gates and the flag are their traits; the systems hold
  the rules), **event sourcing** (the shell keeps a round as its inputs from a first copy of the state, with a copy
  every 5 seconds, and finds any moment by playing forward from the nearest one) and **data-driven** (the words, the
  screens and the HUD are files).
- **Design: Command** (each input set is handed to the game again in the replay, and the bar's buttons, the keys and
  the pad call one table of commands), **Memento** (the copies of the state the replay jumps from), **State** (the
  replay is playing, paused or ended) and **Observer** (the HUD listens to the store, so the count follows the replay).
