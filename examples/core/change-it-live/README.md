# Change it live

A square catches stars, in six languages. Beside the game (under it in portrait mode) is the game's level
file: pick another file, or change its text, and the game changes while you play. Walk with the arrow keys (or a
gamepad's stick, the on-screen stick under your thumb, or a finger held on the picture).

- **Pick a file from the drop-down.** "Calm night" is the game's own level. "Busy day" has nine stars and a faster,
  smaller square. "Giant square" has a big slow one. The game does not start over: the square stays where it is, and
  the stars you caught stay caught.
- **Or change the text.** Write 9 for the speed on line 7, or another colour, and the game takes it as you type. The
  line under the text says "All good. The game is using this now."
- **A mistake is named in plain words, with its line.** "One with a mistake" writes the speed as a word:
  "Line 7: "speed" should be a number, not "fast". Write it like 4, with no quotes." Line 7 is marked beside the
  text. The game keeps the last good file until the text is right again.
- **The HUD counts the stars.** "Stars 1 / 3" is one caught of three. Catch them all and they come back.
- **Keys:** Tab reaches the drop-down, then the text. Keys pressed there are the text's, not the game's. Escape hands
  them back to the game.

The Portuguese, Japanese, Chinese and Korean words were written by a machine. No native speaker has checked them yet.
The mistake's sentence is the framework's, in English.

## How it was made

The game is `main.ts`. The page around it and the pane are `pane.ts`, and the files the drop-down offers are named
in `files.ts`.

**Things are entities.** The square is `walker`, `position2D` from `@automataframework/core` and a `shape2D`
rectangle from `@automataframework/2d`. Each star is `star` (its spot), `position2D` and a circle.

**The rest is in the store.** Which stars are caught is not a thing, so it is in the store: `state.game.caught`
(their spots), and `state.game.starsShown`, the "1 / 3" the HUD shows.

**The level is a kind of its own, with its shape written down.** `public/content/level.json` is a plain JSON file.
`public/content/kinds/level.json` says what a level holds, in plain JSON Schema: a sky colour, a square (speed 1 to
20, size 10 to 160, a colour) and stars (0 to 12, a colour). `automata.json` lists it under `"kinds"`. The schema
leaves out `format`, `id` and `kind`: every file has them, and they are checked first. `"examples"` gives the value a
fix shows ("Write it like 4"), and `"pattern"` says how a colour is written. `automata check` checks the level against
it, and so does the running game, with the same words.

**The game reads the file every tick.** `walk` reads the square's speed, size and colour from `content('level')`, so
a change shows on the next tick. Nothing about the file is copied into the state.

**`reload` fits what is in play to the change.** A game's systems can have a `reload` group. It runs once after a
file changed, between two steps, never inside one. Here it takes the stars still out away and puts back one at each of
the file's spots that is not caught yet, in the file's colour. A game with no `reload` group only reads the new file
from then on.

**The pane changes the file through one door.** `startGame` gives back `changeContent(id, text)`. The pane hands it
the text each time you pick a file or type. It answers `ok`, or the mistakes with their lines, and then nothing
changed. A changed file also drops the round kept for a replay; saves are not written.

**On your own computer, saving the file is enough.** Run your game with `npm run dev`, change
`public/content/level.json` in your editor and save: the running game takes it the same way. A mistake shows on a
card over the game, and goes when you save the file fixed. Players never see that card.

**The ready-made files are three versions of the one level file.** `public/ready-made/busy-day.json` and
`giant-square.json` each say `"id": "level"`, because a change goes to the file the game lists. The game itself never
reads them.

The files in `public/`, set up in `config/`, shown in `screens/`, made of `content/`:

- `automata.json`: the name, the size (640 by 360), the six languages, the level's kind and the files.
- `content/level.json` (Calm night) and `content/kinds/level.json` (its shape).
- `config/controls.json`: one action, `move` (a stick), and the floating stick.
- `config/page.json`: the top bar's link, "Click to try" and the controls strip; no "Turn your phone sideways",
  because upright the pane sits under the game. The pane gets at least 256 px beside the game or, on upright
  pages at least 594 px tall, below it so the full mistake fits.
- `screens/flow.json`: the menu, play, pause, Settings and Language.
- `screens/menu.json` (New game and Settings), `screens/pause.json` (Resume, Settings, Main menu),
  `screens/settings.json` (Language), `screens/language.json`, `screens/hud.json` (the stars).

To make your own: copy this folder, put your own kind in `content/kinds/`, list it in `automata.json`, and give your
game a `reload` group that says what a change does to the things already in play.

## Patterns

- **Game: Update Method** and **Game Loop**: `walk` and `catchStars` run once a tick and read the level as it is now.
  **Type Object**: a level is data with its shape in a file, not code.
- **Architecture: entity-component-system** (the square and the stars are their traits; the systems hold the rules),
  **ports and adapters** (`changeContent` is the one door a change comes in by: this pane is one adapter, the dev
  server's file watch another), **pipes and filters** (every file, at start or changed, goes through the same check:
  read, first three lines, its kind's shape) and **data-driven** (the level, the words, the screens and the HUD are
  files).
- **Design: Observer** (the `reload` group runs when a change is taken; the HUD listens to the store) and
  **validation at the boundary** (a file is checked where it comes in, so the game only ever sees a good one).
