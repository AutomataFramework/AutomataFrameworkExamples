# Independent review

Use the base branch’s review guidance. Compare the current diff with the requested outcome independently
of the implementation summary.

## Evidence

- Name the reviewed commit and the commands that passed on it. State what you could not verify and why.
  Local builds and tests are approved.
- Trace affected callers and failure paths. Reproduce the behavior on the current playable preview behind
  Cloudflare Access. Explain what could break and check that tests would catch a regression.
- Inspect public text and logs for sensitive data. Check content licences, fork isolation, private-name scans
  and the Ruken build when those paths change. Never run fork code on a GPU pod. Review the full diff before copying.
- Check identity, permissions and bypass paths on workflow changes. Verify the fast PR gate and author checks
  after edits. Failures, cancellations and unexpected skips must block merging.
- Verify main builds and plays every case once, including Ruken against the local stand-in.

## Decisions

- Block incorrect behavior, security or privacy failures, data loss, broken accessibility and missing coverage
  for material risks. Give the consequence and reproduction steps in the evidence for each blocker.
- Record optional polish and unrelated cleanup as follow-ups. Report each finding in this format.

`file:line | blocking or follow-up | evidence | expected behavior | fix`

## Experience

- Apply the “drunk grandma” test. Can a first-time player tell what happens next from the plain words on screen?
- Play the opening minute cold. Assess onboarding, control feel and feedback. Mute audio and verify that cues
  still work, the visual hierarchy is clear and HUD text remains readable.
- Compare each changed view on the private preview with its approved mockup. Show real browser screenshots
  inline on a small phone, tablet and computer in each supported orientation. Record screen sizes and label
  emulation evidence separately.
- Treat position or size differences of 8 px or less as nits, as well as a one-line change in wrapping if all
  words stay whole and visible. Missing, added or reshaped elements and differences over 8 px require correction
  or owner approval. Measure contrast, spacing and overlap. Accept golden diffs only for approved visual changes.
- Play the example in its Site frame and on an upright small phone. At 640 × 360 check the 212 px game box.
  Try Normal and Bigger text 2 with dyslexia-friendly letters in English and Spanish. Check for clipping under
  HUD chips and fades, including the last action on the finished screen.
- Require harness and Playwright layout checks on shell sheets or transitions to await `document.getAnimations()` and `document.fonts.ready` rather than fixed millisecond sleeps.
- Check touch, gamepad, keyboard with visible focus, mouse and trackpad. For input or menu changes, complete
  separate keyboard-only and gamepad-only walks.
- Target 60 fps and keep at least 30 fps for playable content. Measure on real target hardware.

## Re-check

Have an independent reviewer reproduce each blocker on the original revision and repeat the same steps on the fix.
Check for regressions and identify the reviewed commit before approving.
