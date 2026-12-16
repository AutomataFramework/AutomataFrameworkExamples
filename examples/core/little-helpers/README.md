# Little helpers

A square walks to a chest, holds Use to open it, and catches the star that pops out. A sign stands right by the
chest: both are in reach at once, so you choose which one Use works on. Dash with a cooldown, three hearts, a spike
that takes one, and a clock counting down from 1:05: keep the star till the time is up. Under the game, a line says
what the square is doing now ("Doing now: Walking › Opening").

Walk with the arrow keys (or a gamepad's stick, or the on-screen stick under your left thumb) and dash with Space
(or the pad's A, or "Dash").

- **Use and Next.** By a thing, a hint shows what Use does: E on a keyboard, the pad's X, or a button you tap. The
  sign has two actions: "Read" lights its board, "Turn it" turns it to point the other way. With the sign and the
  chest both in reach, the nearest thing is lit; Tab (the pad's RB) lights the next action, rolling from the sign's
  last action on to the chest, and holding it jumps to the other thing. On a touch screen you tap the hint you want,
  or the other thing's ring.
- **Hold to open.** The chest opens only while Use is held; let go and its ring drains.

The Spanish words were written by a machine. No native speaker has checked them yet.

## How it was made

The rules are `game.ts`, which runs in plain Node, so the tests play it with no screen. The picture is `picture.ts`.
The line under the game is `page.ts`. `main.ts` puts them together and starts the game.

Each of core's game helpers is used where a game would otherwise write it by hand:

- **`stateMachine`** (`game.ts`, `moving`): the square's movement is a stack of states. Standing and Walking share a
  parent, On foot, which takes a press of Dash for both of them. Dashing, Opening and Hurt are pushed on top and
  popped when they are done, so the square goes back to what it was doing. **`holding`** is a second machine beside
  the first: holding nothing or holding the star. Hurt tells it (`handle('hurt')`), and it drops the star. Both
  stacks are in the store, so a save made while Opening is on top loads and carries on opening.
- **`timerAfter`, `timerDone`, `timerLeft`, `timerShare`** (`game.ts`): a timer is the tick it ends on, so it saves and
  replays like any number. The dash lasts `ticksFromSeconds(0.4)` and is ready again after `ticksFromSeconds(2)`; the
  HUD's dash bar is `timerShare` of that cooldown. The round's clock is `timerLeft`, shown as 1:05 by the HUD's
  `"as": "time"`. Hurt, the knock back and the star's flight are timers too.
- **`clamp`** (`game.ts`): keeps the square on the ground's width, and keeps how far the chest is opened between none
  and full.
- **`add2D`, `distance2D`, `nearestIndex2D`, `lerp2D`** (`game.ts`): moving the square, picking up the star when it is
  close, putting the things in reach nearest first, and flying the star to the ground.
- **`tween` with `outBack`, and `ease('inOutQuad')`** (`game.ts`, `starPlace`): the star pops up out of the chest with a
  little overshoot, then glides down.
- **`randomInteger`** (`game.ts`, `launchStar`): where the star lands, from the game's own dice, so a replay lands it
  in the same place.
- **`hint`, `nextLit`, `heldTicks`** (`game.ts`, `useThings`): each tick the game says which actions are in reach and
  where (the sign's two, the chest's one); `nextLit` moves the light on a tap of Next and jumps to the next thing on
  a hold. The lit hint is in the store, so replays agree. The shell draws the marker, the buttons and the hold ring.
  The chest's hint carries how far it is opened (`hold`). Read and Turn it change the sign itself (`sign`, kept on its
  entity), so neither needs words on the screen.

The files in `public/`, set up in `config/` and shown in `screens/`:

- `automata.json`: the name, the size (640 by 360), English and Spanish, and the files.
- `config/controls.json`: `move` (a stick), `dash`, `use` and `next`. `use` and `next` say `"touch": false`: on a touch
  screen you tap the hints themselves.
- `config/page.json`: the top bar's link, "Click to try" and the controls strip.
- `screens/hud.json`: the hearts (a count of three), the dash bar and the time.
- `screens/flow.json`, `screens/menu.json`, `screens/pause.json`, `screens/save.json`, `screens/saves.json`,
  `screens/win.json`, `screens/lose.json`, `screens/settings.json` and `screens/language.json`.

To make your own: keep what a thing is doing as a stack in the store, give each state an `enter`, `update` and `leave`,
and let a parent state take what its children share.

## Patterns

- **Game: State** (pushdown automata: Opening and Hurt pushed and popped; hierarchical: Standing and Walking under On
  foot; concurrent: movement beside holding), **Update Method** (each system runs once a tick), **Game Loop** and
  **Component** (the things are made of their traits).
- **Architecture: entity-component-system** (the square, the chest, the sign, the spike and the star are entities;
  the systems hold the rules), **data-driven** (the controls, the screens, the HUD and the words are files) and
  **separation of concerns** (the rules never see the screen; only `picture.ts` and `page.ts` do).
- **Design: Observer** (the HUD and the "Doing now" line listen to the store) and **Memento** (a save holds both
  stacks and the sign as it was left; a kept round plays again for the replay).
