# Find the way

The orange courier travels between home and market. Follow the gold dots around the closed gate.
Use the gate while the courier is walking away. It finishes that step before looking for the shorter
route. Close it ahead of the courier to force a detour. Watch **Steps left** change between searches.

The blue gatekeeper starts in reach. The Use hint by the gate disappears when you walk away.
Walk with the touch stick, A and D, the gamepad stick or D-pad,
or hold the mouse on the map. Tap **Use** or **Map**, press E or M, press gamepad A or Y, or right
or middle click. The Map caption names the current map. Switching maps starts a trip from home
with the same gate and search count.

## How it was made

[The grid](public/content/grid.json) blocks a cell. [The graph](public/content/graph.json) blocks
a weighted edge. [The courier](public/content/courier.json) runs the same sequence of walk-to actions
on both. [The simulation](game.ts) counts calls to the map's route method. The route, destination,
gate version and in-progress step are saved. The search data can be rebuilt from the map.

[The layout](layout.ts) leaves room for the default touch controls and the bottom safe area.
It uses the primary pointer type because the shell does not expose touch visibility or button bounds.
On hybrid devices, switching input can leave the map sized for the previous controls. Larger controls
under **Help with buttons** and moved controls can overlap the map until the framework exposes their bounds.

## Patterns

A common map interface lets the brain use either representation. A versioned blocker invalidates
the route. The walk action waits for a waypoint before searching again.
