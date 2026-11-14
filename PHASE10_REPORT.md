# Phase 10 — Visual and interaction polish

Implemented locally on 13 November 2026. No deployment. The existing city remains the homepage; roads, vehicle simulation, A* navigation, store registry and content routes remain persistent.

## Delivered

- Original shared asphalt, slab, plaster, brick, metal and fabric artwork, metre-based UVs, realistic brick course scale, material roughness and warm afternoon light. One directional shadow source; generated low-intensity reflection environment; atmospheric depth from 110–230 m. No bloom or particle layer.
- Road bend/end caps follow the existing swept-radius road contract. Markings, curbs, plaza crossing, drains, inspection covers, paving, slatted benches, bins, branching trees and a restrained background skyline improve street coherence. Reversed sidewalk normals and coplanar curb tops that caused visible artifacts were corrected.
- All eight landmarks retain their distinct roof/silhouette briefs and now have grounded plinths, framed glazing, rainwater hardware, original printed graphics, doorway frames/handles and animated recessed sliding doors. Signs have physical supports and smaller fascia proportions so architecture stays visible. Arena uses brick/trusses, Registration circular ticket details, Campus fins/directory artwork, Schedule a mast/noticeboard, Media shutters/loft, Arcade cabinets/sawtooth roof, and TSDC a clearly fictional terraced pavilion.
- The original cream/red Field Car is now an actual local GLB with rounded/profiled exterior, wheel arches, mirrors, metallic rims, animated front steering/wheel roll, brake/reverse lamps, bounded pitch/roll, sage seats, steering wheel and a live compact speed/gear instrument. Cockpit pieces stay below the principal road view. The GLB swaps through the same rig/controller after handoff; a failed asset retains the authored mesh. Static meshes batch inside the rig without merging animated pivots.
- Chase look-ahead settles smoothly through reverse and adds at most 0.45 m of lateral turn anticipation. No extra camera shake or speed FOV effect. Existing spring, obstruction handling and saved camera state remain.
- Door/threshold feedback, short paper entrance/return veils, HUD settling and mobile prompt spacing. Reduced motion disables added decorative motion; entry duration remains 0.85 s. Intro timeline shortened from 13.2 to 9 s with a shorter street segment, rather than a faster full-district fly-through.
- Original synthesized engine pitch/load, low city/road air and short entry/arrival cues share the existing explicitly unlocked audio context/master. Default mute, immediate master mute, source teardown on blur/hidden/disposal, and approximately 8 dB content ducking. These are development sounds, not recordings or a mastered soundtrack.
- Local Anton display font for environmental signs, destination headlines and kinetic type; unchanged readable system body/HUD faces. Original source licence, URL, date and SHA-256 are included.

## Files changed

New runtime modules: `MeshPrimitives.js`, `SurfaceTextures.js`, `FieldCar.js`, `EnvironmentArt.js`, `CityAudio.js` under `src/city/`.

Updated runtime: `Geometry.js`, `Materials.js`, `Landmarks.js`, `CityScene.js`, `DrivingCamera.js`, `CityApp.js`, `main.js`, `city.css`; `intro/CityIntroTour.js`, `IntroDirector.js`, `IntroGraphics.js`, `IntroAudio.js`; root `index.html`.

Assets: `assets/models/envision/field-car.glb` and `SOURCE.md`; `assets/fonts/anton/Anton-Regular.ttf`, `OFL.txt`, `SOURCE.json`. No third-party car/building GLB or college media was downloaded.

Production/QA: `scripts/build-field-car.mjs`, `acquire-display-font.mjs`, `verify-visual-browser.mjs`; updated `verify-city-geometry.mjs` and `serve.mjs`; `tests/art.test.mjs`, updated intro shot-boundary test; `package.json`/lock add pinned Three and playwright-core developer tools. No bundler or mandatory Node production dependency.

Documentation/evidence: `README.md`, `ASSET_MANIFEST.md`, `INTRODUCTION_GUIDE.md`, this report and `artifacts/phase10/` captures/results. Previous phase reports remain historical records.

## Actual tests

