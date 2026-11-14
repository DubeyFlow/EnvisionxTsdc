# Neon Rebellion — supplied sports-car integration plan

Milestone B only, 14 November 2026. The supplied car is inspected and converted for validation; **the city still uses the working ENVISION Field Car**. No change to controller, collision, camera or Auto Drive has been made.

## Verified source and structure

Input `assets/vehicles/cyberpunk_car.glb`, 2,491,076 bytes. Embedded metadata identifies **Cyberpunk car — 4d_Bob**, exact supplied Sketchfab model ID `b4301ff99d214d16a7a43708a5866bf0`, CC-BY-4.0, generator Sketchfab-15.42.0. Title/author/rounded 11.4k triangles and Attribution licence are corroborated by the indexed original model page; direct retrieval returned 403. See [original model](https://sketchfab.com/3d-models/cyberpunk-car-b4301ff99d214d16a7a43708a5866bf0) and [licence](https://creativecommons.org/licenses/by/4.0/).

The exact local source URL resolves the user's uncertainty about which download this is. No archive checksum comparison is claimed. Keep accessible attribution and a list of changes in eventual production credits; the lab already displays it. The author describes game-inspired retrofuturism, so ENVISION signage/world design should not copy that game's assets or map.

Actual structure: five named transform nodes ending in `cb_car_export_cb_car_0`, **one combined mesh, one double-sided material, 11,424 triangles, no skins and no animation clips**. Four embedded 1024×1024 PNG textures provide colour, packed occlusion/roughness/metallic, emission and normal. `KHR_materials_emissive_strength` sets strength 10 in the source. There are no external BIN/image dependencies and no separate named wheels, steering pivot, headlights or interior assembly.

Converted `assets/models/neon-validation/cyberpunk-car.glb`: 2,072,628 bytes (~16.8% lower), Meshopt geometry, original textures/UVs/material/emission retained. This is not a new rig or a texture redesign. Its four 1K uncompressed GPU images estimate ~21.33 MiB with mipmaps, excluding engine/driver allocations.

## Scale, orientation and envelope

Nested source transforms yield approximately **222.60 × 140.53 × 540.53 stored world units (XYZ)**. Do not assume this GLB already uses metres despite glTF conventions. A uniform factor `4.2 / 540.53` (~0.00777) produces a 4.2 m test length, ~1.73 m width, ~1.09 m height. The lab exposes this explicit preview without modifying the source. For actual integration, select a reviewed length around 4.0–4.1 m so the visual bumper stays within the current collision envelope; compute the final factor from exact bounds, not rounded documentation values.

Source appearance is a low, dark retrofuturistic sports coupe with cyan front lamps and amber rear lamps. Front/rear browser captures confirm that the decoded scene faces **−Z, Y-up**, compatible with the controller's forward convention; the remaining nested transforms still need normalizing. Exact axle centres, tyre ground contact and eye point must be measured in E. Bake or normalize wrappers once in an adapter root, centre the collision footprint, and put tyre contact at city road height (~0.03 m visual root). Orientation evidence: `artifacts/phase12/car-front.png` and `car-rear.png`.

Keep the current three-circle collision shape, existing 2.5 m controller wheelbase and valid road/reset logic until a measured new rig justifies tuning. The current `.34 m` wheel-roll radius also needs a visual adapter ratio using the supplied tyre radius. A visual change must not silently alter navigation handling. No mesh collision is required.

## E work packages

1. **DCC preparation:** Blender was not found in PATH/standard installations in B. When available, import the verified source, preserve UV/material attribution, inspect connected islands and separate each real wheel by topology. Do not cut fixed coordinate boxes through the body and call them wheels. Create centred FL/FR/RL/RR spin pivots and front steer parents; record wheel radius/axles and export Y-up metres. Store a reproducible script and source revision. If geometry is welded inseparably, report the remaining modelling work before replacement.
2. **Visual adapter:** implement `SportsCarRig` with the same `root` and `update(pose, firstPerson, dt)` interface currently supplied by `bindFieldCar`. Put scale/orientation, body tilt, wheel spin, front steering and lamp controls in the adapter. `CarController`/`AutoNavigator` continue driving the same state, not animated position tracks. Extend asset configuration to name this validated rig, with a once-only load and retained current car if it fails.
3. **Materials/light masks:** author separate lamp/emission masks or geometry tied to actual source lights; do not vary the entire emission map when braking. Tone source strength 10 against the actual night exposure. Headlights/underglow use restrained emissive detail/baked pools; no four realtime shadow spotlights. Keep paint/normal/packed-map colour spaces correct. Prefer one shared low-resolution reflection environment, no per-frame cube camera.
4. **Cockpit:** no usable cockpit or separated interior is verified. First test the eye point with the opaque body; if no credible interior exists, use a documented forward bonnet/windscreen view with the occluding shell hidden or safely clipped. Keep C mode switching and disclose that this is a first-person fallback, not a finished cockpit. A modelled interior is separate art work; do not reuse the procedural car body as an undisclosed substitute for the supplied car.
5. **Integration:** fit to controller position/yaw with independent frame-rate-safe body pitch/roll, no lateral sliding or changed physics. Preserve saved pose/camera across stores, intro handoff, camera obstruction, mobile actions, audio/mute and reset. Every listener, model and skeleton/texture owner must clean up in CityScene's lifecycle.

## Replacement decision

**Feasible as the eventual exterior visual, not ready as a drop-in functional car rig.** Licence/source are corroborated and geometry/texture costs are reasonable. Blocking final wheel polish is the single combined mesh and lack of pivots. Blocking a true cockpit is an unverified/missing interior. These are concrete modelling tasks, not justification to discard the supplied car. Keep the existing working vehicle until the adapter and those limitations are approved.

## E acceptance

Produce orthographic/three-quarter/cockpit screenshots and a rig config with exact normalized bounds, orientation, tyre radius and axle pivots. Tyres must rotate continuously with distance, front wheels steer without detaching, and brake/reverse feedback must affect correct lamps. Drive forward/reverse in both cameras and around every corner; test all eight arrivals from spawn and another bay, manual interruption, reset, collision contact and store entry/return. No visible bumper should pass through a facade while the controller reports clear. Keep one asset load and one city loop. Test failed GLB/rig parsing with current car retained. Profile source/optimized model and the finished rig before promoting the runtime path; no production replacement is part of A/B.
