# Milestone D — D1/D2 pedestrian system

15 November 2026. **D1 and D2 implemented; stop here for approval. D3 social orchestration, D4 vehicle awareness/evasive behavior, Milestone E, traffic, page redesign and deployment have not started.**

## Verified starting point and recovery

The complete city-wide C implementation is present: eight imported architectural destinations, 27 surrounding buildings, the existing road/bay/entrance registry and configurable billboards. Existing geometry/asset reports and the actual D1/D2 browser runs verify that the transformed city is running. A recoverable local Git checkpoint was created before source edits: **`f6b9b4b` — Checkpoint complete city-wide Milestone C before NPC D1-D2**. No push/deployment occurred. Git had no configured author identity, so this commit used the command-local identity `ENVISION Local Checkpoint <checkpoint@envision.invalid>` without changing user/global Git configuration.

## D1 — actual characters and animation

Both previously validated Quaternius Punk sets are promoted into `assets/models/npcs/`. The original FBX masters and validation exports remain intact. Runtime inputs are two compact, self-contained Meshopt GLBs plus `manifest.json`; local input/output hashes, clip durations and pose checks are in `build.json`. See the folder's SOURCE.md for provenance and CC0 source links.

Each rig uses one skinned draw and 62 joints. The source parts have different inverse bind matrices, so they were **not naively concatenated**. The offline tool validates the common per-part affine rebase across every joint, bakes that into positions/normals, retains the original weights/clips and verifies deformed surface samples after compression. Worst sampled error: about 0.022 mm men / 0.023 mm women, below the 2 mm gate. Triangles stay at 5,500 men / 5,956 women. Exact transfer bytes are in `build.json`.

Each actor has an independently rebound skeleton via SkeletonUtils.clone, its own AnimationMixer/actions/state/waypoints/speed/personal-space/activity/visibility/LOD data, shared model geometry and cached original clips. Skin/hair source colours remain unchanged; four original garment recolours and moderate height variation provide limited variety from the actual Punk parts. No extra outfit/accessory is claimed.

| State / feature | D1/D2 behavior |
| --- | --- |
| IDLE | Real Idle or Idle_Neutral at stops, with seeded timing/phase |
| WALK | Real Walk, calibrated to source stance speed and actor scale; acceleration, turns and stops control playback rate |
| INTERACT | Real verified clip; available for D1 inspection only, not an automatic social schedule |
| WAVE | Real verified clip; available for D1 inspection only |
| REACT | Declared for future integration; no D4 awareness/reaction behavior is active |
| Talking, lip-sync, sitting, phone use, running/dodging | Not implemented or represented by another clip |

D1 was tested before proceeding to D2: two inspection actors in the actual city, all five clips on both rigs, measured deformed vertex motion, screenshots and a genuine WebM recording. The D1 script recreates that temporary inspection arrangement in an isolated test session; normal production loads the D2 population, not these inspection poses.

## D2 — routes and population

The configured population is **16 people, eight from each source model**, with two home positions per destination. Presets enable 16 High / 12 Medium / 8 Low. The first eight priorities cover all eight stores and both genders; inactive people are hidden, omitted from avoidance and paused, not rendered as static mannequins. Reactivation waits for free personal space at the saved position. Reduced motion hides and suspends the optional pedestrian population.

The separate pedestrian graph has eight safe components. Its endpoints reference existing destination IDs; it does not replace the vehicle/navigation registry. These components connect neighboring destinations without an uncontrolled road crossing:

| Route | Destinations | Placement |
| --- | --- | --- |
| Southwest | HQ west ↔ TSDC south | Outer southwest forecourts/corner |
| Arrival promenade | HQ east ↔ Registration west | Around the closed end of the existing arrival spur |
| Southeast | Registration east ↔ Event Arena south | Outer southeast forecourts/corner |
| East forecourt | Event Arena north ↔ Arcade south | Along the outer eastern frontage |
| Northeast | Arcade north ↔ Schedule east | Outer northeast forecourts/corner |
| North promenade | Schedule west ↔ Campus east | Behind the north road, outside bays |
| Northwest | Campus west ↔ Media north | Outer northwest forecourts/corner |
| West forecourt | Media south ↔ TSDC north | Along the outer western frontage |

The graph's exact node coordinates, width and surface height live in PedestrianData/Network. Actual surfaced footway connections are drawn from this same graph, with 0.2 m edge thickness, using the existing pavement material. Vehicle roads, driveways, collision proxies, parking and trigger coordinates are unchanged.

