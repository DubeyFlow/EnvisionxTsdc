# Phase 5 — Complete interactive store system

Date: 13 November 2026. Implemented locally; not deployed. The city remains the root homepage. No traditional landing page has been restored.

## Eight physical stores

| Store / section | Architectural graybox | World position X/Z | Safe parking X/Z |
| --- | --- | --- | --- |
| ENVISION HQ / About | Two printworks roof bays, folded red canopy, recessed doorway | -38 / 80 | -38 / 60 |
| Event Arena / Events | Asymmetric warehouse roof, exposed truss and loading-door entrance | 112 / 22 | 86 / 22 |
| Registration Hub / Registration | Low ticket pavilion, rounded canopy ends, yellow service awnings | 38 / 80 | 38 / 60 |
| Campus Navigation Center / Map | Folded roof planes, sage fins, glazed survey-studio entrance | -38 / -82 | -38 / -60 |
| Schedule Station / Schedule | Thin station canopy and a narrow vertical timetable mast | 38 / -82 | 38 / -60 |
| Media Garage / Gallery | Unequal shutter bays, upper edit loft, projecting shade | -112 / -28 | -86 / -28 |
| Game Arcade / Mini-games | Three sawtooth roof sections, checker forecourt, blade sign | 112 / -28 | 86 / -28 |
| TSDC Building / College | Stepped exhibition pavilion and shaded loggia | -112 / 22 | -86 / 22 |

Each has a readable-sign geometry plane, an open/recessed entrance, a validated world-space entrance anchor, a marked stopping bay, a connected driveway, an axis-aligned speed-gated interaction zone, an entrance camera and one dedicated full-screen section view. The fictional TSDC pavilion is not presented as the real college building.

## Shared interaction and navigation

`src/city/config.js` is the single registry for physical architecture, sign text, store/page IDs, transforms, front direction, door location, interaction zone, parking pose, entrance camera and driveway. Rendering, road connections, collision, HUD, Auto Drive and section navigation consume it.

Free Drive remains default. Passing a store only tints its sign subtly and exposes a contextual label. It neither stops the car nor opens a page. At absolute speed ≤0.22 m/s inside the store's own zone, the Enter Store panel appears. E, Enter and the mobile button recheck current simulation state. Accelerating or leaving the zone removes eligibility.

Entry captures the car's pose/wheel state and camera pose/mode, locks input, performs the entrance move and opens only that store's section. Exit reverses the move and restores the same persistent session with zero speed. The same city renderer stays mounted.

The explicit states remain INTRO, CITY_DRIVING, CITY_AUTODRIVE, STORE_INTERACTION, STORE_TRANSITION, STORE_PAGE and RETURN_TO_CITY. Escape or a route change can cancel an entrance transition into RETURN_TO_CITY without briefly opening its stale page. Repeated exits cannot overwrite the saved pose. Queued section navigation captures a fresh snapshot after return. Reduced motion performs immediate transitions.

Auto Drive uses A* and the existing car controller. First/last route edges respect the current vehicle heading and intended parking direction, allowing a parked car to leave one store for another instead of attempting an in-place reversal. All eight driveway loops are connected. This remains a bidirectional centreline graybox navigation model, not a production lane/traffic simulation. Arrival only offers Enter Store.

`FrameLoop.js` owns one scheduled city callback at a time. Repeated starts, pauses, store visits and resume calls do not create duplicate city render loops. Section views suspend simulation; reading controls/forms and mini-games cannot drive the car.

## Content truth

All eight dedicated views are wired to their physical store. HQ contains About/purpose/organiser availability only. Campus has functional prototype building/floor selection, room hotspots, search, directory and zoom/fit. Arcade reuses three real canvas games with teardown. Other views render their corresponding supplied data or truthful pending states.

Official event listings/rules, dates/times, organiser contacts, registration form/endpoint, genuine gallery photographs, approved college branding and real campus plans/scans are still unsupplied. No fake registration success, invented programme, or accurate-campus claim has been added.

## Exact missing final art

No external art files are present in assets/models/ or assets/photos/; each still contains only .gitkeep. Runtime geometry is clearly labelled temporary and can be replaced by each registry `model` slot without rewriting trigger/route logic. GLB instances inherit the store transform and do not reparent one shared cached object between stores.

Required final landmark GLBs, all absent:

- assets/models/city/landmarks/envision-hq-lod0.glb
- assets/models/city/landmarks/event-arena-lod0.glb
- assets/models/city/landmarks/registration-hub-lod0.glb
- assets/models/city/landmarks/campus-navigation-center-lod0.glb
- assets/models/city/landmarks/schedule-station-lod0.glb
- assets/models/city/landmarks/media-garage-lod0.glb
- assets/models/city/landmarks/game-arcade-lod0.glb
- assets/models/city/landmarks/tsdc-pavilion-lod0.glb

