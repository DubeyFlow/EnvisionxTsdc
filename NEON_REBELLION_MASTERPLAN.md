# ENVISION: Neon Rebellion — production masterplan

15 November 2026. **A/B, the city-wide C correction, and the subsequently approved NPC stages D1/D2 are implemented. D3/D4 and E–I have not started. No deployment.** See NPC_SYSTEM_IMPLEMENTATION.md and NPC_BEHAVIOR_TEST_REPORT.md for current NPC scope/evidence; CITYWIDE_IMPLEMENTATION_REPORT.md, CITYWIDE_VISUAL_REVIEW.md and BILLBOARD_GUIDE.md record the retained eight-store city. Phase 12 supersedes earlier daylight art constraints while preserving city-as-homepage, accessibility, content accuracy and engineering contracts. Complete C was checkpointed locally at `f6b9b4b` before NPC work; the earlier HQ-only checkpoint remains `d366066d751c40c070ee1c5fea208d9fa437c357`. No push occurred.

## A — audited foundation and recovery

The repository had no Git history. Before source edits, a local repository was initialized and all 230 existing tracked project/evidence/source-asset files were committed as:

- Commit: `88b71cb10eddc5670338603b7ccec85a0ac1aeaf`.
- Tree: `17d2294c7d3c0aa85d8144dae57609fc5f5da212`.
- Independent bundle: `backups/envision-pre-neon-rebellion-20261114.bundle`.
- SHA-256: `B4E18D5A2EFA65E4B238B8F470500F9720D52142C7B85B3EA033F65ED3DA60CF`.

`git bundle verify`, `git fsck --full`, cloning the bundle to `.test-cache/pre-neon-restore`, and `git fsck --full` on that restored repository succeeded. Restored HEAD agrees with the checkpoint. No push occurred. Dependencies and disposable test caches were excluded by the existing ignore rules; npm's lock file is included. The earlier correction ZIP is also in the checkpoint. Restore to a separate folder, for example `git clone backups/envision-pre-neon-rebellion-20261114.bundle <new-folder>`; inspect before replacing current work.

### Architecture preserved

| Concern | Current owner / contract | Phase 12 treatment |
| --- | --- | --- |
| Entry | `index.html` → `src/city/main.js` | Keep city as primary route. Validation has a separate tool URL, never a new homepage. |
| Renderer/lifecycle | `CityScene`, `CityApp`, `FrameLoop` | One persistent city renderer and callback; fixed 60 Hz vehicle step, independent render cadence. |
| Vehicle | `CarController`, `FieldCar`, `CollisionWorld` | Retain simulation; replace only visuals through a future adapter. Three-circle road/obstacle collision remains authoritative. |
| Camera | `DrivingCamera`, `CameraObstruction`, `CityIntroTour` | Preserve chase/cockpit, scripted ownership, safe return and reduced motion. |
| Navigation | `RoadNetwork`, `NavigationPath`, `AutoNavigator` | Retain A*, curve following, braking, revision invalidation and explicit arrival. Current graph is bidirectional centreline, not a traffic lane graph. |
| Destinations | `config.js`, `StoreFlow`, `DestinationManager` | One registry; no changed IDs, parking, entrances or interaction zones. Entry requires explicit action and ≤0.22 m/s. |
| Content | `StoreViews`, `content/*`, `src/campus/map/*`, `data/*` | Preserve eight sections, validated forms/pending backend, games, demo campus map/deep links, Quick Browse and DOM accessibility. |
| Input | `InputManager`, `CityHUD`, responsive CSS | Preserve keyboard focus guard, native Enter activation, multi-pointer release and overlay suspension. |
| Quality/assets | `PerformanceManager`, `AssetRegistry`, `StaticBatch` | Retain presets/DPR/shadow scaling, Meshopt/KTX2 codecs, instancing/LOD, abortable scopes and disposal. Extend deliberately for animation clips and skeleton cloning later. |
| Intro/audio | `intro/*`, `CityAudio` | Keep Skip/Mute/Replay, user gesture unlock, shared audio context and store ducking. |

Other legacy campus/room exploration entry points remain reference utilities. No restoration of their old homepage/navigation is planned. Current college information is separate from the fictional city. Actual TSDC plans/scans/interiors and current programme/registration/media remain pending.

### Audit risks

