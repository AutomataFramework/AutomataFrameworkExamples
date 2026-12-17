# Little helpers

Open the chest, catch the star and carry it back to the door. You can also win by keeping the star until
the clock runs out. The spike costs a heart and knocks the star away.

Start with **Dash**. From the starting spot, one dash lands you between the chest and the sign.

| Action | Touch | Keyboard | Gamepad |
| --- | --- | --- | --- |
| Move | Left stick | Left and right arrows | Left stick or D-pad |
| Dash | Dash button | Space | A |
| Choose | Tap a marker or action | Tab | RB |
| Use | Tap or hold the action | E | X |

Choose **Read** to light the sign and see where to take the star. **Turn it** reverses the arrow.
Tap Next to cycle through actions, or hold Next to jump to the other object. Hold **Open** for one
second. Release early and the ring drains. The line below the game shows the current movement stack,
including the action that resumes when Opening ends.

In Settings, choose English or Spanish and set Bigger text to Normal, Big or Bigger. The Spanish text
has yet to be checked by a native speaker.

## How it was made

- `main.ts` starts the game and adds the exit. A player carrying the star sees the door at the starting spot.
- `game.ts` uses two `stateMachine` stacks. Standing and Walking share On foot, which handles Dash.
  Dashing, Opening and Hurt temporarily take over movement. The other stack tracks the star. Hurt tells
  that machine to drop it. The stacks and timers live in the store, so a save can resume partway through Opening.
- `timerAfter` and `timerDone` mark the end of a dash and its two-second cooldown. `timerShare` fills
  the Dash bar. `timerLeft` drives the countdown from 1:05. The HUD in `public/screens/hud.json` draws
  the bar, the time and three hearts. Empty hearts have an outline.
- `add2D` and `clamp` move the square within the scene. `randomInteger` picks a landing spot with the
  game's seed. `tween` with `outBack` lifts the star, then `lerp2D` with `ease` brings it down.
  `distance2D` checks whether the player has caught it.
- `nearestIndex2D` orders nearby objects. `nextLit` and `heldTicks` choose an action. Each `hint`
  supplies the marker position and the object's drawn bounds. The shell places the Hold chip and widens
  close touch targets away from each other. In a short box, the sign's `popup` waits until the hints disappear.
- `picture.ts` draws the scene and projects the same coordinates for the hints. `page.ts` puts the
  translated movement stack above the controls strip. The game leaves 183 pixels for play on a 640 × 360 phone.

## Patterns

- **State and Update Method** let movement and carrying progress independently on each game tick.
- **Entity-component-system** keeps positions, sign direction, the chest lid and the star's flight on
  the entities. Systems update them. The HUD reads the store.
- **Observer** keeps the display in sync with the game. **Memento** preserves a round for saving and loading.
  **Dependency injection** lets the tests run the same movement and interaction logic without a renderer.

From the repository root, run `pnpm build:games` and then `pnpm harness --case little-helpers`.
Set `LITTLE_HELPERS_SHOTS` to a directory outside the repository to save the seven device views.
