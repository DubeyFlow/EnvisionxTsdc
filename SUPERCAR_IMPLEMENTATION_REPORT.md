# Milestone E — E1/E2 implementation

15 November 2026. **E1 and E2 are implemented. Stopped before E3/E4. No deployment.**

## Source, checkpoint and scope

Recoverable pre-change Git commit: **`a11f8da`**, `Checkpoint NPC D1-D2 before supercar E1-E2`. D1/D2 exist: sixteen real animated Quaternius pedestrians, sidewalk routes, Walk/Idle and an occupied-path waiting guard. Advanced approach awareness, evasive reactions and social scenes are not implemented.

The actual supplied file is `assets/vehicles/cyberpunk_car.glb` (2,491,076 bytes). The A/B validated intermediate is `assets/models/neon-validation/cyberpunk-car.glb` (2,072,628 bytes). Both remain untouched. The production derivative is **`assets/models/supercar/supercar.glb`**, 2,074,980 bytes. It is the same supplied car, not a substitute.

“Cyberpunk car” by [4d_Bob](https://sketchfab.com/3d_Bob), [original source](https://sketchfab.com/3d-models/cyberpunk-car-b4301ff99d214d16a7a43708a5866bf0), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source correspondence was corroborated in A/B and is recorded in embedded metadata and `ASSET_INTEGRATION_REPORT.md`. Production credits are linked from the city and the Controls dialog. `vehicle-credits.html` identifies the artist, source, licence and modifications without implying endorsement. No external car, textures or sound recordings were downloaded for E.

## Model preparation and runtime adapter

`node scripts/prepare-supercar.mjs` reproduces the derivative offline with the existing development tools. Source transforms are baked into positions, normals and tangent frames. It exports Y-up, forward −Z, centred X/Z, tyre contact at local Y=0. Length **4.050 m**, width **1.668 m**, height **1.053 m**; visual root Y=0.025 m clears the existing road surface.

The original is one combined mesh. Positional connectivity across UV seams identifies whole connected islands; no rectangular cuts through the body and no duplicate wheels. Each wheel contains the original tyre, rim and disc: **1,288 triangles each**. Body: **6,272 triangles**. Total source geometry remains **11,424 triangles**. Weld/Meshopt export preserves the four embedded 1024×1024 colour, packed ORM, normal and emission images; image bytes are checked against the validated source. `rig.json` records hashes, bounds, pivots, island assignments and output metrics.

| Wheel | Pivot X/Y/Z, metres | Spin radius |
|---|---|---|
| FL | −0.679 / 0.306 / −1.087 | 0.306 m |
| FR | +0.679 / 0.306 / −1.087 | 0.306 m |
| RL | −0.695 / 0.306 / +1.076 | 0.306 m |
| RR | +0.695 / 0.306 / +1.076 | 0.306 m |

`SupercarRig.js` implements the existing root/update contract. Wheel rolling comes from the controller's accumulated travel with a .34/.306 visual radius conversion. Front steer parents rotate independently; rear wheels do not steer. Reversing reverses wheel rotation. Source calipers remain fixed body geometry. This is an exploration rig, without Ackermann steering, a steering-knuckle rig or physical suspension.

`CityScene` requests the derivative once through the existing asset cache after intro completion. Until ready, the existing authored car remains usable. A failed model/rig retains the optimized Field Car; failure of both downloads retains procedural Field Car geometry. Replacements release old visual geometry. No renderer, controller, scheduler or independent animation loop was added.

## Collision compatibility

Measured source vertices extended beyond the former three-circle proxy; simply keeping it would allow visible bumper penetration. `VehicleFootprint.js` now supplies five overlapping 1 m circles at longitudinal offsets −1.35, −0.7, 0, +0.7, +1.35 m. This conservative proxy covers every actual model vertex at full ±0.62-radian steering lock and sampled wheel roll. Road/building collision and NPC occupied-space detection share it. NPC detection adds its existing safety allowance.

Controller acceleration, braking, reverse, speed limits, bicycle wheelbase, fixed step and navigation tuning are unchanged. All route regression tests pass with the corrected footprint, including 56 ordered store-to-store trips and 64 destination/start combinations. This is a collision-envelope compatibility correction, not E3 driving tuning.

## Lamps, materials and cameras

- Original PBR maps/UVs remain assigned; colour/emission use sRGB and normal/ORM stay linear. Source emission strength is restrained on body and wheels. Reflections reuse the existing shared environment; no moving cube camera.
- Two non-shadow headlight spotlights illuminate nearby road surfaces. Low quality uses one beam and hides underglow; Medium/High use both. Existing city shadow presets still control vehicle shadow rendering. No vehicle-specific bloom pass.
- Original rear emission stripes retain dim amber running light and respond bright red to braking. A body-local shader mask confines the response to rear lamp pixels; front/rim emission does not brighten with the brake.
- Two small supplemental reverse LEDs are authored additions, not claimed to be original supported fixtures. They emit white during reverse. Cyan underglow is a low-opacity generated radial texture.
- Existing chase spring, obstruction handling, reversing behavior, switching and FOV are retained. There is **no verified usable interior**. First-person mode uses a clean hood-level fallback: 1 m forward, .25 m to the side, 1.2 m eye height. No fabricated dashboard or substitute cockpit.
- Existing optional original synthesized CityAudio remains speed-responsive, gesture-enabled and mutable. No licensed engine recording was supplied. No new audio node architecture or recording claim.

## Files changed

| Files | Purpose |
|---|---|
| `scripts/prepare-supercar.mjs`; `assets/models/supercar/{supercar.glb,rig.json,SOURCE.md}` | Reproducible topology separation, optimized derivative and provenance |
| `src/city/SupercarRig.js`; `src/city/CityScene.js` | Visual rig, materials, lamp response and cached/fallback loading |
| `src/city/DrivingCamera.js` | Model-specific first-person eye profile; chase behavior preserved |
| `src/city/VehicleFootprint.js`; `CollisionWorld.js`; `npc/PedestrianNetwork.js` | Shared conservative collision/occupancy envelope |
| `index.html`; `vehicle-credits.html` | Live attribution, including a readable link in Controls |
| `tests/supercar.test.mjs`; `scripts/verify-supercar.mjs` | Real asset/footprint tests, browser checks and captures |
| `scripts/browser-harness.mjs`; `scripts/verify-phase11.mjs` | Recognize the new primary asset; test both missing-car fallback downloads |
| This report; `VEHICLE_REGRESSION_TEST_REPORT.md`; `README.md` | Delivery, evidence and current status |

Store pages, billboards, NPC behavior, intro implementation, road graph, destination registry, AutoNavigator and CarController were not redesigned.

## Evidence and remaining work

See [VEHICLE_REGRESSION_TEST_REPORT.md](VEHICLE_REGRESSION_TEST_REPORT.md) for actual results and measured limits. Captures are in `artifacts/phase12-supercar/`: front/rear three-quarter, night headlights, red brake lamps, chase driving, first-person hood view, HQ parking and `actual-wheel-motion.webm`. Close-up views use a test-only camera; the recording uses real controller input with a following inspection camera. Brake capture freezes one actual braking frame for inspection. Normal gameplay uses the existing camera rig.

Remaining visual weaknesses: black source paint loses detail at unlit angles; headlight pools are approximate and have no shadow occlusion; there is no cockpit or detailed suspension; fixed source calipers do not steer with knuckles. Physical phone thermal/memory limits remain unqualified. Runtime car images are embedded PNGs, not newly converted KTX2 textures. Source-versus-final GPU comparisons and prolonged performance/memory runs belong to E4 and were not performed. E3 camera dynamics/body roll/driving refinement, E4 optimization and deployment remain deferred for approval.
