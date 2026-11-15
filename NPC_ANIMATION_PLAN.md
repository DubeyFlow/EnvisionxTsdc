# Neon Rebellion — NPC animation and population specification

Milestone B findings, 14 November 2026. **Update, 15 November: approved D1/D2 are now implemented.** See NPC_SYSTEM_IMPLEMENTATION.md and NPC_BEHAVIOR_TEST_REPORT.md for the actual 16/12/8 population, two production characters, routes and measurements. D3/D4 remain unstarted. The B findings and proposals below are historical: validation files retain four skins; current production files safely rebase those parts into one 62-joint skin and preserve all five verified clips.

## Actual source animation inventory

Both supplied FBX files contain these 24 named source clips, with the `CharacterArmature|` prefix. Ordering differs between files:

`Walk`, `Run`, `Run_Back`, `Run_Left`, `Run_Right`, `Idle`, `Idle_Neutral`, `Wave`, `Interact`, `Idle_Gun`, `Idle_Gun_Pointing`, `Idle_Gun_Shoot`, `Gun_Shoot`, `Run_Shoot`, `Idle_Sword`, `Sword_Slash`, `HitRecieve`, `HitRecieve_2`, `Kick_Left`, `Kick_Right`, `Punch_Left`, `Punch_Right`, `Roll`, `Death`.

Source durations: Walk 1.3333 s, Idle/Idle_Neutral/Wave 1.6667 s, Interact 1.2667 s. Full exact durations/track counts are retained in `artifacts/phase12/asset-build.json`. The five selected clips are exported under short names. Run and combat/death clips are deliberately not in civilian runtime candidates.

## Conversion and verification

`Humans_Master.fbx`: 48 meshes, including modular wardrobe/accessories; `modular-women.fbx`: 42. Selecting all master meshes would superimpose outfits and import thousands of duplicate loader-created bone objects. We select exactly `Punk_Head`, `Punk_Body`, `Punk_Legs`, `Punk_Feet` from each pack. Each selected mesh uses 62 joints.

The offline converter maps skins to the actual animated armature parent bones, removes per-mesh identity copies and unused wardrobe, preserves inverse bind matrices, normalizes weights and puts the source's centimetre transforms under a 0.01 metre conversion. Four exported skins share the same 62 joint objects. Source colours are baked into vertex colours under one rough PBR material, yielding four skin draws instead of many per-material draws. Models are 5,500 / 5,956 triangles and about 0.40 / 0.41 MiB.

Three.js FBX import reported more-than-four-influence warnings 21 times for the men master and 30 for women. The importer keeps four weights. These warnings are recorded as conversion limitations; they are not browser warnings in the GLB candidates. Unit checks compare source Walk samples before/after bone consolidation, and all five exported clips' deformed surface samples after Meshopt to within 2 mm. This checks sampled points/times, not every pose or an upstream Blender render. Visual review of hands/elbows and blend transitions remains part of D.

No Blender executable was found in PATH or standard installation folders. Conversion uses installed Three.js r170 FBXLoader/GLTFExporter and glTF Transform 4.2.1; no retargeting or invented motion is claimed. The official Quaternius pages declare CC0 and the supplied content is structurally consistent with those packs. See ASSET_INVENTORY.md for provenance confidence.

## State support contract

| Requested state | Available mapping | D implementation rule |
| --- | --- | --- |
| IDLE | Idle / Idle_Neutral | Supported; different seeded durations and phase offsets. |
| WALK | Walk | Supported; sample gait stride before setting 0.9–1.35 m/s speed. Do not slide feet by arbitrary root translation. |
| GESTURE | Wave; optionally Interact after visual review | Wave is a greeting, not a complete conversation. One-shot then return to Idle. |
| TALK | No authored talk clip | Unsupported as a claimed talking animation. A facing social idle with occasional real Wave may be labelled a gathering, not lip-synced conversation. |
| SIT | No sit/stand clip | Disabled; benches remain environment until compatible motion exists. |
| PHONE | No phone pose/clip | Disabled; do not attach a phone to a walking/idle hand and call it finished. |
| REACT | No reviewed civilian avoidance/reaction clip | Steering away/stopping on path is allowed as movement logic. No HitRecieve substituted for a vehicle reaction. Request/author a compatible reaction clip first. |

