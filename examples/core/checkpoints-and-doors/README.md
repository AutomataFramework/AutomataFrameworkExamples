# Checkpoints and doors

Walk left and **Use** the lamp. It turns green. Walk right to the spikes and use them to trigger
the trap. After 2.5 seconds you return to the lamp. Every third death ends the run. Try again to
restore the Autosave and keep the death count. To win, use the door, then walk to the green flag.
Hold Use to speed up the credits.

Move with the touch stick, A and D, the gamepad stick or D-pad, or hold the mouse where you want
to walk. Tap **Use**, press E or gamepad A, or right-click to interact. Pause offers Save and Load.

## How it was made

[Hall](public/content/hall.json) and [exit](public/content/exit.json) name one another's doors.
[The room update](game.ts) queues the crossing, changes position during the black part of the fade
and lets the framework mark the Autosave on arrival. The trap runs a kill rule. The shell reads
the lost game's death count on the Lose screen and calls the retry hook with both states.

## Patterns

A queue orders level changes. The checkpoint is a Memento. The retry hook carries the death count
forward, and the screen flow selects the scrolling credits after a win.
