# Play online

Open this example in two tabs of the same browser. In the first tab, choose **Multiplayer → Make a room**.
In the other, choose **Multiplayer → Join a room** and enter the four characters. Up to four players can join.
Choose **Ready** in every tab to start the countdown.

Race to the star with the arrow keys, the on-screen stick, a gamepad or a trackpad. Hold **Boost** (Space,
the first gamepad button or the right mouse button) to speed up. Each catch earns a point.

## Try a bad connection

- **Slow line** adds 100 or 250 milliseconds of round-trip delay in every tab. Choose **None** to clear it.
- **Cut the line** disconnects this player. Switch it off within a minute to take the same place again.
- **Break the match** changes one game's seed. At the next check the games disagree and the room restores play.

## How it was made

[The game](main.ts) keeps the scores, positions and random seed in the simulation. [The picture](picture.ts)
draws each player's mark with a light rim so it stays visible against the sky. There are no external art or sound
assets. OpenDyslexic keeps its own licence.

## Two windows on one page

[The demo](demo.ts) runs a relay in one tab. The game never contacts a hosted room server. Give both windows
the same `?channel=example` and append `&window=1` for the host and `&window=2` for its guest.
Append `&embed=1` to hide the outside buttons. A parent page can send either frame a message with
`type: 'automata-online-demo'` and any of `delayMs` (0, 100 or 250), `cut` (true or false) and `breakMatch: true`.
Send delay changes once. The two windows share the setting.

For a page without scripts, add a third frame from the same example with
`?controls=1&theme=site&channel=example`. It shares the delay across both games. **Cut the line** and
**Break the match** act on Window 2. Use a height of 96 px below 560 px wide and 64 px elsewhere.
Append `&lang=es` for Spanish.

## Patterns

- **Entity Component System** gives each figure a place and position and the star a target position.
- **Memento** lets the game replay late input from a saved tick and restore a match after a mismatch.
- **Adapter** wraps each room connection with independent queues for sending and receiving packets.
