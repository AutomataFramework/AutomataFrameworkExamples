# Wide world

A square walks and jumps through a world far wider and taller than any screen, collecting stars on the way to a flag,
in six languages. The game fills the screen it is on: held sideways or upright, in a small window or a very wide one,
there are no black bars and nothing is stretched. Turn your phone or make the window wider, and you see more of the
world. Walk with the arrow keys (or a gamepad's stick, or the on-screen stick under your left thumb) and jump with
Space (or the pad's A, or "Jump").

- **Lines.** Press L (or the pad's Y, or "Lines" on the screen) to draw a dashed line round the part every screen
  shows whole. What your screen adds around it is dimmed. Press it again to take the line away.
- **The flag wins.** Reach it and the round is kept: "Watch the replay" plays it again. Watch it with the phone held
  sideways, then upright: it plays the same and ends the same.

The Portuguese, Japanese, Chinese and Korean words were written by a machine. No native speaker has checked them yet.

## How it was made

The game, and how it is drawn, is `main.ts`. The world and its rules (where things are, walking, jumping, the stars,
the flag and the camera) are `world.ts`.

**`size` is the part always seen.** `automata.json` says `"size": [640, 360]`. That part is whole on every screen, at
the biggest size that fits, and never stretched. A screen of another shape shows more around it: more sky and ground
on a phone held upright, more world each side on a wide window. The canvas covers the whole game box.

**`grows` says which ways a game may show more.** `automata.json` can say `"grows": "both"` (the default, which this
game keeps by saying nothing), `"wider"`, `"taller"` or `"none"`. Where a game does not grow, the framework fills the
room left with a soft, darker copy of its own picture, never black. A game that is one fixed screen, like a puzzle,
says `"none"`.

**Draw across the view.** `view2D()` from `@automataframework/2d` is what the screen shows, in the game's own pixels:
the part always seen is 0, 0 to `screenSize()`, so `left` and `top` are 0 or less, and `right` and `bottom` are the size
or more. This game paints its sky with `clear2D`, which covers the whole canvas, and draws its ground from
`view.left` to `view.right`, so the ground runs to both edges on every screen:

```ts
const view = view2D()
drawRect2D(view.left, groundTop, view.right - view.left, view.bottom - groundTop, '#5a3a22')
```

**The rules never read the screen.** `view2D()` and `screenSize()` are read only in `draw`. The camera reads only the
square's place (`cameraOf` in `world.ts`): it keeps the square in the middle of the part always seen, and stops at the
world's edges. So the same inputs give the same world on every screen, and a replay ends on the same state whatever
shape it is watched in. A game's update that read the view would play differently on a phone and a computer, and a
replay recorded on one would not match on the other.

**Things are entities.** The square is `walker`, `position2D` from `@automataframework/core` and a `shape2D`
rectangle from `@automataframework/2d`. The platforms (`platform`), the stars (`star`) and the flag (`goal`) are
entities too. `draw` draws every thing with a place and a shape, moved by the camera. A camera helper comes with a
later step of the framework; until then a game moves its things by the camera itself, as here.

**The rest is in the store.** `state.game.stars` is how many stars you collected (the HUD's "Stars 2"), and
`state.game.lines` whether "Lines" is on.

The files in `public/`, set up in `config/` and shown in `screens/`:

- `automata.json`: the name, the size (640 by 360, the part always seen), the six languages and the files.
- `config/controls.json`: three actions, `move` (a stick), `jump` and `lines` (buttons), each on keys, a pad and the
  screen.
- `config/page.json`: the top bar's link, "Click to try" and the controls strip.
- `screens/flow.json`: the menu, play, pause, the win card, Settings and Language. The win card's "Watch the replay"
  is the shell's own.
- `screens/menu.json`, `screens/pause.json`, `screens/win.json`, `screens/settings.json`, `screens/language.json` and
  `screens/hud.json` (the stars).

To make your own: give `automata.json` the size every screen must show whole, say how the game grows if it is not
both ways, and draw your background across `view2D()`.

## Patterns

- **Game: Game Loop** and **Update Method**: `walk`, `collect` and `lines` run once a tick. **Component**: the things
  are made of their traits.
- **Architecture: entity-component-system** (the square, the platforms, the stars and the flag are their traits; the
  systems hold the rules), **data-driven** (the controls, the screens, the HUD and the words are files) and **separation
  of concerns** (the rules in `world.ts` never see the screen; only drawing does).
- **Design: Strategy** (how a game grows is one word in a file; the framework picks how to fill the room left),
  **Observer** (the HUD listens to the store) and **Memento** (a kept round, played again for the replay).
