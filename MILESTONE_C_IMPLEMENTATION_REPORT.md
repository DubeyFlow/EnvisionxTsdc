# Milestone C — HQ hero district implementation

Historical HQ-only delivery. Superseded by [CITYWIDE_IMPLEMENTATION_REPORT.md](CITYWIDE_IMPLEMENTATION_REPORT.md). Measurements and reproduction scripts below describe the earlier checkpoint.

14 November 2026. Local delivery of the **HQ benchmark district through C1–C4**, not a claim that every district is finished. No Milestones D–I, registration changes or Netlify deployment. The existing city is still the homepage, with the same renderer, vehicle/controller, road graph and store/session architecture.

## Recovery and boundary

Before C edits, the completed A/B work was checkpointed locally as `a5c8cb85e0698c291d0d116b2a2ba5d74c161dce`. The earlier verified pre-Neon bundle/commit remains available as documented in NEON_REBELLION_MASTERPLAN.md. No push occurred.

Unchanged: root entry, destination registry/IDs/trigger coordinates/parking poses, CarController, DrivingCamera, AutoNavigator, RoadNetwork, StoreFlow, all eight content modules, registration data/service, campus data and the existing Field Car. HQ's **vertical camera-obstruction proxy** increases from 16 to 28 m to cover its new crown; its XZ collision footprint remains 30×22 m. No road or car physics envelope is changed.

## C1 — facade and night lighting

- Two instances of the real validated **Building_Small_1** shell form asymmetrical HQ towers around a central entrance slot. A projecting broadcast bridge, illuminated ENVISION artwork, offset 26.9 m signal fin, original split-E motif and recessed portal create its identity. Geometry dimensions are measured, not a real TSDC reconstruction.
- Registered entrance remains **(−38, 0.14, 71)**; bay remains **(−38, 60)** with its original yaw/interaction speed guard. Sliding doors retain the existing entrance animation names and state ownership.
- One blue hemisphere / broad cool directional key establishes readable night structure. Three local HQ spotlights supply cyan facade, magenta facade and amber entrance pools. High adds one local shadow map alongside the directional map; Medium uses nearby-landmark directional shadows; Low disables shadows.
- ACES tone mapping / exposure 1.05, dark blue fog and a once-generated coloured PMREM environment replace daylight. No cube camera or live reflection render loop is introduced.

C1 was captured and inspected before adding street density. Initial asphalt was too dark and the sign too empty; road albedo multiplication and the broadcast artwork were corrected in a second C1 pass. Both versions remain under `artifacts/milestone-c/c1/` and `c1-refined/`.

## C2 — street and architectural density

- Two benches, two planters, two streetlight fixtures, two small barriers, a designed vending prop, bin and direction sign occupy the forecourt edges. These are project-authored mesh props, not claimed external downloads or functional shopping interfaces.
- Rooftop air/service units, fan grilles, vents, antenna hardware and sagging service cables add construction detail. The forecourt cable was raised after inspection so it does not cross the entrance sign.
- One further Small shell and two **Building_Medium_2_001** shells form a deliberate rear street layer. Background primitives use instancing; they share geometry/materials rather than become separate draws per clone. The initial backdrop faced backwards; orientation was corrected before final review.
- Authored prop footprints are outside every road/bay plus one metre and outside all trigger zones. The central 3.4 m pedestrian approach remains unobstructed. This reserves space for D without adding population now.

There are five imported building placements from **two** model files, not five downloads. Existing distant window/tree instances and twelve LOD groups remain. No character, traffic or sports-car file is requested by the production city.

## C3 — materials, motion and effects

- Original asphalt albedo is retained with a new linear roughness map: soft damp patches rather than flat chrome. The first hard-edged pattern looked blotchy and was replaced. Metalness is zero; broad environment reflections and two subdued coloured reflected-light streaks provide the damp impression.
- Those local streaks are **authored approximations**, not live reflections of scene geometry. No SSR or full-city planar reflections are enabled. This limitation remains visible in close inspection.
- HQ's original broadcast canvas uses one reused texture with an eight-Hz maximum update cadence and slow segmented transmission detail. No invented official events/dates/sponsors appear. Motion freezes under reduced motion, on store pages and when the city callback is suspended; distant screen updates are gated by distance.
- High-only HDR-threshold bloom: strength .19, radius .28, threshold 1.25. Medium/Low render directly. This is threshold selection, not a separate per-object emissive-mask render. ACES/output conversion occurs once through the High output pass. No extra renderer or animation callback is created.

