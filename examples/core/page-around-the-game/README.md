# The page around the game

Everything a player sees before and around the game, with almost no game inside: three dots that bounce, and a count
of the seconds played. Open it and you get, in this order:

1. **Turn your screen sideways** (on a phone held upright), with "Play upright anyway".
2. **Pick your language**: English or Español. Every word after this, the game's own included, is in that language.
3. **The loading bar**, while the game's files load.
4. **The menu**: New game and Settings.
5. **Play**: the dots and a "Seconds played" counter at the top. Escape, or the pause button, pauses.
6. **Pause**: Resume, Settings, Main menu.
7. **Settings**: Language, Sound (the mixer: Everything, Music, Effects, Mute all sound), Graphics, Full screen and
   Show frame count.

Add `?debug` to the address for the debug window: frames a second, the tick, the screen, freeze and step.

## How it was made

A game made with Automata has two halves, and this example keeps them apart the way a real game should.

**The game** (`main.ts`) is a `Game` with its systems, as in `core/open-a-window`:

- **Things are entities.** Each dot is one entity in the game's world (Koota) with `position2D` from
  `@automataframework/core`, `speed` (made here with `trait('speed', { x: 0, y: 0 })`) and a `shape2D` from
  `@automataframework/2d`. The `spawn` system makes them when a new game starts; `move` moves them every tick with
  `state.world.query(position2D, speed).updateEach(...)`; 2d's `drawSet2D` draws them.
- **The rest is in the store.** `seconds` is not a thing, so it is not in the world. The `count` system writes it
  with `state.store.setKey('seconds', ...)` once a second, and the HUD shows it (`"shows": "game.seconds"` in
  `public/screens/hud.json`). Never keep a thing in the store, and never keep a count or a timer in the world.

**The page around it** is one line, `startGame(game)` from `@automataframework/shell`, and the files in `public/`:

- `automata.json` lists the files, the screen size and the languages (`["en", "es"]`).
- `screens/flow.json` says which screen leads to which: menu, play (`"play": true`), pause, settings, language,
  sound.
- `screens/menu.json`, `pause.json`, `settings.json`, `language.json`, `sound.json` and `hud.json` are the screens.
  Their words are word names (`newGame`, `settings`); the shell brings most of them in both languages.
- `config/page.json` turns the flashing-lights warning off, since nothing here flashes. How the game is set up goes
  in `config/`, what the player sees in `screens/`, and what the game is made of, such as levels, in `content/`.

**The game's own words** (its name and "Seconds played") are in `messages/en.json` and `messages/es.json`.
`automata()` in `vite.config.ts` brings them in, in the languages `automata.json` lists: no other setup. Run
`automata check` in this folder: it names any word a screen uses that a language is missing.

To make your own, copy this folder, change `main.ts`, and add a screen by writing its file, listing it in
`automata.json` and linking it in `flow.json`.

## Patterns

- **Architecture: layered.** The game knows nothing of the page; the shell sits on top of it and calls it.
  **Event driven:** a button sends an event (`new-game`, `pause`) and the flow file says where it goes.
  **Entity-component-system** for the things in the game.
- **Design: Facade** (`startGame` is the one door to the loading, the screens, the saves and the sound),
  **Mediator** (the flow passes every event between screens, so no screen knows another), **Abstract Factory** (each
  screen is built from its file's items: button, switch, slider, steps, list).
- **Game: Game Loop** and **Update Method** (the framework ticks the systems 60 times a second, apart from drawing),
  **Component** (a dot is its traits).
