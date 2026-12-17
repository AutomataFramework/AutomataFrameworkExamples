# Game rules

Try the gate before you have the key. Walk left to pick up the key, ring the bell, then try the gate again.
Watch **Last rule** each time you press **Use**. The bell counts a chime and draws a ring while it cools down.
Open the gate and the same bell now gives a double gold burst every time.

Walk with the arrows, a stick or the D-pad, or hold a finger or mouse button where you want to go. Press E,
the bottom gamepad button or Use on the screen. You can also tap or click the named action beside the marker.
Settings offers English, Spanish and three text sizes.

## How it was made

[Five rules](public/content/rules.json) share one trigger, `use`. In [main.ts](main.ts) the square is an entity
with a position. Its nearest object in reach becomes the subject of the trigger. The custom condition `at`
compares that subject with the object named in the file.

| At | Winning rule | What changes |
| --- | --- | --- |
| Key | `take-key` | Adds one key, once. The circle fills. |
| Gate without a key | `locked-gate` | The custom action `say` shows “Locked” in the current language. |
| Gate with a key | `open-gate` | Sets the gate flag. Both gate rules match, so priority 1 breaks the tie. |
| Bell while the gate is shut | `bell-chime` | Adds a chime and plays a sound. Another press within 180 ticks leaves the count and Last rule alone. |
| Bell after opening the gate | `bell-celebrate` | Two checks beat one, even when the ordinary chime is ready. Adds a chime and starts the burst. |

The manager tries more checks first, then higher priority, then file order. Each new game starts with fresh
rule memory and clears the debug history. Add `?debug` to the URL and open **Debug → Rules** to see the winning
rules, newest first. A rejected press adds no row.

Open the gate, then **Pause → Save → Save 1**. Reload the page, start a new game and choose **Pause → Load → Save 1**.
The key is still yours. Try the gate again. Its checks still pass, but the original tick in
`game.rules.fired["open-gate"]` keeps it from firing twice. The saved rule memory also holds the items and qualities.

The [HUD](public/content/hud.json) reads those values from the store. The manifest loads the same file through
`screens/hud.json`, the path required for HUDs. [picture.ts](picture.ts) draws the room, including the cooldown
ring. The harness runs `node make-assets.ts` to synthesize the chime before checking or building the game.

## Patterns

- **Update Method** moves the square and checks for a press once per tick.
- **Data-driven rules** keep the checks, actions and repeat policies together in one file.
- **Observer** updates the HUD when the store receives the winning rule and its changed memory.
- **Memento** keeps the facts and firing ticks together in the save.