Each also needs its approved LOD1/LOD2, source file, anchors, collision review, licensed materials and graphic art under the contracts in ASSET_MANIFEST.md. Existing car exterior/cockpit are still temporary; their final GLBs/livery, shared final PBR texture sets, vegetation/prop kits, approved lighting environment and recorded sound assets are likewise absent. Real TSDC models must come from authorised, validated college material rather than substituting a fictional building as accurate.

## Actual verification

### Offline automated suite

`node --test tests/city-simulation.test.mjs tests/store-flow.test.mjs tests/phase5-stores.test.mjs`

33 tests pass. Coverage includes all eight registry/bay contracts, pass-by in forward/reverse, speed/zone rejection, explicit entry only, all eight correct pages, return pose and alternating camera modes, repeated visits, transition interruption, queued navigation, disabled input contexts, vehicle/collision behavior and idempotent resources.

The route matrix drives 64 trips through the real controller: eight from the plaza and all 56 ordered store-to-store pairs, with building proxies enabled. A continuous tour visits all eight using one car, enters each section and returns before driving onward. No route uses teleportation. The scheduler test repeats start/stop/resume and reentrant start calls and confirms one pending frame maximum.

### CPU geometry validation

`node scripts/verify-city-geometry.mjs` (optional development check; Node 24 and network access).

The script reads the site's pinned Three.js r170 into memory only. It does not save library/art files or operate a browser. All eight meshes construct with finite vertices, fit the declared footprint allowance, have matching sign text and entrance anchors aligned to the registry, and merge into compatible material batches. Street batching and car construction/update in both camera modes also pass.

The eight graybox buildings total **3,674 triangles** before batching; each has 7–9 material batches. The generated street has 10 material batches. These counts are CPU geometry facts, not frame-rate measurements or proof of final visual quality. Sign text uses a stand-in material in this check; canvas glyph legibility is not visually tested.

### Static/HTTP checks

All 50 source JavaScript files and both development scripts pass syntax checks (52 total). Literal local imports resolve; root HTML IDs are unique. Local HTTP checks returned 200 for the city root, Landmarks.js and FrameLoop.js. The root boots src/city/main.js and contains no former hero landing.

### Live browser limitation

The browser skill was attempted, but the bridge failed to initialise with an unavailable/untrusted native-pipe message. No live rendered-pixel, browser-console, mobile-touch, FPS or screenshot sign-off is claimed. CPU/logic tests are not a substitute for that pass.

Manual sign-off still required: reload the local root, drive past each storefront, stop in each bay, enter via E and mobile button, inspect the correct full-screen page, exit and resume in the same camera; repeat with Auto Drive, Escape during entry, Back/Forward, forms/games and visibility changes. Check actual sign legibility, shadows, visual clearance and small-screen layouts.

## Files changed

- src/city/config.js — eight complete registry entries and derived transforms/zones/driveways.
- src/city/RoadNetwork.js — registry-driven bay connections and directional route endpoints.
- src/city/Landmarks.js (new) — eight distinct replaceable graybox builders and entrance/sign anchors.
- src/city/Geometry.js — remove duplicate two-building factory; add all eight marked bays and forecourt walks.
- src/city/CityScene.js — new landmark factory, proximity sign tint, safe transformed GLB instances.
- src/city/CityApp.js — persistent frame scheduler, sign proximity feedback, state-preserving motion lock.
- src/city/FrameLoop.js (new) — single-owner frame scheduling and cleanup.
- src/city/StoreFlow.js — interruptible entry transitions with safe reverse/restore.
- src/city/DestinationManager.js — compact eight-store navigator, queued/interrupted routes and duplicate-history guard.
- src/city/city.css — compact/readable section accents and long-title wrapping.
- index.html — updated eight-store accessibility copy; city remains primary.
- tests/phase5-stores.test.mjs (new) — eight-store, route-matrix, tour, interruption and scheduler acceptance checks.
- tests/city-simulation.test.mjs, tests/store-flow.test.mjs — all-store coverage and oriented-zone boundaries.
- scripts/verify-city-geometry.mjs (new) — pinned-engine CPU geometry check.
- README.md, CITY_SLICE_STATUS.md, PHASE5_REPORT.md — current status, assets and testing limits.

No deployment, purchases, final-art asset downloads, new backend or additional phase was performed. Existing recovery backup and historical correction report remain unchanged.
