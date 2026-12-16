# Music and sounds

A white square in two rooms: the green Garden on the left and the dark Cave on the right. Walk with the arrow keys
(or a gamepad's stick, or the on-screen stick). Turn your sound on.
The point is sound: each room has its own music and its own background sound, and the game changes them by itself.

- **Each room has its music.** The Garden plays a bright tune with birds under it; the Cave a slow, low tune with
  dripping water. The chip at the top says whose music plays ("♫ Garden"), so the change can be seen too.
- **The music fades as you cross.** Walk from one room into the other: the old tune fades out while the new one fades
  in, over about a second and a half, with no dip in the middle.
- **It picks up where it left off.** Walk back, and the first room's tune carries on from where you left it, not from
  the start.
- **Stars chime.** Catch a yellow star: it chimes, a little higher or lower each time, so a run of stars does not sound
  like a machine. The number at the top counts them.
- **A star saves the game.** Each star is a checkpoint, into the Autosave. Go to the Main menu and press Continue: the
  game comes back in the room where you caught the star, with that room's music.
- **Pause keeps the music.** It plays on, quieter. From pause, Sound has four sliders (Everything, Music, Effects,
  Background sound) and "Mute all sound".
- **The stick comes to your thumb.** On a touch screen, put your thumb down anywhere on the left of the game: the stick
  moves under it.

## How it was made

Everything the game does is in `main.ts`; the sound itself is the framework's. The game only says which track should
play now.

**Things are entities.** Each room is an entity in the game's world (Koota): `room` (its name, its music and its
background sound, made here), `position2D` from `@automataframework/core` and a `shape2D` rectangle from
`@automataframework/2d`, which draws it. The square is `walker`, `position2D` and a white `shape2D`; each star is `star`,
`position2D` and `sprite2D` (the star picture, drawn from its top left corner).

**The rest is in the store.** How many stars were caught, and the name of the room whose music plays, are not things,
so they are in the store: read them as `state.game.stars` and `state.game.room`, write them with
`state.store.setKey(...)`. The HUD (`screens/hud.json`) shows both. The room's chip reads "♫ Garden": the note sign
is the item's label, the game's own word `nowPlaying` in `messages/en.json`, so the store keeps only the room's name.

**The rooms are a content file.** `content/rooms.json` lists each room: its name, its `music`, its `background`, and
where it is (`x`, `width`) and its colour. `spawn` reads it with `content('rooms')` and makes one entity per room. A
third room is one more line in the file.

**A game names its music; it does not play it by hand.** The `listen` system runs every tick. It finds the room the
square stands in and asks for that room's tracks:

```ts
playMusic(own.music, { resume: true })
playBackground(own.background)
```

Asking for the track that already plays does nothing, so asking every tick is free. When the answer changes, the
framework fades the old track out and the new one in at equal power (the two levels, squared, add up to one all the way
through), so the crossing never dips. `{ resume: true }` makes a track carry on from where it was left. Because the
track comes from where the square stands, a loaded save plays the right music by itself: nothing about sound is saved.

**A sound effect is one call.** In `collect`, a caught star calls `playSound('chime')`. The framework plays at most 16
effects at once and tunes each one a touch up or down.

**The sounds and the star are made by a script.** `make-assets.ts` works out every sound from plain tones and noise,
and the star picture from its ten corners (no outside recording or drawing, so there is no licence to carry): the two
tunes (16 and 12 seconds), the birds, the drips, the chime and a 24 by 24 yellow star. It writes them into
`public/sounds/` and `public/pictures/`, which git does not keep; the harness runs it before it checks or builds the
example. Each sound is 8-bit, mono, 8000 samples a second, the largest 128,044 bytes. Run `node make-assets.ts` once
before `vite` when you work on it yourself. A real game lists its own recordings the same way, in `automata.json`'s
`assets`, with `"kind": "sound"`.

**The sliders are the shell's.** `screens/sound.json` lists four `slider` items and a `switch`, each naming a setting
(`master`, `music`, `effects`, `background`, `mute`). Each slider turns its sound down on a loudness curve, not a
straight line, so its middle sounds like half. The words are the shell's own.

**The stick comes to the thumb.** `config/controls.json` says `"touchStick": "floating"`.

The files in `public/`, set up in `config/`, made of `content/`, shown in `screens/`:

- `automata.json`: the name, the size (640 by 360, which `main.ts` reads too), `"grows": "none"` (the two rooms are
  the whole world, so a screen of another shape shows a soft, darker copy of them around the game, never more world),
  the language, the files, the five sounds and the star picture.
- `config/controls.json`: one action, `move` (a stick), and the floating stick.
- `config/page.json`: the top bar's link, "Click to try" and the controls strip.
- `content/rooms.json`: the two rooms and their tracks.
- `screens/flow.json`: the menu, play, pause, Sound and "Your saves".
- `screens/menu.json` (Continue only when there is a save, and New game), `screens/pause.json` (Resume, Sound, Main
  menu), `screens/sound.json`, `screens/saves.json`, `screens/hud.json`.

The words the game brings (its name, the line on the menu, "Stars", "Move" and the note sign) are in `messages/en.json`.

To make your own: copy this folder, put your recordings in `automata.json`'s `assets`, and in a system ask for the
track that fits where the player is.

## Patterns

- **Game: Update Method** and **Game Loop**: `walk`, `collect` and `listen` run once a tick. **Service Locator** in its
  small form: `playMusic`, `playBackground` and `playSound` reach the game's own sound through its context, so a test or
  a replay can run with no speakers at all. **Event Queue**: a sound asked for only writes a line in a list; the shell
  plays the list once the tick is done, so the game's rules never wait on a speaker and a replay asks the same.
- **Architecture: entity-component-system** (the rooms, the square and the stars are their traits; the systems hold
  the rules), **data-driven** (the rooms and their tracks are a content file; the screens and sliders are files) and
  **ports and adapters** (core's sound asks a small port; the browser's Web Audio is its adapter).
- **Design: Facade** (one call names a track; fading, resuming and the buses are behind it), **State** (each track is
  silent, fading in, playing or fading out), **Observer** (the HUD and the sliders listen to their stores) and
  **Memento** (a save holds the game, not the music; the music follows from where the square stands).