Do not wire unavailable states into random schedules. Activity definitions must declare required clips; loading validation rejects missing names. Future clips need author/licence, rig map, metre/orientation check, baked root policy, foot-contact and shoulder/hand review before registration.

## Planned manager and data boundaries

`NPCManager` receives existing renderer asset services, pedestrian graph and scene collision/road data. It never creates a renderer, audio context or RAF. CityApp's frame lifecycle supplies bounded elapsed time and enabled state. In STORE_PAGE, utility pause, hidden document, context loss and teardown it stops decisions/mixers, except an explicitly budgeted cinematic actor update. Per-NPC: stable ID, shared geometry/material, independently cloned skeleton, AnimationMixer, action map, state/elapsed/seed, walk speed, path index/target, activity timer, collision radius (~0.3 m), update tier, and owned cancellation/disposal.

Use `SkeletonUtils.clone` for instances; `Object3D.clone(true)` does not independently rebind a skeleton. Decoded prototypes remain cache-owned; each instance owns its skeleton GPU palettes/mixer but does not dispose shared mesh buffers/textures. On removal stop actions, uncache root, dispose that instance's skeleton palettes and remove its root. The B lab caught and fixed missing skeleton palette disposal; carry that ownership into D.

Pedestrian graph is separate data derived from sidewalk surfaces, never the car centreline. Nodes need stable IDs, surface height, clear width and activity/reservation tags. Exclude the complete registered driveways, stopping zones and 2 m entrance passages. Put social pockets outside the clear route; use 2–3 people, not clusters across doors. Use small directed loops with 2 m passing pockets and a no-route idle fallback.

Each step proposes desired velocity, resolves separation against nearby NPCs/player/traffic reservations and sweeps a 0.3 m proxy against sidewalks/building proxies. Use a spatial grid and at most nearby neighbours; do not raycast full meshes. If blocked for >2 s choose a nearby safe yield node; if none exists stop without teleporting. Crosswalk entry requires an open reservation from F's signal controller; until then walkers remain on their own sidewalk islands.

## Population, LOD and activity cadence

First integrated population: 8 High/Medium, 4 Low; qualify 12 only with profiling. At least two male/female appearances should be distinguishable by reviewed wardrobe/colour variations, not just scale. B contains one style each; extra wardrobe combinations must be exported/validated with the same pipeline.

| Tier | Distance | Pose / decisions | Rendering |
| --- | --- | --- | --- |
| Near | ≤20 m | Pose 30 Hz desktop / 20 Hz low; steering 10 Hz, broadphase 10 Hz | Full selected character; no NPC shadow light per actor. |
| Mid | 20–45 m | Pose 15 Hz; activity/steering 5 Hz with accumulated elapsed time | Lower geometry/material variation; shared resources. |
| Far | 45–70 m | Pose 5 Hz; decisions 1 Hz | Candidate low silhouette; no detailed hands/shadows. |
| Culled | >70 m / offscreen | No pose update; bounded schedule bookkeeping | Hidden; do not allocate a new mixer on re-entry. |

These are configuration proposals, not implemented or measured limits. Decisions are staggered by stable seeds; clip phases, idle intervals and walk departures differ. Blend locomotion/Idle over ~0.2 s, gestures over ~0.15 s; preserve orientation and do not restart Walk at every waypoint. Limit three simultaneous near gestures. Original ambient crowd audio, if later supplied, remains optional and low in the mix.

## D acceptance

Observe a two-minute loop and inspect every actor's hips/feet/hands, animation speed and unsynchronized state changes. Test player approach, Auto Drive pass, store entry/return, blocked path, pause, hidden tab and NPC removal. No actor may enter road/bay/door reservations, overlap a vehicle, pop to a new waypoint or continue animating behind a suspended store. Count live mixers and GPU palettes before/after repeated creation/removal. Measure CPU and draw/texture costs against the masterplan before claiming 8–12 NPCs are qualified. Unsupported sit/phone/talk features remain explicitly unavailable.