The current landmark meshes are replaceable development art. Supplied MegaKit buildings are conventional urban masonry, not ready-made cyberpunk destinations; custom entrances, crowns, advertisements and original ENVISION graphics are needed. Imported fake-interior/wear shaders are not in standard glTF. Unselected FBX master files must never load into gameplay. The supplied car has no wheel rig or verified cockpit. The graph has no lane priority/signals yet. Dynamic actors must be registered with existing lifecycle/pause rules rather than add independent loops.

## B — selected asset validation

See ASSET_INVENTORY.md and ASSET_INTEGRATION_REPORT.md for actual files/results. Six candidates are converted and optimized; no model substitution was downloaded. The asset lab at `asset-validation.html` reuses the existing loader codecs and FrameLoop implementation. It runs alone, loads a selected model, keeps at most two completed models cached and never instantiates CityApp. Production `index.html`, car, materials, roads and store pages are unchanged.

## District composition for C

Keep the loop on x ±75 / z ±50, rounded 12 m corners, cross street at z=0 and arrival spur at (0,68). Roads remain 7 m wide with existing wider pull-ins. Build outwards/upwards from these protected surfaces. Reserve each full registered driveway plus 1 m, each interaction zone plus 1 m and a 2 m pedestrian route from bay to entrance. No prop/NPC/traffic lane may occupy those reservations. Do not shrink collision proxies to accommodate oversized art.

| Store | Existing centre x,z / frontage | Existing bay x,z | Proposed original landmark |
| --- | --- | --- | --- |
| HQ | −38,80 / N | −38,60 | Broadcast archive: heavy brick base, offset illuminated ENVISION mast, recessed cyan archive portal, red vertical print ticker. |
| Registration | 38,80 / N | 38,60 | Access exchange: low canopy, amber numbered entry slots and cyan edge frame, crisp readable entry threshold. |
| Events | 112,22 / W | 86,22 | Assembly reactor: high truss crown, magenta membrane screen, monumental recessed arena mouth. |
| Arcade | 112,−28 / W | 86,−28 | Play foundry: stepped sawtooth roof, red/cyan mechanical marquee and broad accessible door. |
| Campus | −38,−82 / S | −38,−60 | Survey console: folded canopy, cyan coordinate spine, diagram wall; fictional navigation centre, not a TSDC reconstruction. |
| Schedule | 38,−82 / S | 38,−60 | Signal station: amber split-flap/digital timeline mast and long shelter silhouette. No invented live programme. |
| Media | −112,−28 / E | −86,−28 | Image depot: shuttered garage with magenta lightbox, offset editing loft and film-strip fin. |
| TSDC | −112,22 / E | −86,22 | Civic data pavilion: terraced stone base, warm lit colonnade and restrained cyan crest. Explicitly fictional until real model is supplied. |

Arrival/south is the broadcast/access district; east the event/play district; north the survey/signal district; west the media/civic district. Use the three validated MegaKit shells as vocabulary, not eight copies. Preserve each registered footprint; use modular panels/cutaway entrances where a full shell cannot fit. Background towers sit outside road visibility triangles and build depth in three tiers: readable foreground street, middle crowns at 25–50 m, low-detail skyline beyond 80 m. Upper silhouettes form a clockwise sequence; no continuous billboard wall.

## Sequential production gates

| Milestone | Concrete work / likely files | Acceptance before continuing |
| --- | --- | --- |
| C | `CityScene`, `Materials`, `Landmarks`, `EnvironmentArt`; new `LightingRig`, `BillboardSystem`, asset-placement data | Eight distinct silhouette/entrance proofs in chase and cockpit; protected road/zone survey passes; compare neutral and night screenshots; all existing route/store tests pass; profile before adding population. |
| D | New `NPCManager`, pedestrian path/activity data, mixer/clone ownership | Start 8 desktop / 4 low-tier real animated NPCs, then qualify 12; actual supported state mappings only; no road/trigger intrusion, no synchronized animation, no mixer work while pages suspend city. See NPC_ANIMATION_PLAN. |
| E | New sports-car visual adapter/rig config, `CityScene` slot; camera eye config only if required | Wheel segmentation/pivots and cockpit/fallback approved; identical controller/route results, lights/body motion, reliable reset and 16 arrival poses in both cameras. See SUPERCAR_INTEGRATION_PLAN. |
| F | New lane-derived `TrafficManager`, `SignalController`, crossing reservations | Lightweight actors, bounded queues, no deadlocks; player/Auto Drive always retain a safe stopping path; traffic excludes bays. Test conflict/blocked crossing recovery. |
| G | `store-pages.css`, per-page content modules, campus theme and PageMotion | Eight purposeful compositions per CYBERPUNK_DESIGN_SYSTEM; verified data/pending labels untouched; keyboard/mobile/form/gallery/game/campus regression and WCAG audit. |
| H | Intro shot data, lighting/ads/audio managers, entrance/return motion | Continuous handoff with exact saved state, nine-second default budget, Skip at every stage, no store replay, mute/reduce respected, original/licensed audio only. |
| I | Preset budgets, asset LOD/atlases/KTX2 if tools exist, regression/evidence | Named physical devices, cold-load and three-minute driving/store tours, no duplicate RAF/listeners, cleanup, accessibility and measured budgets. No deployment implied by passing. |

