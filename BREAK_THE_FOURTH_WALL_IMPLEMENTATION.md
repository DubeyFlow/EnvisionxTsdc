# ENVISION Break the Fourth Wall

Local implementation, 17 December 2026.

At Studio Lane, a practical overhead light reveals Rosie near a concrete wall. She makes one stroke with the spray can. Color branches from the stroke after the spray ends and lifts off the wall in seven angular forms. Rosie turns toward the visitor and reaches for an illuminated seam. The seam runs from her hand to the film's edge. Pulling an edge bends it and distorts the picture. Releasing a short pull lets the edge recover. A full pull breaks the film boundary and sends its fragments aside as the official logo lands on the homepage.

## Experience

The desktop and portrait cameras have their own blocking. The opening holds a small figure under the lamp, the anomaly shot moves closer to the can and wall, and the contact shot prioritizes Rosie's face and reaching hand. The input is available after the brief authored sequence. Both edges accept mouse and single-finger drag. **Continue** runs the same finale by touch or keyboard. **Skip intro** is available from asset loading onward. The familiar homepage replay control and intro completion event remain in use.

The palette comes from the supplied logo and existing brand art. A warm lamp, cool bounce, concrete texture, contact shadows and the darker alley establish the shot. The changing image aperture and SVG edges follow the drag. An illuminated seam stays aligned to the projected hand. The fracture uses eight authored edge pieces and the existing seven raised forms. The final asset is the official `logo.png`, revealed with an angled mask and aligned to its position on the existing homepage.

Audio uses the existing synthesized Web Audio approach. A visitor gesture enables it. Electrical cues, brief footsteps, the authored spray, the contact sound, drag tension, fracture and reveal have separate timing. The static logo treatment opens the website when reduced motion, resource loading or graphics availability requires it.

## Checkpoint and assets

The nested Git checkpoint is `backups/fourth-wall-2026-12-17`, commit `b634eec`. It records the working intro source, homepage entry markup, credits, source HEAD reference and a preservation manifest. This keeps the previous opening recoverable alongside the current working tree.

The existing 40-joint Rosie GLB, Polyfork spray can, Studio Lane geometry, official logo and local type are reused. The can stays attached to the right hand. The acknowledging gesture reaches with the left arm using a constrained two-bone solve. The screen contact is a cinematic composite aligned to the projected hand. The model supplies one authored in-place run cycle. Short steps use its blended poses and the existing sole placement pass. Idle, turn, spray, head reaction and hand contact are procedural. Dedicated walking, facial expression, eye-target and hand-contact clips would improve those moments.

## Integration files

| File | Change |
|---|---|
| `index.html` | Intro-only stylesheet link and boot text |
| `intro-credits.html` | Current cinematic title and explanation of the source rig |
| `src/festival/intro/IntroGate.js` | Single entry, state/loop coordination, controls, static fallback and homepage logo handoff |
| `src/festival/intro/Alley.js` | Exposes the existing plaster panel to the cinematic environment |
| `src/festival/intro/fourth-wall/FourthWallScene.js`, `StudioLane.js` | Shared scene resources, practical light, concrete, one renderer and disposal |
| `src/festival/intro/fourth-wall/FilmTimeline.js`, `FilmCamera.js`, `FilmActor.js` | Eleven cinematic states, separate portrait blocking and original character rig posing |
| `src/festival/intro/fourth-wall/LivingGraffiti.js` | One wall texture for the stroke and branching growth, plus seven matching extrusions |
| `src/festival/intro/fourth-wall/FrameBoundary.js`, `film.css` | Pointer capture, spring deformation, authored break shapes, logo reveal and portrait controls |
| `src/festival/intro/fourth-wall/FilmSound.js` | Optional ambience and synchronized cues |
| `scripts/capture-fourth-wall-stills.mjs`, `scripts/verify-fourth-wall.mjs` | Still composition review and repeatable browser regression |

The homepage's cinematic entry no longer mounts the previous painting toolbar or starts its renderer. The film owns one renderer and one animation loop, pauses while the document is hidden, and disposes the model, textures, materials, audio and canvas on completion. DPR is capped and the renderer lowers resolution and disables shadows after a slow initial rendering sample. The optimized Rosie mesh remains the largest draw cost.

## Verification

The still capture script produced six desktop and portrait compositions before the interactive sequence was added. Review led to a wider first shot and a reach that clears Rosie's face. Final checkpoint captures cover the opening, the stroke, the floating forms, projected contact, pull, fracture, reveal, homepage handoff and phone layouts.

All 163 project tests and nine browser check groups passed. The browser reported zero unexpected errors. The test compares wall texture progress against lifted geometry, verifies reversible edge movement, exercises mouse, touch and keyboard paths, and checks renderer disposal and fallback. It also opens World, Event Details, Registration and Live Campus through their normal routes. The checkpoint manifest verifies 129 files, including the cinematic GLBs, official logo, city source, campus source and data files.

The local headless desktop sample at 1440 × 900 and DPR 1 captured 60 frame intervals, with a median of 7.0 ms and a 95th percentile of 13.9 ms. The sampled frame used 43 draw calls and 93,717 triangles. The full measurements are in `artifacts/fourth-wall/browser-report.json`.

Browser verification uses the existing local Brave/Playwright harness. Touch inputs are browser-emulated. Physical phone performance, Safari and Firefox remain unverified. The original festival data and production registration status still apply. Nothing was deployed.