Paths are checked against full building/obstacle proxies, imported background bounds, actual road/driveway swept widths, HQ furniture and 3.4 m-wide entrance passages. Movement uses a separate 30 Hz fixed step, interpolated rendering, A* waypoint routes, capped acceleration/turn rate, right-side passing, a small neighbor grid and circle separation. A swept legality check rejects each proposed step before it can cross a wall or reservation. Walkers stop and idle at destinations, then take the reverse route without teleporting. These are neighboring-destination routes, not unrestricted routing across active roads; crossings await an approved later system.

The personal-space radius is 0.32 m and right-side offset 0.36 m. A basic **occupied-space guard** waits if a vehicle occupies the next movement region, then resumes. This is D2 collision protection, not D4 distance/direction awareness, anticipation, stepping aside or fleeing. The road/bay reservations normally keep people and cars separated by design. NPCs do not push or modify the player's car controller.

## Lifecycle and baseline cost control

NPCManager owns no renderer, requestAnimationFrame, input listener or audio context. The existing CityScene render callback supplies bounded time. Noncritical character loading begins after the architecture promise and never blocks Skip/Quick Browse. AssetRegistry caches the decoded scene and clips once per file. Missing models are omitted; no capsule/mannequin substitute is created.

Near poses update at 30 Hz High / 20 Hz Medium / 15 Hz Low, mid poses at 15 Hz and far poses at 8 Hz; offscreen/out-of-range mixers stop. Logical route motion remains continuous for enabled actors. Clip phase is restored on reappearance, rather than accumulating a large mixer catch-up. At most two nearby actors cast shadows in High; no actor-specific lights are added. These are basic D1/D2 ownership safeguards; a D4 optimization/awareness pass has not been undertaken.

Existing page/utility/hidden-document suspension now also freezes NPC simulation, activity timers and mixers. Store exit resumes the same actors, car and camera. Each actor releases its mixer bindings and skeleton palette; the manager releases its garment materials; the asset registry owns shared model buffers and original materials. The usual context-loss/disposal path removes everything. No duplicate animation loop or load-per-actor path is introduced.

## Files changed

| File/group | Purpose |
| --- | --- |
| `src/city/npc/NPCActor.js` | Independent skin/mixer/actions, verified clip transitions, garment palette, pose timing and disposal |
| `src/city/npc/NPCManager.js` | Shared asset cache integration, population/density, visibility/pose cadence, suspension and ownership |
| `src/city/npc/PedestrianData.js` | Sixteen definitions and eight waypoint components |
| `src/city/npc/PedestrianNetwork.js` | A*, road/building/entrance reservations and swept legality |
| `src/city/npc/PedestrianMotion.js` | Fixed-step walking, turns, stops, local separation and occupied-path wait |
| `src/city/npc/PedestrianPaving.js` | Actual pavement from route geometry |
| `src/city/AssetRegistry.js` | Retain original clips on the existing cached scene; no separate loader |
| `src/city/CityScene.js` | Scene-owned NPC integration, background-bound handoff, quality/motion/pause/update/disposal hooks |
| `assets/models/npcs/*`, `scripts/prepare-npc-assets.mjs` | Two source-derived GLBs, metadata, reproducible conversion and provenance |
| `tests/npc.test.mjs`, `scripts/verify-npc-d1.mjs`, `verify-npc-d2.mjs`, `profile-npc-d2.mjs` | Rig/cache/navigation/lifecycle tests, actual motion recordings and profiling |
| Reports, source documentation and `artifacts/milestone-d/` | Current evidence and explicit stage boundary |

Existing architectural GLBs, Field Car/controller, Free Drive, road graph, Auto Drive, cameras, input, store registry/flow/pages, registration and campus data are unchanged. Billboard configuration/management is unchanged.

## Review boundary

See NPC_BEHAVIOR_TEST_REPORT.md for actual results, performance and recordings. Remaining limitations include the two Punk wardrobes, approximate source-gait foot contact during acceleration/blends, simple per-component route choices and ordinary yaw blending instead of dedicated turn clips. No lip-sync/social interaction scheduling or advanced car reaction is claimed. Physical phones/tablets, Safari, long thermal/heap soak and dense future social-group workloads still need qualification. Stop after D2; D3/D4 and Milestone E require separate approval.
