# Review

Use the review guidance from the base branch. Compare the diff with the requested outcome. Trace affected callers
and failure paths. Check that tests would catch a regression. Give the location, consequence and reproduction
for each blocking issue. Separate optional suggestions.
Recheck fixes before approving.

- Inspect public text and logs for sensitive data. Check identity, permissions and bypass paths on workflow changes.
  Check the fast PR gate and author checks on edits. Failures, cancellations and unexpected skips must block merging.
  Verify main builds and plays all cases once, including Ruken. Local builds and tests are approved.
- Use the private preview and compare each changed view with its approved mockup.
  Missing, added or reshaped elements and differences over 8 px need correction or approval. Minor spacing and a
  one-line change in wrapping with all text visible are nits. Measure contrast, spacing and overlap.
- Check touch, gamepad, keyboard with visible focus, mouse and trackpad. Verify English and Spanish.
  For playable content target 60 fps and keep at least 30 fps.
- Play the example in its Site frame and on an upright small phone. At 640 × 360 check the 212 px game box.
  Try Normal and Bigger text 2 with dyslexia-friendly letters in both languages. Check for clipping under
  HUD chips and fades, including the last action on the finished screen.
- Check content licences, fork isolation, private-name scans and the Ruken build when those paths change.
