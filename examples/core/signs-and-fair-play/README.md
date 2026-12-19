# Signs and fair play

Walk away from the first sign and return. It stays quiet. The second sign speaks on each visit.
Walk past the three gems to pull them in. Stand between the crate and barrel, turn around and
watch the dotted ring change sides. Use **Next** to choose the other object. Pause and resume
to see the countdown before the path starts moving again.

Walk with the touch stick, A and D, the gamepad stick or D-pad, or hold the pointer on the path.
Use the on-screen buttons, E and Tab, gamepad A and RB, or right and middle click for **Use** and **Next**.

## How it was made

[The signs](public/content/path.json) have independent repeat policies. The shell moves touch controls
clear of a sign and handles the resume count in [the flow](public/screens/flow.json).
[The game](game.ts) ranks targets by facing, then distance. It holds the winner for 12 ticks and
a manual choice for 90. Each gem is an entity that moves toward the player until collected.

## Patterns

The target hold prevents flicker. A saved set of seen signs distinguishes a first visit from a return.
The collection system removes taken entities and derives the HUD count from the remaining gems.
