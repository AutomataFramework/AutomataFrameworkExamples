# Review

The reviewer reads this file from `main`, never from the pull request being judged. It holds only what a diff can show. Each rule points at the test that enforces it, or at `this-repo` where none does.

## Order

1. The acceptance criteria come first: a gap against one is Important.
2. `## Reaches`: every changed exported symbol's callers are listed, and the tests listed ran. A caller left out is Important.
3. The feature map (`docs/superpowers/features.md`): every journey the change touches still has its test.
4. The standing rules below.
5. What the criteria missed: exploratory checks, then nits.

## Measure, do not eyeball

Contrast, overlap between controls, sizes, positions and how much shows through a panel are measured from the pixels at the 3 sizes of the device matrix. Judge by eye only what cannot be measured.

## Edge cases and CI

- Each audit's `## Edge cases` section has one line per case in `build`'s quality bar (leaving mid-request, slow or failed network, the smallest phone, WebKit): what ran, its evidence, PASS or FAIL. A case with no line, or checked only by reading the code, is Important. Where WebKit cannot run (a cloud container has none), the line names the CI job that ran it.
- Before a PASS, the reviewer waits for every CI job at the commit it judges to end, reads the log of each one not green, and lists every job and its result in the audit. A PASS that skips a job counts for nothing.

## Standing rules

- Every journey creates, reads, updates and deletes what a person can make in it, and the journey tests cover all four.
- The drunk-grandma test: plain words, one main action per screen, big obvious buttons, no jargon.
- No two controls overlap, on any screen, at any size in the device matrix.
- A changed picture has the owner's approval (`visual-check`).
- In every review, critic's check and design round, a changed screen is shot beside its approved mockup, board by board, at the mockup's size and state; any difference in layout, placement, look or words that the owner has not approved in writing is Important until fixed or approved (step 10c's touch buttons, owner card 2026-12-16 18:22 UTC).
- Everything works with the keyboard alone, and focus is always visible; a focus outline shows only for keyboard focus.
- Every game default holds: touch first, then gamepad, then keyboard and mouse, with the Mac trackpad first class; English and Spanish; 30 fps minimum, 60 target; accessibility first; content is plain editable files, no lock-in. No sample games, only small examples. No private game name in this public repo. Every content folder carries its `CONTENT-LICENSE.md`. Fork code never runs on a RunPod pod.

## Tags

- **Important:** breaks a criterion, a standing rule or a test. Blocks the merge.
- **Nit:** noted in the pull request, fixed when that file is next touched. Never blocks.
- **Pre-existing:** a bug that was there before this change. Queued and built without asking. Never blocks.

## Lessons

One line each, with its trigger (the paths or the kind of change a diff shows), what to look for and the failure behind it. The retrospective prunes them.

- An example's own screens and page code (`examples/*/*/main.ts`, `pane.ts`, `screens/`, `content/`, or a pin bump): measured in the example's 212 px box (640 by 360) and on the upright small phone, at Normal and at Bigger text 2 with the dyslexia-friendly letters, in English and Spanish. Everything the player must reach or read is whole inside each box that clips it and clear of the HUD chips. Failure: step 10's design round I1 (stars under the chips) and I2 (the finished screen's only button under the fade), after #90's review measured the pane at Normal only.