## Assets and loading

| Runtime file | Actual source | Bytes | Triangles per shell |
| --- | --- | ---: | ---: |
| `assets/models/neon/hq-shell.glb` | MegaKit Building_Small_1 | 4,132,128 | 18,344 |
| `assets/models/neon/hq-context.glb` | MegaKit Building_Medium_2_001 | 3,535,112 | 25,612 |

Both are self-contained Meshopt GLBs with included CC0 licence/source records. Three main colour atlases are 1K WebP; remaining colour and linear normal/ORM maps are 512px. No KTX2 encoding is claimed. Original downloaded models/textures remain untouched in `assets-source/`. `scripts/prepare-hq-asset.mjs` reproduces these selected derivatives using the installed image encoder and glTF tooling; it downloads nothing.

HQ streams during the existing intro without blocking Skip; the medium backdrop streams after HQ. Existing authored HQ remains visible if the primary shell fails. Roof props/new shell stay hidden in that failure case, so they do not float over the fallback. Matching atlas adoption reuses **19 texture slots**, disposing **15 redundant texture objects** from the second decode. Embedded transfer payloads still repeat images; GPU sharing does not remove those bytes from the network.

AssetRegistry now closes owned decoded image bitmaps on teardown, in addition to disposing textures/materials/geometry. Shared texture adoption checks UV channel/transforms/colour space and does not close retained images. Bloom render targets are released on quality downgrade/disposal. Exactly one request each for HQ shell, context and the existing optimized Field Car occurred per normal test session.

## C4 — measured performance

Host: isolated headless Brave/Chromium, Windows, NVIDIA RTX 3050 6GB Laptop GPU / ANGLE D3D11. Desktop 1440×900. Touch emulation 390×844 / DPR2 / 4× CPU slowdown, **same desktop GPU**, not a physical phone. Renderer DPR is 1 desktop and 1.25/1 on the touch Medium/Low samples.

Each row measures 15 seconds after a 1.5 s warm-up, using a fixed camera framing HQ while actual Auto Drive and environmental updates remain active. Timing is from the existing bounded performance sampler (latest 600 intervals for P95); counts include shadow/postprocessing draws. This is a district stress view, not a sustained whole-city driving qualification. No other heavy test ran alongside the profiles.

| Device / preset | Mean rendered FPS | P95 rendered interval | P95 render-submit CPU | Peak draws | Peak triangles incl. shadows | >100 ms visible RAF stalls |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop High | 59.99 | 21.0 ms | 4.7 ms | 278 | 295,993 | 0 |
| Desktop Medium | 58.61 | 21.0 ms | 3.3 ms | 167 | 222,679 | 2 |
| Desktop Low | 58.89 | 20.9 ms | 3.4 ms | 98 | 144,045 | 2 |
| Touch emulation Medium | 30.01 | 34.9 ms | 13.4 ms | 158 | 219,099 | 0 |
| Touch emulation Low | 30.00 | 34.8 ms | 10.9 ms | 89 | 140,465 | 0 |

An earlier Medium run exceeded the 200-draw budget at 229. Limiting Medium shadow casters to landmarks within 85 m reduced its measured peak to 167 without changing geometry, roads or destination access. High is close to its 280-draw ceiling; this does **not** establish headroom for NPCs/traffic.

Estimated scene image memory: **110.83 MiB High, 63.83 MiB Medium/Low**; geometry buffers ~7.45 MiB. These estimates exclude render-target/driver allocations, including bloom and shadow targets. They are not total VRAM measurements. Three repeated High→Low cycles returned to stable renderer texture counts on each device. Full disposal reported zero tracked geometry/textures, city canvases, pending frames and city audio nodes.

