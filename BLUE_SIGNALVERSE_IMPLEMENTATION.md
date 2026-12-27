# ENVISION · Into the Signalverse

The 17.15-second opening runs on the existing homepage introduction path. The facility still follows the Stranger's walk to Signal 06, the restricted broadcast, the grab, and the pull through the CRT. Inside the signal, three authority messages become barriers that fracture into print panels before BREAK THE FRAME and the official ENVISION mark.

## Art and rendering

The site's primary blue is `#0866F5` in `src/festival/frame.css`, which also matches the homepage theme color. Sampling the opaque blue pixels of `logo.png` found the logo's main fill `#046AF8` and its highlight `#8CD4FC`. Cobalt metal, deep navy shadows, cyan diagnostics and ice-white type use those colors as their foundation. The original logo file is unchanged, including its gold details.

- The chamber uses the approved angular architecture, data conduits and receiver mounts. The final materials add blue halftone shadows, crosshatching, print grain and density that fades at small screen sizes. Callout signs and illuminated accents are on scene geometry.
- The Stranger uses the original GLB and rig. Clothing wear, seams and insignia are anchored to the mesh. The two existing walk cuts hold selected gait poses on a 12 FPS editorial grid. Root translation, the live camera, foot placement corrections and the physical grab use continuous time.
- All 28 CRTs retain their independent feeds. The takeover pushes a typographic print layer out in front of the main glass. The hand retains the scripted skeleton, original attachment and clipping plane. Ink edges and blue circuitry make its surface legible against the portal.
- At the first frames after grip contact, a single graphic envelope darkens the two figures and introduces printed silhouettes, directional strokes and a halftone burst. The strokes fall away during the pull. The full animation continues through the impact.
- The passage uses perspective-stacked panels drawn into the existing 2D finale canvas. Authority barriers split by tile, carrying pieces of the lettering and border with them. The climax drives a blue print plate through the remaining structure. Angular fragments converge behind slices of the official logo. The clean logo lands through the existing homepage handoff.
- Synthesized CRT hum, walking cues and the original ordered stings are reused. New voices align with contact, the three barrier breaks and the title impact. Sound begins only after a gesture and closes on exit. No external soundtrack or additional model is required.

## Editing and previewing

- Edit the common swatches in `signalverse/Palette.js`. The scoped CSS colors for the DOM reveal and fallback are in `src/festival/intro/broadcast/broadcast.css`.
- `/?intro=1` explicitly plays the opening. `/?intro=preview&from=grab&speed=slow` starts near the grab at one-third speed. `/?intro=preview&shot=impact` and `/?intro=preview&shot=climax` render those stills. The named stills are in `CameraTiming.js`.
- Append `quality=high`, `quality=medium` or `quality=low` to the query. High supports bloom and dynamic figure shadows. Medium keeps the illustrated scene and reduces the renderer budget. Low also removes the additional 3D fragments and caps pixel ratio at 0.85. Adaptive downshifting remains enabled during playback.
- The **Reduce effects** control stores the visitor's choice locally. `effects=quiet` enables it for a preview. It suppresses the impact burst, extra spatial fragments and bloom, and softens CRT modulation. The operating system's reduced-motion preference uses the branded static route. WebGL and asset failures reach the same route with **Skip Intro** available.
- Adjust editorial playback in `CameraTiming.js`. `SEQUENCE` in `BroadcastProgram.js` controls the existing CRT cues. `GRAB_CONTACT` drives both the printed impact and the sound cue. Edit `RULE_BARRIERS`, `BREAK_CUE` and `FINAL_BEATS` for the finale. Check the corresponding slow grab and named stills after any timing adjustment.

## Files

| Area | Files |
| --- | --- |
| Shared art and architecture | `signalverse/Palette.js`, `ArtDirection.js`, `InkMaterials.js`, `RelayArchitecture.js` |
| Chamber, TV and actors | `src/festival/intro/broadcast/BroadcastScene.js`, `Chamber.js`, `BroadcastController.js`, `ScreenGraphics.js`, `Receivers.js`, `Stranger.js`, `SignalHand.js`, `GrabSequenceController.js` |
| Contact, transition and sound | `src/festival/intro/broadcast/SignalAccents.js`, `ImpactPlate.js`, `SignalTunnel.js`, `BroadcastFinale.js`, `CameraTiming.js`, `SignalSound.js` |
| Lifecycle and interface | `src/festival/intro/IntroGate.js`, `src/festival/intro/broadcast/broadcast.css` |
| Verification | `scripts/verify-blue-signalverse.mjs`, `tests/signalverse.test.mjs` |

The browser uses the existing Three.js r170 dependency, the existing ENVISION display font, `assets/models/broadcast/crt.glb`, `assets/characters/teen-in-streetwear-base.glb` and `logo.png`. The hand geometry and audio are authored in code. Existing asset provenance remains recorded in `intro-credits.html` and the Illegal Broadcast documentation.

## Review materials

[Desktop shot sheet](artifacts/blue-signalverse/desktop-sheet.jpg) · [Portrait shot sheet](artifacts/blue-signalverse/portrait-sheet.jpg) · [Browser report](artifacts/blue-signalverse/browser-report.json)

Run `node --test tests/*.test.mjs` and `node scripts/verify-blue-signalverse.mjs` to repeat the local checks. The browser report records measured headless frame intervals, draw calls, geometry counts, timing and preserved-file checks. Browser viewport emulation gives composition and lifecycle coverage. Physical mobile GPUs, Safari and speaker playback were outside the verification setup.

All 169 project tests passed. Brave rendered 30 review frames and completed automatic playback in both tested viewports. The desktop and 390 × 844 low-quality reduced-effects runs each took about 16.9 seconds after the canvas had loaded. For 48 tracking samples per viewport, the headless desktop cadence was 7.0 ms median / 13.8 ms p95 and the portrait cadence was 6.9 ms / 7.1 ms. The tracking frame used 99 draw calls on desktop and 49 in portrait. These are browser harness observations on a single desktop machine.

Tests matched the 28 CRT positions, root motion, contact transforms, finger positions and camera cuts. The contact center and torso anchor coincided within numerical precision. The browser also verified early and late skips, one-third-speed grab playback, mute and audio closure, static fallbacks, both logo stages and the homepage handoff. Events, Schedule, draft Registration, Gallery, Live Campus and the playable city loaded. Returning from the city bypassed the intro. Browser checks recorded zero unexpected errors and matched 165 protected files.

Checkpoints are stored in `backups/blue-signalverse-final-2026-12-18/`. The pre-change commit is `d62ce75` and the final production snapshot is that repository's HEAD. The homepage, Live Campus, city, registration and other content routes retain their original files. Nothing was deployed.
