# The Change it live seen-apart case on the computer can see two same pictures 3 s apart

`core/change-it-live-seen-apart-computer` failed once with "The game looks just the same 3 s apart while the square
walks." Its y check before it passed (the square's y read differed between the two looks), so the square did move.

- Seen: on Examples #91 (pin 0.0.1-preview.219.sha-7f6a4c2), in a full local piece 1 run (Chromium, SwiftShader, a
  busy cloud container): 177 of 178 passed, this case the one failure. Run alone once, it passed. Not caused by #91
  (no change to Change it live; the pin's Framework change is the next-episode screen only). Never rerun to green.
- Likely cause, not proved: each look reads the square's y, then takes a screenshot. Under load the screenshot comes
  late enough that the square, held walking up, has reached the top wall by the first picture, so both pictures show
  it at the wall. The y read was taken before it got there.
- Fix: walk the square a way it cannot reach the wall within the 3.5 s (or read y from the same frame as the
  picture), with the case's own check that the first look is not at a wall.

Open: needs a queue row (wrap-up thread files it).
