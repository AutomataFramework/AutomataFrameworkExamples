# One more episode

A square collects stars, one episode at a time, in six languages. Three stars finish an episode, and the stars you
collected come with you into the next one. Walk with the arrow keys (or a gamepad's stick, the on-screen stick under
your thumb, or a finger held on the picture).

- **Three episodes.** Morning is out for everyone. Night is only in the Deluxe edition. Winter is coming soon. The HUD
  shows your stars and the episode's name.
- **Pick your edition beside the game** (under it in portrait mode). Standard plays Morning only: after it the
  game says "Not in your edition." Deluxe also plays Night. Picking the other edition starts
  the game again as that edition, and your saves stay. The note about Night appears when the page is at least
  498 px wide and over 500 px tall.
- **Break my newest save.** The game saves itself at each star, and when you leave. This button starts the page again
  and cuts your newest save in half, as a page that closed while writing it would. Press Continue: the game says
  "Autosave is damaged" and offers "Load the earlier save", the one from your last star. With nothing saved it says so. With no earlier save to go back to yet, it
  breaks nothing and asks you to collect one more star first.
- **Keys:** Tab reaches the two edition buttons, then "Break my newest save". Keys pressed there are the pane's, not the
  game's. Escape hands them back to the game.

The Portuguese, Japanese, Chinese and Korean words were written by a machine. No native speaker has checked them yet.

## How it was made

The game is `main.ts`. The page around it and the pane are `pane.ts`. What the page keeps for the visitor (the edition
they picked, and a break they asked for) is `visitor.ts`, and the example's own words are read in `words.ts`.

**Things are entities.** The square is `walker`, `position2D` from `@automataframework/core` and a `shape2D`
rectangle from `@automataframework/2d`. The star is `star`, `position2D` and a circle; when you collect it, it moves to
its next spot.

**The rest is in the store.** `state.game.episode` is the episode played, `state.game.stars` every star you collected
(the HUD's "Stars 3"), `state.game.caught` this episode's, and `state.game.episodeName` the episode's name in the
language you picked, for the HUD.

**An episodes file lists the episodes and the editions.** `public/content/episodes.json` is a plain JSON file of the
`episodes` kind:

```json
"episodes": [
  { "id": "morning", "name": "morning", "status": "out" },
  { "id": "night", "name": "night", "status": "locked" },
  { "id": "winter", "name": "winter", "status": "coming-soon" }
],
"editions": [
  { "id": "standard", "name": "standard", "opens": [] },
  { "id": "deluxe", "name": "deluxe", "opens": ["night"] }
]
```

Episodes are played in the order they are listed. `out` plays in every edition, `locked` only in an edition that
`opens` it, and `coming-soon` in none yet. Each `name` is one of the game's words in `messages/`, so the next-episode
screen says it in every language.

**Each episode has its own level, read only when it is played.** `public/content/morning.json`, `night.json` and
`winter.json` are of the `level` kind, whose shape is `public/content/kinds/level.json`: a sky colour, a ground colour
and how many stars finish it. In `automata.json` each says `"episode": "night"` and so on, so the game reads Night's
file only when Night starts. The game reads the one it is in with `content('night-level')`.

**A build names its edition.** `startGame(game, { edition: 'deluxe' })`. With no edition, a build is the first one the
episodes file lists. Here the page passes the one the visitor picked (Deluxe until they pick); a real game passes one
fixed name in each build it ships.

**`carry` hands the stars on.** When an episode is won the shell shows the next-episode screen. "Play next episode"
asks the game's `carry` for what goes on (`{ stars: 3 }`), and the next episode's `init` gets it as `start.carried`.
The game saves itself as the new episode starts, so Continue comes back to it.

**A version step keeps old saves playable.** When a new version of a game changes what its state holds, it raises
`version` and adds a step with `addVersionStep` that moves an old save forward. This game is on its first version, so it
has none yet.

**Where a save and its earlier one are kept.** In the browser's storage, each slot under
`automata:one-more-episode:save:<slot>` (`auto` for the Autosave, `1` to `3` for the player's own). Before each save,
the save already in the slot moves to `automata:one-more-episode:save:<slot>:before`, if it reads. When the newest is
damaged, the shell offers that earlier one. The break button only cuts the text in `visitor.ts`: the rest is the
framework's.

**Saves are not tied to an edition.** A save made in Night still plays after you pick Standard, as any game's saves do
today.

The files in `public/`, set up in `config/`, shown in `screens/`, made of `content/`:

- `automata.json`: the name, the size (640 by 360), the six languages, the level's kind and the files.
- `content/episodes.json`, `content/morning.json`, `night.json`, `winter.json` and `content/kinds/level.json`.
- `config/controls.json`: one action, `move` (a stick), and the floating stick.
- `config/page.json`: the top bar's link, "Click to try" and the controls strip; no "Turn your phone sideways",
  because upright the pane sits under the game.
- `screens/flow.json`: the menu, play, the shell's own next-episode screen after a win, pause, Settings and Language.
  The menu's Continue is the shell's own: it plays the newest save at once.
- `screens/menu.json` (Continue, New game and Settings), `screens/pause.json` (Resume, Settings, Main menu),
  `screens/settings.json` (Language), `screens/language.json`, `screens/hud.json` (the stars and the episode).

To make your own: copy this folder, list your episodes and editions, give each episode its own content marked with its
`episode`, and give your game a `carry` that says what goes on to the next one.

## Patterns

- **Game: Type Object**: an episode and an edition are data in a file, not code. **Update Method** and **Game Loop**:
  `walk`, `collect` and `nameEpisode` run once a tick.
- **Architecture: entity-component-system** (the square and the star are their traits; the systems hold the rules),
  **data-driven** (the episodes, the editions, the levels, the words, the screens and the HUD are files), **ports and
  adapters** (the saves sit behind the browser's storage, which the page also reads) and **layered** (the page around
  the game never reaches into the running game: it starts the page again).
- **Design: Specification** (whether an edition opens an episode is one rule, `isOpen`, in the framework), **Memento**
  (a save, and the one before it, kept whole), **Repository** (the four save slots) and **Observer** (the HUD listens
  to the store; the pane's words follow the page's language). **Chain of Responsibility** (the version steps) is
  explained above but not used yet: the game is on its first version.
