# Play together

Race to the golden star on one screen. The first figure to touch it earns a point and the star moves.
Hold **Boost** to fly faster. Each score belongs to a place, so a friend can take over your score.

Choose **Multiplayer**. The person who opens it takes the first place. Take two to four places, then press
again to get ready. When everyone is ready, the countdown starts. To try it alone, click **Multiplayer**,
press **F** twice and press **Space**. You can steer both figures on one keyboard.

| Device | Join, ready or boost | Move |
| --- | --- | --- |
| First key set | Space | Arrow keys |
| Second key set | F | W, A, S, D |
| Gamepad | A | Left stick or D-pad |
| Touch | Tap a place, then use Boost in play | On-screen stick |

One place can use touch. The mouse and trackpad share the first key set. Scroll to move and hold the
right button to boost. In **Pause → Players**, hold your join button to leave or press to join, then
choose **Resume**. In **Pause → Settings → Controls**, choose a player to see their bindings.

## How it was made

[The flow](public/screens/flow.json) sets the limits and sends Multiplayer to the shell's join screen.
[The controls](public/config/controls.json) give the two key sets different bindings.
[main.ts](main.ts) uses the same place number for the figure, its stick and its score. Players who stay
keep their numbers when somebody leaves. The [HUD](public/screens/hud.json) hides empty places.
A scoring pop-up gets the player's name and mark from the shell and its words from the English or Spanish messages.

[picture.ts](picture.ts) draws the shapes in the current palette with a light rim against the sky.
The example draws everything in code and uses no separate art or sound files. OpenDyslexic keeps its own licence.

## Patterns

- **Entity Component System** gives each flyer a place and a position, and the star a position.
- **Update Method** handles arrivals and departures before moving the figures each tick.
- **Observer** keeps the HUD in sync with the scores in the store.
