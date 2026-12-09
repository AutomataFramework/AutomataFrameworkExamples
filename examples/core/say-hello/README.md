# Say hello

A blue square and three yellow stars, in six languages: English, Spanish, Portuguese, Japanese, Chinese and Korean.
Walk with the arrow keys (or a gamepad's stick, or the on-screen stick under your thumb) and collect the stars.
The point is languages: every word you read follows the language you pick.

- **You pick your language first.** On a first visit the game asks "Pick your language", with your device's language
  already chosen. Press Go on, or pick another.
- **The menu has Play and Language.** Language shows the six, each written in its own language.
- **A new language asks "Keep it?"** Pick Español and everything changes to Spanish at once. A question asks
  "¿Seguir en Español?" and counts down from 10. Press "Seguir en Español" to keep it. Do nothing, or press "Back to
  English" (written in the language you came from, so you can always read it), and the game goes back to English.
- **The game's words change too.** The HUD counts your stars under the word for them ("Stars", "Estrellas", "スター")
  and says "Hello! Collect the stars." in the language on.
- **Change it from pause.** Pause has Resume, Language and Main menu. Change the language there and Resume: the square
  is where you left it and the count is the same.
- **It remembers.** Load the page again and it starts in the language you kept.

The Portuguese, Japanese, Chinese and Korean words (the example's own and the menus' words that come with the
framework) were written by a machine. No native speaker has checked them yet.

## How it was made

Everything the game does is in `main.ts`, and none of it is about languages: the words are all in files.

**Things are entities.** The square is `walker`, `position2D` from `@automataframework/core` and a blue `shape2D`
rectangle from `@automataframework/2d`; each star is `star`, `position2D` and a yellow `shape2D` circle.

**The rest is in the store.** How many stars were caught is not a thing, so it is in the store: read it as
`state.game.stars`, write it with `state.store.setKey('stars', ...)`. The HUD (`screens/hud.json`) shows it.

**The game brings only its own words.** `messages/en.json` and the five beside it hold the game's own words, with the
same names in each: its name, "Play", "Stars", "Hello! Collect the stars." and "Move". Everything else on screen
(Language, Paused, Resume, Main menu, the "Keep it?" question) is the framework's, in all six languages.

**The greeting is drawn by the HUD, not the game.** It is a HUD item whose word is `greeting` and whose value is empty,
so it shows only the word. The HUD is written in the framework's letters; `drawText2D` draws in the device's own
letters, which may not hold Japanese, Chinese or Korean.

**The game brings no font.** The framework's letters are Noto Sans, for every language. The Latin letters come with
every game. Japanese, Chinese and Korean letters (about 1 MB each) and their menu words are fetched only the first
time that language is picked, never before, so a player who keeps English downloads none of them. Until they arrive,
the device's own letters show, never a blank box. Each language's letters are cut to its everyday ones; a test
(`tests/examples/say-hello.test.ts`) fails if a letter of this example's words is not in the framework's cut.

**How a game adds a language.** List it in `public/automata.json`'s `languages`, and add `messages/<language>.json`
with the game's own words, the same names as `en.json`. The menus' words and the letters come with the framework, for
`en`, `es`, `pt`, `ja`, `zh` and `ko`. `automata check` names a word missing from a language.

The files in `public/`, set up in `config/`, shown in `screens/`:

- `automata.json`: the name, the size (640 by 360, which `main.ts` reads too), the six languages and the files.
- `config/controls.json`: one action, `move` (a stick), and the floating stick.
- `config/page.json`: the top bar's link, "Click to try" and the controls strip.
- `screens/flow.json`: the menu, play, pause and Language.
- `screens/menu.json` (Play and Language), `screens/pause.json` (Resume, Language, Main menu),
  `screens/language.json` (the framework's list of the game's languages), `screens/hud.json`.

To make your own: copy this folder, keep the languages you want in `automata.json`, and write your words in each
`messages/<language>.json`.

## Patterns

- **Game: Update Method** and **Game Loop**: `walk` and `collect` run once a tick. **Type Object** in its data form:
  each screen and the HUD are files the shell reads, not code.
- **Architecture: entity-component-system** (the square and the stars are their traits; the systems hold the rules),
  **data-driven** (the words, the screens and the HUD are files) and **plugin** (each language's menu words and letters
  are a pack the framework adds when it is picked).
- **Design: Proxy** (a language's pack and letters stand behind one piece that fetches them the first time and answers
  with what is there until then), **State** (the "Keep it?" question is asking, kept or gone back) and **Observer**
  (the menus, the HUD and the question listen to the language setting, so a change reaches every word at once).