**The ≤20 ms desktop P95 gate is not met.** The two long frames in Medium/Low remain recorded; their cause was not isolated by a tracing profiler. No claim is made about iGPU laptops, physical phones, Safari, cold/slow networking, thermal stability or three-minute targets. These require later qualification, not an assertion of completed Milestone I. Evidence: `artifacts/milestone-c/engineering-results.json`.

## Verification

114 automated tests pass, including the five new HQ checks for actual asset hashes/dependencies, footprint/entrance, road/trigger/path clearance, texture adoption and bounded/reduced motion. All **127** project JS/MJS files pass syntax checking and the working diff passes whitespace checks. Existing CPU geometry/541 intro-camera samples pass; that legacy geometry check still checks fallback meshes, while the new HQ tests and browser asset audit cover the imported assembly.

The engineering browser pass verifies actual imported bounds **28.601×26.910×15.256 m**, exact registered entrance, one renderer, all decoded active bitmaps nonzero, asset request deduplication, five quality profiles, bloom target cycling, reduced-motion/store-page texture suspension, the full nine-second intro preserving car JSON and first-person mode, missing-HQ fallback and disposal. No unexpected errors/warnings were reported in normal sessions. Intentional 404/fallback evidence is recorded separately.

The existing isolated asset lab also passes its touch pinch, skeleton display, explicit car normalization, missing-model retention and interrupted-load disposal check after bitmap ownership was centralized. Its C rerun result is copied to `artifacts/milestone-c/asset-lab-lifecycle.json`. That is a validation-tool regression, not a sports-car production integration.

The existing city/store browser suite completed **14 functional checks**, ten axe WCAG 2 A/AA audits with **zero reported violations**, and zero unexpected errors/warnings. It covers Free Drive/braking/both cameras, actual Auto Drive to HQ stopping without auto-entry, explicit entry/exit, keyboard Quick Browse, eight responsive pages with identical saved car/camera return, campus search/floors/pinch/fit, simultaneous touch controls/reverse/reset/cancellation, reduced-motion replay, context loss/startup WebGL failure, missing-car fallback and cleanup. Eight section visits use controlled valid parking poses; the unit/simulation suite supplies the complete route matrix. Automated axe results do not establish complete accessibility conformance. Evidence is under `artifacts/milestone-c/regression/`; screenshots are indexed in MILESTONE_C_VISUAL_REVIEW.md.

## Files changed

Existing runtime: `src/city/CityScene.js`, `AssetRegistry.js`, `EnvironmentArt.js`. The validation tool's `src/validation/ValidationAssets.js` delegates bitmap disposal to the updated registry while retaining skeleton ownership. New modular runtime under `src/city/neon/`: `district-config.js`, `HQFacade.js`, `HQStreetscape.js`, `NeonMaterials.js`, `NightLighting.js`, `BroadcastGraphics.js`, `RoadSurface.js`, `SharedTextures.js`, `NightEffects.js`.

Assets: `assets/models/neon/{hq-shell.glb,hq-context.glb,hq-shell.json,SOURCE.md,License_Standard.txt}`. Tools/tests: `scripts/prepare-hq-asset.mjs`, `capture-hq.mjs`, `verify-milestone-c.mjs`, `tests/hq-district.test.mjs`. Evidence: `artifacts/milestone-c/`. Documentation: this report, visual review, masterplan/design-system status updates and README.

## Remaining work / stop boundary

HQ is the new benchmark. The other seven destination facades retain their earlier development architecture under the night palette; the arrival plaza/interior of the loop is still sparse. Source window textures approximate interior depth rather than implement the pack's engine-specific shader. Close-view material resolution, reflection accuracy, cable/prop art and wide skyline composition can still improve. No production audio, real campus plans/scans, programme/backend/media or unsupported NPC animations were invented.

Review the rendered HQ before extending its art language further. **Milestone D has not started and requires approval.** NPC/car/traffic/page/cinematic expansion remains separate; registration stays exactly as before. No deployment occurred.
