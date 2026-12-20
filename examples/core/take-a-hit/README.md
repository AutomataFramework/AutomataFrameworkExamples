# Take a hit

Try **Small hit**, wait a second, then try **Big hit**. Watch the meter go from green to red.
A big hit at full health shows amber. Tap again within a second to test the safety window.
Stand still for three seconds to begin healing. A lethal hit puts the trainee down for 2.5 seconds.

| Action | Touch | Keyboard | Mouse | Gamepad |
| --- | --- | --- | --- | --- |
| Small hit | Small hit | J | Left click | A |
| Big hit | Big hit | K | Right click | B |

When a button shows a letter, match it to the action in the touch legend below the game.
In Spanish, **T** means **Toque leve** and **G** means **Golpe fuerte**.

Open **Pause → Settings → Accessibility → Playing** to change screen shake, hit flash or motion.
Settings also offers vibration and rumble strength on supported hardware.

## How it was made

[The rules](public/content/rules.json) call the built-in life actions. [The simulation](game.ts)
passes each hit to the same life record. The framework handles immunity, healing, shake, flash and
rumble. [The HUD](public/screens/hud.json) divides current points by the maximum and keeps a temporary
bar visible while health is at or below a quarter. The fence, block and trainee use 2D primitives.

## Patterns

The rule manager dispatches commands. A late system publishes health to the HUD through the game store.
The shell applies the player's current settings to each feedback request.