| Check | Result / limits |
| --- | --- |
| Automated regression suite | 91/91 pass: all previous 88 plus actual GLB rig/budget/envelope, upward road/sidewalk normals/curb clearance and shared audio consent/ducking/teardown. Final cockpit mesh adjustment also passed the targeted art tests. |
| JavaScript syntax | 92 project JS/MJS files pass; node_modules/backups excluded. |
| CPU scene geometry | Eight building footprints and entrance anchors match registry; 14,520 landmark triangles; static material batches merge. Street and both car modes construct/update. 541 camera samples and exact handoff pass with pinned Three r170. |
| Rendered browser | Isolated headless Brave at localhost, temporary browser data; 1440×900, 390×844 and 844×390. In-app bridge could not connect. Exact pinned Three/GSAP CDN imports are fulfilled from installed development copies, so live CDN/network resilience is not established. |
| Real page interactions | Load/Skip, acceleration/braking, settled cockpit, Quick Browse, eight physical entrance/door/content/return loops, correct pages, frozen vehicle while reading, unchanged saved vehicle JSON and camera preference. Eight browser store visits use controlled valid parking poses; they are not represented as eight manually driven trips. Route matrix coverage comes from the simulation tests. |
| Intro/audio/touch | Full nine-second replay and handoff; sound context enable and mute; actual browser audio graph, not a listening test. Emulated simultaneous steering + accelerator and touch cancellation; portrait/landscape resize. No physical phone was available. |
| Loading/lifecycle | One vehicle GLB request, one city canvas during play. Teardown leaves no scheduled city frame, renderer canvas, city audio nodes or renderer-tracked geometry/textures. See machine-readable browser-results.json. |

Rendered evidence: [opening chase](artifacts/phase10/city-desktop.png), [cockpit](artifacts/phase10/cockpit-desktop.png), [portrait](artifacts/phase10/city-mobile.png), [landscape](artifacts/phase10/city-mobile-landscape.png), [eight-facade contact sheet](artifacts/phase10/facade-contact-sheet.png), individual `facade-{store}.png` and `store-{store}.png`, and [browser results](artifacts/phase10/browser-results.json). Facade captures use a controlled inspection camera; they do not change gameplay camera routing.

The final captured frame reported 119 draw calls and 49,920 triangles, with one city renderer. Counts vary with camera/frustum and are not a full-district maximum or an inclusive shadow-pass budget qualification. No 60 FPS desktop / 30 FPS phone claim is made.

## Comparison with CREATIVE_DIRECTION.md

| Approved criterion | Current evidence / remaining gap |
| --- | --- |
| Bright paper/charcoal/red/yellow/sage identity, warm daylight | Implemented throughout existing city and optional audio/animation; no dark/neon treatment. Artwork is still development quality. |
| Recognisable destinations beyond labels | Eight differentiated roof/façade/entrance treatments captured. Artist-approved elevations and the specified 4-of-5 reviewer silhouette test are not complete. |
| Original cream/red exploration car; cockpit; bounded body motion | Original GLB exists: 1,241,800 bytes, 12,692 triangles including cockpit. Rig, lights, envelope and motion caps tested. Production UV/trim atlas, material consolidation, explicit LODs and automotive surface/art review still required. |
| Street continuity and close materials | Upward surfaces, curb clearance, actual road-radius caps, scale-aware UVs and shared PBR values verified. Eight threshold captures exist. Full 1–3 m artist inspection and richer approved normal/ORM materials remain outstanding. |
| ≤9 s intro; 0.8–1.2 s entry/return; exact pose restore | Nine-second timeline and 0.85 s store transitions; full replay and unchanged state pass. Real-device motion comfort and wall-time performance under load remain unqualified. |
| Signature opening includes HQ, Registration and distant Campus roof | The preserved arrival orientation faces the plaza/Campus/Schedule; HQ/Registration appear in separate intro shots. The specification's simultaneous signature composition is not yet met. Resolving it needs a dedicated composition/layout review, not a false claim of completion. |
| Name readable at 25 m desktop / 15 m mobile | Physical signs and DOM equivalents retained, font locally supplied. Facade captures look readable; formal fixed-distance capital-height measurements and 200% zoom/contrast audit have not been completed. |
| Mobile usability and performance | Touch emulation/cancellation and viewport captures pass. Physical-phone simultaneous gestures, safe areas, heat/GPU behaviour, 60/30 FPS and three-minute P95 traces are not qualified. |
| Licensed/owned art and sound | Original meshes/material artwork/synth audio; Anton retains SIL OFL/source metadata. No downloaded final architecture, engine recording, gallery media or soundtrack is claimed. |
| Accurate campus and truthful content | Demonstration map remains clearly labelled; real plans/scans, current programme, media and registration configuration remain pending. No invented campus layout or registration confirmation added. |

## Remaining production work

This is a substantial polish pass on the playable development district, not approval of primitive masses as final architecture. Final eight landmark façades need authored edge/roof/side-elevation detail, coherent high-quality trim/normal/ORM artwork and visual approval. The background skyline and vegetation are deliberately simplified, and large lawn areas still feel sparse. Car shell/door contours and cockpit need an artist pass; reflection environment is generated, not a location HDR capture. Audio needs suitable original/licensed recordings, optional soundtrack, perceived-level balancing and listening on headphones/phone speakers. No production loudness claim is made.

Review the chase, cockpit, two vertical-slice façades and mobile frames first; then approve/replace the remaining six architecture assets through existing registry slots. Complete formal sign/contrast/reduced-motion visual checks, silhouette study and named-device performance tests before release. No deployment was requested or performed.
