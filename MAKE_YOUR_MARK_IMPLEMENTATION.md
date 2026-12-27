# ENVISION Make Your Mark

Implemented locally on 17 December 2026.

The homepage opening now follows Rosie into Studio Lane. An overhead light comes on, briefly cuts out and steadies as she turns toward the wall. She approaches, raises the spray can, and hands aiming and painting to the visitor. **Break the frame** lowers the can, pulls the camera back and reveals the official ENVISION logo above the painted wall. The camera moves back toward the artwork as three geometric pieces sweep into the existing homepage.

## Try the interaction

Open `/?intro=1` to replay the opening. Move over the wall and hold the primary mouse button, or touch and drag. Choose a color and adjust Size or Density on the paint bar. The desktop wheel also changes size. Clear or R asks for confirmation. Escape during painting stops the spray and focuses the finish action. Skip intro stays visible. The visitor can finish with an empty wall or paint for as long as they like.

## Reused assets and animation

- Rosie by AaronNg uses the existing optimized, licensed GLB and its 40-joint skin. The source supplies one in-place `Armature` run cycle. The approach adapts its playback using distance, rotation blending and a sole-grounding pass. Its gait therefore approximates a walk. The light reaction, idle, can preparation, arm aiming and retreat use procedural posing.
- The existing Polyfork spray can is mounted on `R_Hand_32`. The two-bone arm solver uses `R_Upperarm_34` and `R_Forearm_33`, with reach limits and elbow placement. The real wrist moves as the bottle is oriented toward the wall hit. `Head_17` turns toward the light, and the existing sole vertices and foot bones are reused.
- The existing Studio Lane set supplies the plaster panel, masonry, pavement, fittings and signs. A practical overhead housing, warm spotlight and restrained cone sit over the paint wall. The logo uses the original PNG and a separate reveal layer over the paint.
- Audio is synthesized through the existing intro audio class. Footsteps, light cues, can shake, continuous spray hiss, release and reveal sounds are enabled through the Sound button. There is no new downloaded soundtrack or asset.

The pre-change intro source and HTML are backed up in `backups/make-your-mark-2026-12-17/`. Hash checks verified the Rosie GLB, can GLB and official logo. Existing attribution remains on the cinematic credits page.

## Implementation files

| Files | Role |
|---|---|
| `src/festival/intro/IntroGate.js`, `intro.css` | Modal controls, instructions, skip/replay, accessibility fallback, callback and geometric handoff |
| `src/festival/intro/MarkScene.js`, `CinematicTimeline.js`, `MarkCamera.js`, `WallLighting.js` | Single renderer and frame loop, ten cinematic states, camera blocking and lamp cues |
| `src/festival/intro/InteractiveCharacter.js` | Existing rig/prop reuse, pose blending and live arm targeting |
| `src/festival/intro/GraffitiTexture.js`, `SprayController.js`, `SprayParticles.js`, `PaintPalette.js`, `SpraySound.js` | Wall UV input, aerosol strokes, pooled mist, brush settings and gesture audio |
| `src/festival/intro/Alley.js` | Exposes the existing logo compositing uniform to the new sequence |
| `index.html`, `intro-credits.html` | Updated intro boot wording and asset/animation credits |
| `scripts/verify-make-your-mark.mjs` | Browser regression and captures for the interactive opening |

## Rendering and lifecycle

Only the designated plaster overlay receives paint. Raycast UVs map to a transparent 2048px desktop or 1024px mobile texture. Interpolated, grainy stamps accumulate and upload only when the texture becomes dirty. Wall details remain visible through the translucent spray. The final logo is composited above the user's work. Its upper placement leaves room for artwork below and around the image.

A bounded pool emits from the bone-mounted nozzle while a valid spray gesture is held. Pointer release, cancellation, blur and visibility changes stop spraying. The renderer pauses on tab hide and disposes geometry, textures, skeletons, audio and its frame callback on exit. DPR and shadow cost scale down on slower rendering. The introductory motion and flicker are bypassed with the static identity treatment when reduced motion is enabled. Asset failure also falls back to that treatment.

The working animation is a prototype adaptation of the supplied rig. Fine finger articulation, custom motion-captured walking, and sensor aiming were outside this implementation. Touch and direct on-wall aiming are the supported mobile inputs.

## Verification

The full Node test suite passed **163 tests**. Local Brave/Playwright checks covered the ten states, raycast wall painting, wrist movement and nozzle alignment, particle emission, mixed paint colors, brush settings, two-step clear, Escape, optional audio, artwork persistence during the logo reveal, homepage completion and cleanup, desktop replay and Skip, portrait touch painting, landscape resize, touch cancellation, reduced motion and invalid-asset fallback.

Browser evidence is in `artifacts/make-your-mark/`, including the walk, light discovery, paint, reveal, portrait and landscape captures and the machine-readable report. Touch was browser automation using touch input events. Physical-device performance and other browser engines were outside this run.
