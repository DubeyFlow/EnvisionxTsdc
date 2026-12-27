# ENVISION cinematic intro 3.0 — nighttime graffiti escape

Implemented 2026-11-17. The existing cinematic was upgraded in place; the ENVISION 2.0 website was not rebuilt. Nothing was deployed.

## Backup and preservation

Recoverable backup: `backups/intro-3-2026-11-17T08-48-24-480Z/`.

It contains the original intro directory, original credits, integration files, audit/capture/test scripts, implementation report, pre-change Git status, SHA-256 manifest and a camera/timing baseline. Existing uncommitted work was preserved; no Git reset/clean/discard was used. Original downloaded assets remain in place.

`artifacts/intro3/preservation.json` confirms that `CameraDirector.js`, homepage `index.html`, `site.js` and the actual handoff function inside `IntroGate.js` match the backup byte-for-byte. The original walls, roadway, pavement, windows, signs, pipes, utilities, props, paint reveal and mist remain. The old character is not loaded or rendered by the current intro.

To roll back this upgrade, restore the backed-up `src/festival/intro/` files and `intro-credits.html`; restore the backed-up cinematic QA scripts if desired. The old character asset is still available, so the old configuration works again. The new optimized Rosie asset can remain unused. There is no need to reset the repository or overwrite unrelated page work.

## Files changed or added

| File | Change |
| --- | --- |
| `src/festival/intro/Character.js` | Real skin/mixer/action controller, authored painting/reaction, source run, cadence matching, grounding and bone-relative can |
| `src/festival/intro/EscapeScene.js` | Night lighting, Rosie loading, accurate model-ready messages and skeletal/shadow cleanup |
| `src/festival/intro/Alley.js` | Existing set retained; practical/neon strips added; mural responds to light; shared spotlight update |
| `src/festival/intro/SpotlightDirector.js` | New catch/track/return/reveal spotlight and soft transparent beam |
| `src/festival/intro/config.js` | Rosie paths and camera retiming function |
| `src/festival/intro/IntroGate.js` | Updated shot captions/model-ready status; working handoff retained unchanged |
| `intro-credits.html` | AaronNg/Rosie attribution, licence/source and optimization disclosures |
| `assets/models/intro/rosie-optimized.glb` | New runtime derivative of the supplied Rosie, not a substitute character |
| `scripts/prepare-rosie.mjs`, `preview-rosie.mjs`, `verify-rosie-animation.mjs` | Reproducible optimization, isolated source-clip preview and animation/material/grounding validation |
| Existing cinematic audit/inspect/capture/verify scripts | New `artifacts/intro3/` output paths; Rosie/source checks and recording completion assertion |
| `artifacts/intro3/` | Asset audit, original clip preview, final shots, numeric validation, preservation proof and recording |

No new package installation or production build step was added. The World, vehicle/NPC/store/campus code, event data, registration service and other page compositions were not edited by this upgrade.

## Actual Rosie asset and optimization

The downloaded source is actually named:

`assets/intro models/rosie_rigged_cartoon_girl_character.glb`

The requested display filename “Rosie Red Cartoon Girl Character.glb” is not the on-disk filename. The discovered file's embedded title is **Rosie Rigged Cartoon Girl Character**, attributed to **AaronNg** under **CC BY 4.0**. No source file was renamed or moved. Its SHA-256 remains:

`4d2edbaabcf869cfef4e1aa308ca24e4907248efa7df9e3ccce7559471bfa23d`.

| Property | Source | Runtime derivative |
| --- | --- | --- |
| Bytes | 33,678,772 | 6,846,712 |
| Triangles | 359,022 | 89,753 |
| Skinned meshes | 3 | 3 |
| Skeleton | 1 skin / 40 joints | Retained |
| Textures | Three 4096×4096 images | Base colour 2048×2048; normal and metal/roughness 1024×1024 |
| UV channels used | Colour 0 / roughness 1 / normal 2 | All retained; only unused UV data removed |
| Animation | `Armature` | Unchanged source track data |

The derived GLB is loaded with the existing Three.js `GLTFLoader`. Original material slots, joints, skin weights and inverse bind data remain. Source bounds are approximately 0.391 × 1.000 × 0.419 units; the character is normalized to 2.5 scene units in bind pose and reoriented from source +X to controller +Z. Runtime heading then points her toward the wall or along the escape path.

Attribution is embedded in both source and derivative and linked publicly in Cinematic credits. The remote Sketchfab page returned 403 during inspection; the licence record is the explicit CC BY notice embedded in the supplied source. No additional character or city was downloaded.

## Clips and animation implementation

Exactly **one embedded clip** was found: **`Armature`**, duration **1.3083334 seconds**, with **37 quaternion rotation tracks**. It has no translation/root-motion tracks. It was played and sampled in the isolated source preview before integration; screenshots show alternating leg poses and arm swing. This is the real running motion used in the escape, not the old vertex-deformation fallback.

The real `AnimationMixer` and `AnimationAction`s blend two clearly identified authored skeletal clips (`ENVISION_Paint`, `ENVISION_Reaction`) into the original `Armature` clip. Painting uses the actual right upper arm/forearm/hand hierarchy with a two-bone aim solution, plus restrained head/spine motion. The reaction turns her head and upper body toward the off-screen light before the running transition. These are authored poses, not additional embedded clips.

The running clip is sampled from distance traveled, avoiding duplicate root translation. Measured stance-foot speed is approximately **2.90968 scene units/second** at native cadence. At the retained **4-unit/second** cruise speed, playback is approximately **1.37472×**; the same smooth acceleration integral drives both root travel and animation phase. Pose weights crossfade over the reaction/run transition.

