# The key

A local, automatic street scene. The exchange runs once, then the camera stays in place while a fresh cast arrives. The speaker button controls local audio. Captions follow the browser language in English or Spanish. Switching tabs suspends the clock.

This entry stays separate from the original spike and its preview. No scene resources, voice recordings or distribution permissions are included. Keep all local assets, generated builds and captures outside the checkout.

## Run locally

Use Node 24. Start with an empty directory outside the checkout. Copy `index.html`, `main.mjs`, `crowd.mjs`, `bindings.ts`, `street.ts`, `effects.ts` and `sound.ts` there. Install Vite and two local tarballs in this directory. The following versions go together.

| Package or data | Version |
| --- | --- |
| @automataframework/splat | 0.0.1 with RegionStream and backdrop support |
| @portable-scene/player | 1.0.0 with World and crowd physics |
| Binary manifests, world and behavior | 1.0 at 60 Hz |

Place the following local resources under the isolated directory's `public/` folder.

- `pair/` holds the two leads' manifest, behavior and binary files.
- `block/` holds the grocery block manifest, world and binary files.
- `extras/` holds ten unique participants in the same format as the leads. Set `extras` to true in the pair behavior to request these. With the flag absent, the host varies both leads' clothing and silhouettes for a smaller technical fixture.
- `audio/` holds `block.mp3`, `light.mp3`, `time.mp3`, `clink.mp3` and `home.mp3`. Dialogue and sound cues use the player's tick offsets.

Run `npx vite` in the isolated directory, or `npx vite build --base ./` followed by `npx vite preview`. Only use content you are permitted to handle. Check distribution rights separately before sharing any build.

## Check the host

From the original spike directory, run `node --test live/*.test.ts`. The deterministic tests inject a seed into the headless simulation. The browser chooses entropy once and exposes a detached diagnostic snapshot as `window.__street`. The snapshot has no gameplay controls.

## Isolated browser verification

Use the repository's locked dependencies, Node 24, npm and a Chromium executable. Set AUTOMATA_CHROMIUM if Chromium is outside /usr/bin. From the repository root run the following with the two package archives, a vetted input directory and a new output directory outside this checkout.

```sh
node scripts/verify-splat-live.mjs ../packages ../review-data ../captures
```

The input has the same four folders as public/ plus review.json. Its hashes object maps every relative input path to SHA-256 and sources records each origin. Establish trust in that inventory before running. The check installs both archives offline in a temporary directory, validates the build against the inventory, exercises a corrupted copy and checks native colors. It records frames and timing for three deterministic browser runs. The first run enables audio through the speaker button. A comma-separated fourth argument overrides the test seeds. Normal page loads always pick a fresh seed.

Optional speech keys live in the pair behavior under speech, grouped by spoken cue ID with tick and value fields. The actor clock runs at 60 Hz. Scene controls are confined to sound. Review output includes the scene to serve locally, run statistics and the exact collected-file inventory. The diagnostic timings include browser instrumentation. A viewport test is insufficient for measuring hardware capability.
