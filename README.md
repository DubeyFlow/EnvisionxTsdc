# ENVISION — Take your own route

ENVISION is a browser-native playable city website for the college festival project at Thakur Shyamnarayan Degree College, Kandivali East, Mumbai.

**BREAK THE FRAME — Part 1:** index.html is the primary festival website; the preserved city is optional at /world/. See [Part 1 report](PART_1_IMPLEMENTATION_REPORT.md), [website architecture](WEBSITE_ARCHITECTURE.md) and [design system](BREAK_THE_FRAME_DESIGN_SYSTEM.md). Older phase records below describe the world development history.

## Run locally

Serve the project over HTTP using any static server. Optional Node development server:

```powershell
node scripts/serve.mjs
```

Open [the festival website](http://127.0.0.1:8000/) or [the world](http://127.0.0.1:8000/world/). Three.js r170 loads through the import map. No framework, bundler or Node runtime is needed in the deployed website. The former `city.html` link redirects once to the root before booting the app.

## Existing world destinations

- ENVISION HQ → full-screen About ENVISION view.
- Event Arena → Events view.
- Registration Hub → Registration view with official-link/pending state.
- Campus Navigation Center → full-screen demonstration floor-map tools, building/floor selection, room hotspots, directory, search and zoom/fit.
- Schedule Station → Schedule view.
- Media Garage → Gallery view.
- Game Arcade → three existing playable mini-games.
- TSDC Building → verified-information/pending College view.

The current world uses the supplied Cyberpunk City GLB as **all architecture, including all eight stores**. One calibrated ×8 parent preserves the original dense composition; source roads, parking bays and pedestrian footways replace the former layout data. Old MegaKit/store models remain archived on disk and are not instantiated by the live city. See [NEW_CITY_INTEGRATION_REPORT.md](NEW_CITY_INTEGRATION_REPORT.md) for every source-building assignment and screenshots, and [CITY_REPLACEMENT_REGRESSION_TEST.md](CITY_REPLACEMENT_REGRESSION_TEST.md) for actual browser checks and performance. Existing billboards are reused; no new media-management system was added. The supplied 4d_Bob sports car keeps its 120 km/h manual cap, with Field Car retained as a loading/failure fallback. Driving waits for the critical district model; Quick Browse works during loading or a graphics failure. Temporary ENVISION posters and demonstration campus plans await official college assets.

All eight are physical destinations with distinct architectural compositions, 3D signs, doorways, marked bays and connected driveways. Quick Browse is a secondary shortcut to those same full-screen views. Unsupplied official dates, event listings, registration endpoint, photographs, real plans and scans remain honestly unpublished. The earlier [PHASE5_REPORT.md](PHASE5_REPORT.md) records the original interaction milestone.

Phase 7 adds destination-specific editorial pages, a shared verified programme with event details/filtering and a timeline, a complete gated registration client, a full-screen photo/film viewer, and a lazy-loaded arcade shelf. College facts include official source links; historical ENVISION 2025 information is clearly dated. Current programme/media/registration details are still pending, as confirmed by the project owner. See [PHASE7_REPORT.md](PHASE7_REPORT.md) and [CONTENT_GUIDE.md](CONTENT_GUIDE.md).

Phase 8 replaces the campus UI with a dedicated image-relative map: multi-floor navigation, rectangle/polygon hotspots, cross-floor room/department/event search, pan/pinch/zoom, fit/reset, local image preview and shareable floor/room links. It preserves 3 buildings, 7 floors and 33 prototype room IDs, all explicitly demonstrations. Actual TSDC plans/scans remain unsupplied. See [PHASE8_REPORT.md](PHASE8_REPORT.md) and [CAMPUS_MAP_GUIDE.md](CAMPUS_MAP_GUIDE.md).

Phase 9 adds the original optional District in Motion introduction: identity/type, real-city camera shots, street dolly and car/chase handoff. Skip and Quick Browse work while loading; sound is explicitly enabled and muted by the visitor. Reduced motion uses direct entry. Replay is in Controls, and store returns never replay the sequence. See [PHASE9_REPORT.md](PHASE9_REPORT.md) and [INTRODUCTION_GUIDE.md](INTRODUCTION_GUIDE.md).

Phase 10 polishes the existing environment, vehicle, camera, store doors, paper transitions and HUD. It preserves the controller/road graph/content architecture and shortens the intro to nine seconds. See [PHASE10_REPORT.md](PHASE10_REPORT.md) for screenshots, actual assets, test evidence and the comparison with the approved creative direction.

Phase 11 adds **? → Graphics & accessibility**, saved graphics/motion preferences, adaptive resolution, shadow scaling, instanced scenery, background LOD, an 87.25% smaller Meshopt car, KTX2 support, lazy page modules and scoped future-interior loading. Store/utility overlays stop city work; native keyboard activation, touch cancellation, page mute and WebGL fallback remain accessible. See [PERFORMANCE_GUIDE.md](PERFORMANCE_GUIDE.md) and [PHASE11_REPORT.md](PHASE11_REPORT.md).

## Store interaction

Drive past a store: it may be labelled, but its page never opens automatically.

Stop inside its configured interaction zone at ≤0.22 m/s: an Enter Store prompt appears. E, Enter or the prompt button rechecks the actual car state before entering.

Entry saves the vehicle and camera, pauses controls and plays a short entrance transition. Only the selected section opens, as a full-screen responsive view. Exit Store reverses the transition and restores the same car position/orientation, wheel state and camera mode. It does not reload the app, restart an intro, reset progress or create another renderer.

Auto Drive uses the same car/controller and interaction conditions. It stops in the bay and offers entry; entering remains explicit.

Phase 6 adds collision-aware A*, rounded waypoints, turn/parking speed control, route distance and a marked destination on the mini-map. M or Find a store opens the eight-stop navigator. Manual steering/pedals, Escape or Cancel Auto Drive return control to the visitor; C remains available while navigating. Graph/proxy changes trigger route recalculation, while invalid routes produce a recovery message. See [PHASE6_REPORT.md](PHASE6_REPORT.md) for tuning, changed files and acceptance evidence.

Quick Browse can open a view directly without moving the car. URLs use `#store/hq`, `#store/campus`, etc. Browser Back/Forward routes between city and section views without document reloads.

## Controls

| Control | Action |
| --- | --- |
| WASD / arrows | Accelerate, brake then reverse, steer |
| C | Chase/cockpit camera |
| E / Enter | Enter the eligible nearby store |
| R | Nearest validated safe-road reset |
| M | Destination navigator |
| Escape | Exit the current section / cancel Auto Drive |
| Touch controls | Steering, pedals, camera, reset and Enter Store |

Forms and content views do not capture driving shortcuts. Content transitions lock driving. Utility dialogs stop the car and clear held inputs.

## Architecture

`src/city/config.js` is the single source for store IDs, section keys, world status, geometry transforms, interaction zones, parking poses, entrance cameras and automatic-navigation waypoints.

`StoreFlow.js` owns explicit transitions: INTRO, CITY_DRIVING, CITY_AUTODRIVE, STORE_INTERACTION, STORE_TRANSITION, STORE_PAGE, RETURN_TO_CITY.

`CityApp.js` owns one simulation/render loop. RoadNetwork, CollisionWorld, CarController, InputManager, DrivingCamera, CityScene, Materials and AssetRegistry remain modular. `DestinationManager.js` handles secondary navigation, full-screen section routing and focus; `StoreViews.js` mounts one selected content view.

The existing city renderer stays mounted during store visits. FrameLoop owns one scheduled city callback at a time. Entrance transitions can be cancelled into a safe return without opening a stale section. Campus schematics use DOM/SVG and do not create a second renderer. The existing three canvas action games are reused with scoped keyboard cleanup and teardown. Resource disposal is idempotent. Browser-cache restores resume the existing session.

Legacy `explore.html`, `campus.html`, `room.html` and `preview.html` remain as independent reference/utilities; they are not the root website or store routing mechanism.

## Tests and browser status

```powershell
npm ci --ignore-scripts
npm test
```

120 tests pass, retaining the road-start matrix, store-to-store routes and continuous eight-store tour. Phase 12 adds asset/provenance, HQ and city-wide asset/footprint/billboard checks. Optional development dependencies support tests and asset production; the website remains browser-native and buildless. No physical-device FPS target is claimed.

The offline CPU geometry check uses installed pinned Three.js r170: `node scripts/verify-city-geometry.mjs`. All eight meshes, bounds, entrance anchors, material batching, street/car construction, 541 intro samples and exact camera handoff pass. No art files are downloaded by this check.

The in-app browser bridge remains unavailable. Actual localhost rendering is checked in isolated headless Brave using pinned local copies of the same CDN dependencies. `npm run test:browser` expects the dev server at port 8000 and an installed compatible browser; it uses no personal profile. Phase 11 evidence includes both cameras, store returns, touch/pinch, five device layouts, axe audits, compressed texture upload/fallback, WebGL failure and resource teardown. Results are in `artifacts/phase11/`; Phase 10 captures remain historical. Physical phones/tablets, audible mix, final art and sustained desktop/mobile FPS targets remain unqualified. No deployment was performed.

## Recovery and detailed change report

The obsolete landing implementation was removed only after a verified, recoverable checkpoint of all 89 original project files. See [ARCHITECTURE_CORRECTION_REPORT.md](ARCHITECTURE_CORRECTION_REPORT.md) for backup hash, recovery instructions, every changed/removed file and verification limits. Keep `backups/` outside public deployment artifacts.

Design specifications remain [CREATIVE_DIRECTION.md](CREATIVE_DIRECTION.md), [CITY_LAYOUT.md](CITY_LAYOUT.md) and [ASSET_MANIFEST.md](ASSET_MANIFEST.md).

## Phase 12 — asset validation history

The latest Neon Rebellion brief supersedes the old daylight art direction. A/B validation and provenance are documented in [NEON_REBELLION_MASTERPLAN.md](NEON_REBELLION_MASTERPLAN.md) and [ASSET_INTEGRATION_REPORT.md](ASSET_INTEGRATION_REPORT.md). All four supplied asset groups were found locally; six selected optimized candidates load at `http://127.0.0.1:8000/asset-validation.html` when the local server is running. This is a separate asset inspection tool, never the homepage. Source snapshots stay under `assets-source/` and are denied by the preview server. Keep them and the lab out of production deployment packaging.

See [ASSET_INVENTORY.md](ASSET_INVENTORY.md), [NPC_ANIMATION_PLAN.md](NPC_ANIMATION_PLAN.md), [SUPERCAR_INTEGRATION_PLAN.md](SUPERCAR_INTEGRATION_PLAN.md) and [CYBERPUNK_DESIGN_SYSTEM.md](CYBERPUNK_DESIGN_SYSTEM.md) for licences, measured bounds, supported clips, car rig limitations and the staged city/page production specification. C promotes only the two architecture shells described below; characters and the sports car remain validation-only. A verified pre-change Git commit and recovery bundle are recorded in the masterplan. No deployment was performed.

## Milestone C — earlier HQ benchmark

The subsequently approved C delivery promotes the Small and Medium MegaKit shells into the actual city: HQ towers/portal/crown and instanced rear layer, original forecourt/roof detail, night light/fog, shared atlases, damp road treatment and High-only subtle threshold bloom. Other facades and the arrival plaza remain earlier development art; the car/controller, all store coordinates and content/registration remain unchanged. No D–I work or deployment.

The earlier [MILESTONE_C_IMPLEMENTATION_REPORT.md](MILESTONE_C_IMPLEMENTATION_REPORT.md) and [MILESTONE_C_VISUAL_REVIEW.md](MILESTONE_C_VISUAL_REVIEW.md) retain historical HQ-only evidence. Their assertions describe that checkpoint; use the scripts below for the current city.

## Milestone C — current city-wide delivery

The approved correction expands C to **all eight destinations, the plaza, roadsides and surrounding visible city**, replacing the seven older production facades and primitive background buildings. C requests `small.glb`, `medium.glb`, `large.glb` and the existing Field Car. The subsequent D1/D2 update adds two optimized pedestrian GLBs, described below. Advanced NPC behavior, traffic, sports-car replacement and store-page redesign remain outside these deliveries. No deployment.

Billboard configuration: `src/city/billboards/config.js`. Copy a poster/clip into `assets/posters/`, change its store entry and refresh. See [BILLBOARD_GUIDE.md](BILLBOARD_GUIDE.md) for exact examples, fitting, video budgets and fallbacks. Production currently uses eight original static posters; video is supported and tested using a silent original WebM fixture.

Current evidence is in `artifacts/citywide/`, with [CITYWIDE_VISUAL_REVIEW.md](CITYWIDE_VISUAL_REVIEW.md) and [CITYWIDE_IMPLEMENTATION_REPORT.md](CITYWIDE_IMPLEMENTATION_REPORT.md). Reproduce with the local server and these isolated browser scripts, one at a time:

```powershell
node scripts/capture-citywide.mjs
node scripts/verify-city-billboards.mjs
node scripts/verify-phase11.mjs --functional-only --out=artifacts/citywide/regression
node scripts/profile-citywide.mjs
```

## Milestone D — D1/D2 only

Sixteen real Quaternius male/female pedestrians now walk eight safe sidewalk components linking neighboring destinations. High/Medium/Low enable 16/12/8 people; reduced motion suspends the optional population. The two character files share buffers/clips across independent 62-joint actors, with one skinned draw each. Actual Walk and both Idle clips drive walking/stops. Interact/Wave are verified D1 inspection clips; automatic social scenes, anticipatory vehicle reactions and REACT behavior await D3/D4 approval. No car/traffic/page/billboard redesign or deployment.

[NPC_SYSTEM_IMPLEMENTATION.md](NPC_SYSTEM_IMPLEMENTATION.md) lists files, sources, population, route/lifecycle design and recovery checkpoint. [NPC_BEHAVIOR_TEST_REPORT.md](NPC_BEHAVIOR_TEST_REPORT.md) contains actual browser screenshots, animation/walking recordings, test results, profiles and limitations. `assets/models/npcs/SOURCE.md` records the CC0 source provenance and exact conversion. Full suite: 126 passing tests. Browser D1/D2 reproduction: `node scripts/verify-npc-d1.mjs`, `node scripts/verify-npc-d2.mjs`, `node scripts/profile-npc-d2.mjs` with the local server running; profile in isolation. D2's observer runs for two minutes.

## Milestone E — E1/E2 only

The supplied **Cyberpunk car by 4d_Bob (CC BY 4.0)** is the primary vehicle. Its original combined mesh is reproducibly separated into four real wheel rigs, retaining all triangles/UVs and the embedded textures. Headlights, rear brake response, supplemental reverse lamps and subtle underglow follow the existing controller. A shared conservative footprint protects bumpers and matches NPC occupancy. Chase behavior is unchanged; first-person uses a documented hood view because there is no cockpit. Source files are preserved, and live credits are linked from the city/Controls.

See [SUPERCAR_IMPLEMENTATION_REPORT.md](SUPERCAR_IMPLEMENTATION_REPORT.md) and [VEHICLE_REGRESSION_TEST_REPORT.md](VEHICLE_REGRESSION_TEST_REPORT.md). Pre-E checkpoint: `a11f8da`. Final tests: 129 unit tests, 8 car browser checks, 14 existing functional browser checks and 10 accessibility audits with zero violations. `node scripts/prepare-supercar.mjs` reproduces the GLB; `node scripts/verify-supercar.mjs` captures E1/E2 evidence with the local server running. No E3 driving/camera/body-motion work, E4 optimization campaign or deployment. Earlier A–D sections describe their historical scope.

## Focused vehicle collision repair and 120 km/h upgrade

The subsequent approved repair fixes false collision at connected road surfaces, adds rounded/swept obstacle contact and a developer-only `?debug=collision` overlay (F8 toggle), then centralizes manual/automatic tuning in `src/city/VehicleTuning.js`. Manual speed is capped at **120 km/h** with a +30% launch acceleration coefficient, progressive braking and bounded high-speed steering. Auto Drive remains capped at **16.56 km/h**, with the existing roads, parking and store registry. C retains chase/hood modes with restrained speed-sensitive chase framing.

See [VEHICLE_COLLISION_FIX_REPORT.md](VEHICLE_COLLISION_FIX_REPORT.md), [SUPERCAR_PERFORMANCE_TUNING.md](SUPERCAR_PERFORMANCE_TUNING.md) and [VEHICLE_REGRESSION_TEST_REPORT.md](VEHICLE_REGRESSION_TEST_REPORT.md). Recovery checkpoint: `fa85a3f`. Actual browser evidence includes W acceleration from standstill to a real/displayed 120 km/h, braking and collision checks, and a real-time eight-store Auto Drive/entry/return tour. 137 unit tests and 30 final browser check groups passed. No deployment or unrelated milestone work.