## Visual and performance acceptance

Capture spawn, all eight street approaches at 20/35 m, four intersections, cockpit, every page at 1440×900 and 390×844. At least three observers should identify destinations by silhouette plus integrated sign with floating labels hidden. Main road edges and stopped-enter bay must remain discernible with bloom off and at Low quality. HUD text ≥4.5:1 contrast; targets ≥48 CSS px; signs legible at 20 m in the actual driving viewport. Bloom must not expand a sign's visible stroke beyond twice its unbloomed width. No strobing/flashing above three times per second; no mandatory camera shake/chromatic effects.

Proposed scene budgets, **not achieved measurements**: initial critical assets ≤8 MiB compressed, staged first district ≤18 MiB; High visible triangles ≤800k and shadow-inclusive draws ≤280; Medium ≤450k/200; Low ≤220k/140. Texture estimates ≤160/96/64 MiB High/Medium/Low, additional targets/driver allocations measured separately. Begin with two shadowed lights maximum on High, one on Medium, none on Low; emissive surfaces and baked lighting provide most signs. No realtime mirror or planar reflector per wet patch. NPC animation ≤2 ms CPU desktop / ≤4 ms on named target phone; traffic simulation ≤1 ms measured. If exceeded, reduce visible scope/material variants before increasing budgets.

Final performance targets remain suitable-desktop 60 FPS / midrange-mobile 30 FPS, with desktop P95 ≤20 ms and mobile ≤40 ms on sustained tests. Phase 11's desktop P95 was 20.9 ms, so its stringent P95 gate was not already met. Asset-lab measurements cannot certify the future night city.

## Milestone C implementation status

The HQ benchmark now uses two Small shells with an original portal/broadcast crown, one instanced Small backdrop and two instanced Medium backdrops. Night atmosphere, local lighting, shared textures, authored street/roof detail, damp-road roughness, restrained reflected-light approximations, bounded billboard motion and High-only threshold bloom are implemented. Exact entrance/bay/zone coordinates remain unchanged. The vertical HQ camera-obstruction proxy now covers its 26.9 m crown; XZ collision dimensions and vehicle mechanics are unchanged.

Pre-C checkpoint: `a5c8cb85e0698c291d0d116b2a2ba5d74c161dce`. C delivery/evidence: [implementation report](MILESTONE_C_IMPLEMENTATION_REPORT.md) and [visual review](MILESTONE_C_VISUAL_REVIEW.md). C1 captures were inspected/refined before C2; later review corrected backwards backdrop orientation, overly blotchy roughness and cable/header overlap. Local HQ art is the benchmark; the seven other facades and sparse arrival remain below that level.

Actual short host measurements: desktop ~58.6–60.0 rendered FPS, P95 20.9–21.0 ms; touch/4× CPU emulation ~30 FPS on the same RTX 3050 GPU. High/Medium/Low district peak draw counts 278/167/98 desktop; Medium's distant shadow casters are bounded to 85 m. Medium and Low each recorded two >100 ms RAF stalls. The desktop ≤20 ms P95 gate remains unmet; physical devices/sustained tours are unqualified. Estimated scene textures 110.83 MiB High and 63.83 MiB Medium/Low exclude bloom/shadow targets and driver memory. Do not interpret this as completed performance Milestone I or NPC/traffic headroom.

**Next acceptance step:** review the actual HQ screenshots and limitations before approving population or further district expansion. Milestone D would begin with the validated Idle/Walk/Wave character subset, clear sidewalk reservations and a fresh measured budget; High already approaches its draw ceiling. Sports-car replacement, traffic, page redesign and cinematic expansion remain E–H. No D work is included here.
