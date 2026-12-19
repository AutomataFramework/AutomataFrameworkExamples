# A day in town

The Goal caption shows what to do next. The Baker caption follows the baker’s day.
Walk to the bakery and **Use** it to buy bread. Use it again to help the baker, or walk left to
help the miller instead. Feed the cat on the right if you like. Join the festival at the last house.
Try **Take** at the bakery to take an unpaid loaf. The baker remembers the next day.
Pause, save to a slot, walk away, then load that slot to return to the same goal, choice and memory.

Walk with the touch stick, A and D, the gamepad stick or D-pad, or hold the pointer on the street.
Tap **Use** or **Take**, press E or Q, press gamepad A or X, or right or middle click.

## How it was made

[Goals](public/content/goals.json) close the unchosen branch and let either helper unlock the festival.
The cat is optional. [The baker](public/content/baker.json) runs a 3,600-tick day. Sleep starts at
21:00, work at 06:00 and conversation at 17:00. A nearby visitor can draw the baker away from work.
The saved facts include the day an unpaid loaf was taken.

## Patterns

A dependency graph tracks goals. The brain scores wants against a schedule and proximity.
Each behaviour tree runs an action and waits before repeating. Its path and wait deadline survive a save.