The source's endpoints differ by up to about 19.5° at the right upper arm. A short closing blend to the source's actual first pose removes the visible loop hitch without replacing its gait or altering its stored tracks. The measured before/after loop-boundary pose change is below 0.1°.

Rosie escapes along the existing pavement, rather than stepping diagonally across the raised curb mid-shot. A 5,746-sole-vertex check corrects root height against the actual pavement/curb/road heights. In 100 sampled visible-run poses, measured shoe penetration was zero within numeric precision, leg stride excursions exceeded 0.71 units, arm swing exceeded 0.83 units, and maximum grounding correction between samples was about 0.038 units. These are sampled scene checks, not a claim of full physical foot IK.

## Spray can and paint

The existing `assets/intro models/spray-paint-can-6e5292.glb` is reused unchanged. It is attached through **`R_Hand_32`**, with scale compensation for the normalized skeleton and a corrected palm-relative position/orientation. Its actual nozzle transform supplies the unchanged 72-point mist system. The existing progressive ENVISION artwork reveal remains.

At release, the can is detached while preserving world position, orientation and scale. The existing gravity/bounce/roll trajectory is retained, with a transformed-bounds floor check added to prevent the real prop penetrating the pavement or road. The original removable cap remains a separate pavement prop.

## Night lighting and security beam

The night treatment uses a deep navy sky/fog, low blue hemisphere/moon fill, blue character rim light, localized warm streetlights and restrained emissive fixture strips. The broad lighting was balanced down while retaining localized pools of light and readable Rosie/mural silhouettes. There is no bloom or post-processing dependency.

The pale warm security SpotLight follows the same scene clock as the actor and camera:

1. At about 3.1 seconds, sweep across the wall and catch Rosie.
2. Track her actual position briefly during the escape.
3. At 6.5 seconds, leave her and sweep continuously back toward the mural.
4. Settle on the finished artwork around 8.15 seconds and hold through the reveal/push-in.

The transparent cone uses a fading shader rather than an opaque triangular sheet. Its apex, axis and radius are derived from the actual light/target geometry. Moon and security shadow casting alternate; shadow maps and pixel ratio retain mobile caps. No disconnected timers control the spotlight.

The mural is now a rough lit surface rather than permanently unlit artwork, so the real spotlight creates the payoff. During the final close approach, its shader converges to the original logo colour for the preserved DOM handoff.

## Camera and homepage preservation

The original camera director's positions, look targets, chase relationship and turn-back/push paths are unchanged. A continuous external time remap adjusts the existing choreography to the new story:

| Beat | Current scene time |
| --- | --- |
| Secret artist | 0–3.1 s |
| Caught in the light | 3.1–4.5 s |
| Escape/chase | 4.5–6.5 s |
| Light/camera return | 6.5–8 s |
| Mural reveal/hold | 8–9.7 s |
| Push-in | 9.7–10.8 s |
| Existing DOM handoff | About 1.05 s more |

The full directed playback is about **11.85 seconds**, excluding genuine loading time. The logo still projects into the matching DOM image and settles onto the real hero while the paper aperture reveals the actual page. No screenshot homepage, black screen, hard reload or replacement transition was introduced. Skip, Escape, replay, session gating, scroll restoration, focus restoration, reduced motion, failure/timeout recovery and disposal remain in place.

## Actual checks

- `npm test`: **144 passed, 0 failed**, including the existing driving, collision, Auto Drive, store, campus, registration and media tests.
- `verify-escape.mjs`: **11 browser check groups passed** for normal playback/handoff, two-model loading, audio gesture, can drop, existing routes, session gating, replay/Skip/Escape, context loss, portrait framing/resize, reduced motion, asset failure and loading timeout. No normal-path uncaught errors or missing asset responses were recorded.
- `verify-rosie-animation.mjs`: source SHA unchanged; source and derivative clip inputs/outputs identical; every referenced texture UV channel exists; visible arm/leg cycles, grounding, prop floor clearance, loop seam and spotlight catch/track/mural targets checked in the actual browser scene.
- `verify-frame2.mjs`: **14 website regression groups passed**, including eight zero-violation automated axe scans, mobile content navigation, draft registration and the preserved World smoke test. This is not full accessibility certification.
- Actual final camera-beat screenshots, source-clip screenshots and a continuous browser recording are in `artifacts/intro3/`. The recording completed with reason `complete`, zero pending intro frames, zero remaining canvases and no overlay over the real homepage.
- Hash comparison confirms the original camera director and homepage handoff remain unchanged. Existing unrelated uncommitted files were not discarded.

The in-app browser bridge was unavailable, so the project's isolated Brave/Playwright harness rendered the actual pages. Its matching installed Three.js/GSAP modules replace CDN responses for repeatable tests. Physical iOS/Android/Safari performance and live CDN delivery remain unverified; no real-device FPS target is claimed. The optimized model is still substantially heavier than the former low-detail boy, and slow-device/static fallbacks remain important.

## Preview and remaining limitations

Run the existing development server with `node scripts/serve.mjs`, or use the already running local server:

- Force the new intro: `http://127.0.0.1:8000/?intro=1`
- Direct website: `http://127.0.0.1:8000/?intro=0`
- Inspect a shot: `/?intro=1&introTime=1.5`, `3.7`, `5.7`, `8.7` or `10.7`; Skip exits inspection.
- Replay opening remains in the footer.

Rosie has a real run, but no separate embedded idle/painting/startle/facial clips; those non-running poses are authored on her skeleton. Grounding/cadence matching is cinematic rather than a general-purpose physics/foot-IK system. Geometry/texture optimization is intentionally lossy and was visually inspected. Physical-device and broader cross-browser QA should precede release. Nothing was deployed.
