# Save and come back

A yellow square and a pink star. Walk with the arrow keys (or a gamepad's stick, or the on-screen stick, or hold a
finger or the mouse where you want to go). Touch the star to collect it; a new one shows somewhere else. The number at
the top counts the stars. The point is saving: the game keeps your play when you leave, and you can keep a few saves
of your own.

- **A star is a checkpoint.** Each star saves the game by itself, into the Autosave. A small turning ring shows in the
  corner while it saves. Pausing does not save.
- **Come back after a reload.** Collect a star, reload the page, press Continue: "Your saves" shows the Autosave on
  top, with a small picture of the game as it was, the stars, and how long you have played. Pick it, and the square
  is where it was.
- **Save and Load from pause.** Pause, then Save: "Save your game" shows Save 1, Save 2 and Save 3. An empty slot saves
  at once; a slot that holds a save asks first. Load shows "Your saves"; if you have played since your last save, it
  asks first.
- **Several saves side by side.** The Autosave is always first, then your own saves, the newest first.
- **Delete a save.** The bin beside a save asks first; "Delete" empties that slot.
- **Leaving asks first.** Main menu, when you have played since your last save, asks before you lose it.

## When the game saves

- **By itself, into the Autosave only:** at a checkpoint (here, each star), at the start of the next episode in a game
  that has episodes, and when the page is hidden or closed in play.
- **By the player's hand, into Save 1 to 3:** from pause, Save.
- **Never** on pause, and never after a win or a lose. A new game takes no slot.

## How it was made

The game runs in `main.ts`. The framework handles saving. The game only says when a moment is worth keeping.

**Things are entities.** The square is one entity in the game's world (Koota) with `position2D` from
`@automataframework/core`, `shape2D` from `@automataframework/2d`, and `walker` (how fast it walks), made here. The
star is a second entity: `position2D`, a pink `shape2D` circle, and `star`.

**The rest is in the store.** How many stars were collected is not a thing, so it is in the store: read it as
`state.game.stars`, write it with `state.store.setKey('stars', ...)`. The HUD (`screens/hud.json`) and every save card
show it.

**A checkpoint is one call.** In the `collect` system, when the square touches the star, the game counts it, calls
`checkpoint()` from `@automataframework/core`, and moves the star on. At the end of that step the shell writes the
Autosave: the game's state, a 160 by 90 picture of the game, and the time played. `checkpoint()` never touches the
state, so a replay is the same with or without it.

**The star's place comes from the game's dice.** In `stars.ts`, `somewhere` keeps each star at least three square
widths from the square's center, so one catch counts once. It rolls with `random(state)` from core. A save keeps
the seed, so collecting the same star from the same spot after a load puts the next star in the same place.

**The screens are files.** `screens/pause.json` lists Save and Load; `screens/save.json` is `{ "type": "list", "from":
"saves", "does": "save" }` and `screens/saves.json` the same list without `"does"`. Each list's `details` says what a
card's small line shows: `{ "label": "stars", "shows": "game.stars" }`. The words on these screens ("Save", "Load",
"Save your game", "Your saves", the questions) are the shell's own, in English and Spanish.

**File buttons are off.** This game lists no "Save a copy to this device" and no "Bring in a save", because games
rarely do. A game that wants them adds two buttons to `screens/saves.json`:
`{ "type": "button", "id": "export", "label": "exportSave", "does": "export-save" }` and the same with `"import"`,
`"importSave"` and `"import-save"`.

The files in `public/`, set up in `config/`, shown in `screens/` (this game has no `content/`):

- `automata.json`: the name, the size (640 by 360), the language and the files.
- `config/controls.json`: one action, `move` (a stick).
- `config/page.json`: the top bar's link, "Click to try" and the controls strip.
- `screens/flow.json`: the menu, play, pause, "Save your game" and "Your saves".
- `screens/menu.json` (Continue only when there is a save, and New game), `screens/pause.json`, `screens/save.json`,
  `screens/saves.json`, `screens/hud.json`.

The words the game brings (its name, the line on the menu, "Stars", "Move") are in `messages/en.json`.

To make your own: copy this folder, call `checkpoint()` wherever your player reaches something worth keeping, and
list in `details` what your save cards should say.

## Patterns

- **Game: Update Method** and **Game Loop**: `walk` and `collect` run once a tick; play time is counted once per tick
  that ran, so a menu or a pause is not play. **Dirty Flag**: `checkpoint()` only marks the step, and the shell saves
  once at its end, however many stars were caught; the saves list draws again only when a save changes.
- **Architecture: entity-component-system** (the square and the star are their traits; the systems hold the rules),
  **data-driven** (which screens save and load is in files) and **ports and adapters** (core's saves read and write
  through a small key-value port; the browser's storage is its adapter).
- **Design: Memento** (a save is the game's state taken out and put back, without the screens knowing its inside),
  **Repository** (the four slots: list, read, write, delete), **Observer** (the saving sign hears the shell's `saved`
  event; the HUD and the cards listen to the store) and **Facade** (the shell hands the screens one host).
