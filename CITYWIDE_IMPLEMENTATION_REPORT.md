# Milestone C correction — complete city and universal billboards

14 November 2026. The actual city homepage now uses imported architecture across all eight destinations and the surrounding visible district. The earlier HQ-only milestone was checkpointed locally at `d366066d751c40c070ee1c5fea208d9fa437c357` before these changes. No deployment, traffic, NPCs, sports-car replacement, registration-backend change or content-page redesign.

## Eight transformed destinations

| Building / page | Actual imported combination | Original architectural identity |
| --- | --- | --- |
| ENVISION HQ / About | Two Small full-height towers at different scales | Broadcast bridge, recessed portal, split-E crown (~26.9 m), service equipment and forecourt |
| Event Arena / Events | Large lower-rise podium | Monumental truss crown, magenta roof outline, amber pylons, broad upper screen |
| Registration Hub | Two Small podiums | Low access pavilion, clean ribbed cyan facade, entry indicators and shelter |
| Campus Navigation Center | Two asymmetrical Small podiums | Folded canopy, diagram wall, coordinate accents and navigation screen |
| Schedule Station | Medium podium | Amber signal mast, long transit canopy, rhythm of timeline-like lights |
| Media Garage / Gallery | Two offset Small podiums | Twin garage shutters, film-strip loft and magenta screen |
| Game Arcade / Games | Two asymmetrical Small podiums | Red sawtooth roof, cyan/red pixel bars and recessed entry |
| TSDC Building / College | Medium plus Small podium | Civic colonnade, stepped forecourt, warm entry and restrained cyan crown |

Every destination has its own emissive screen, readable fixed sign, existing entrance, animated doors, marked safe bay and explicit entry/return flow. The TSDC/campus buildings are fictional city navigation landmarks; neither claims to reproduce the college. There are no new event names, dates, room plans or registration claims.

## District and architecture

The 27 surrounding placements use full-height versions of the same three validated models. Rotations, scales, spacing, height combinations and stepped destination compositions vary the skyline. Imported masonry, glazing, warm interior textures and original service rails, canopies, rooftop equipment and neon blades carry the night identity beyond HQ. The old primitive background towers/tree crowns are disabled in production. Precinct paving, arrival-plaza inlays, narrow planting, street terminals, entrance lights and shared reflected-light streaks extend the treatment to ground level.

The connected road graph, collision XZ/height proxies, driveways, parking poses, triggers and registry IDs are unchanged from the preceding checkpoint. Source-derived podium cuts preserve the models' floor proportions; authored roof caps close the cuts. Original portals and roof geometry complement imported buildings rather than serve as eight primitive box shells.

The lighting uses blue atmospheric depth, a broad directional key, neutral/cool fill and **three pooled local spots**, repositioned to the nearest landmark. It does not add three real-time lights per building. High retains restrained threshold bloom and a local shadow; Medium scales directional shadows; Low disables bloom/shadows. Selective ground streaks are authored reflected-light approximations, not live scene mirrors.

## Assets actually used

- `assets/models/neon/city/small.glb` — Building_Small_1, 4,562,376 bytes.
- `assets/models/neon/city/medium.glb` — Building_Medium_2_001, 4,405,892 bytes.
- `assets/models/neon/city/large.glb` — Building_Large_2, 5,476,988 bytes.
- Existing `assets/models/envision/field-car-optimized.glb` — unchanged car/rig.
- Eight original 1024×256 WebP posters in `assets/posters/`; original native geometry/material/surface work under `src/city/neon/`.

All three building files derive from the already supplied, validated CC0 MegaKit sources. No models were downloaded. `assets/models/neon/city/SOURCE.md` and `build.json` record licences, exact source/output hashes, dimensions and per-variant triangle counts. Only these three architectural files load into the city; the FBX collections, character assets, validation car and unselected source library do not.

## Billboard replacement

The single configuration is **`src/city/billboards/config.js`**. Copy a new image or clip into `assets/posters/`, change the corresponding store entry and refresh. `type:'image'` uses `src`; `type:'video'` uses `src` plus a `poster`. `contain` preserves all artwork; `cover` fills/crops. [BILLBOARD_GUIDE.md](BILLBOARD_GUIDE.md) contains exact image/video examples and export guidance.

Screens use standard emissive materials with original aspect-fit shader work. Only one nearby/front-facing/in-frustum video may retain a decoder in High/Medium. Low and reduced motion use static posters. Autoplay refusal, missing/unsupported media, hidden documents, pages, utility panels and disposal have explicit fallback/release paths. Native recurring video-frame callbacks are cancelled on release. There is no additional animation loop or renderer. All production entries currently use the eight static temporary images.

## File changes and ownership

| Files | Responsibility |
| --- | --- |
| `CityScene.js` | Assemble eight facades, load curated architecture, pool instances, batch static facade geometry, manage quality/visibility/media lifecycle |
| `CityApp.js` | Suspend media alongside the existing page/utility/visibility loop suspension; resume the same session |
| `neon/CityArtConfig.js` | Visual model choices and surrounding placement data; no replacement navigation registry |
| `neon/ArchitectureLibrary.js`, `BackgroundDetails.js` | Shared GLB/material/texture prototypes, material batching, distance LOD, frustum/distance limits and instanced architecture/details |
| `neon/DestinationFacade.js`, `HQFacade.js` | Seven distinct authored facades plus retained/improved HQ, screen mounts, thresholds and animated entrance anchors |
| `neon/CityEnvironment.js`, `EnvironmentArt.js`, `Geometry.js`, `RoadSurface.js` | District paving/props/planting, disable legacy background art, extend ground and share entrance surface treatment |
| `neon/NeonMaterials.js`, `NightLighting.js` | Shared material palette and bounded city-wide light pools |
| `billboards/config.js`, `BillboardManager.js`, `ScreenMaterial.js` | Central media configuration, decoding/quality/video policy, fit and cleanup |
| `scripts/prepare-city-assets.mjs`, `prepare-billboard-art.mjs` | Reproducible local assets; sources remain intact |
| New city-wide capture/video/profile scripts and two test files | Actual asset bounds/provenance, poster races/fitting, browser gameplay/media/performance evidence |

CarController, DrivingCamera, RoadNetwork, AutoNavigator, StoreFlow, destination coordinates, all content modules, registration configuration and campus data are unchanged. Source architecture shares matching texture objects across models; original imported geometry is copied before static batching, preventing disposal of a shared source still in use. Immutable facade trim is merged across buildings while doors, screen planes and highlights remain independently controlled. LOD retains all source material surfaces, including misleadingly named interior-wall material used on exterior masonry; geometry simplification and far-detail limits reduce submission cost. Native facade trim receives shadows; nearby imported shells are the primary architectural shadow casters.

## Actual validation and limits

Detailed current measurements are recorded in `artifacts/citywide/performance-results.json`; current captures are indexed in [CITYWIDE_VISUAL_REVIEW.md](CITYWIDE_VISUAL_REVIEW.md). Evidence scripts use isolated headless Brave, pinned local equivalents of production CDN dependencies and the host RTX 3050. The in-app browser bridge was unavailable. Touch/DPR/4× CPU slowdown are emulation on that GPU, not physical mobile qualification.

The automated suite retains the multi-start/all-destination route matrix, store tours, driving/braking/reverse/collision/reset/camera behavior and honest registration states. New checks inspect actual city GLBs and all seven new facades against exact entrances, collision footprints, height limits and road/bay clearance. Billboard checks cover fitting, configuration, asynchronous quality/version races and shared-image lifetime. Browser checks cover desktop/touch driving, cameras, actual Auto Drive arrival without page entry, all eight pages and returns, camera/pose preservation, campus gestures, Quick Browse, accessibility, intro, fallbacks and teardown.

Final results: **120/120 automated tests**, **142/142 JavaScript syntax checks**, **14 gameplay/browser regression checks**, **15 billboard/intro/architecture-failure checks**. Ten WCAG A/AA axe audits reported **zero violations**. Normal rendering/media runs reported no console errors or warnings; deliberate missing-image/video/architecture/car tests recorded expected 404s and verified recovery. `git diff --check` passed. Actual captures cover all eight destinations plus three district/street/plaza views, with both HUD and clean versions.

The final isolated performance run uses static production posters, a 10-second actual Auto Drive workload and a 6-second wide district view after warmup. Render cadence is capped by the existing manager at 60 desktop / 30 coarse-pointer frames per second. P95 is a measured render interval, not GPU execution time:

| Device / preset | Workload | Mean render FPS | P95 interval ms | Peak draws, including shadows |
| --- | --- | ---: | ---: | ---: |
| Desktop High | Driving | 59.3 | 21.4 | 247 |
| Desktop High | Wide | 60.0 | 21.3 | 227 |
| Desktop Medium | Driving | 59.7 | 22.4 | 194 |
| Desktop Medium | Wide | 60.0 | 26.0 | 184 |
| Desktop Low | Driving | 60.0 | 21.4 | 135 |
| Desktop Low | Wide | 60.0 | 24.7 | 140 |
| Emulated touch Medium, 4× CPU | Driving | 29.9 | 41.5 | 162 |
| Emulated touch Medium, 4× CPU | Wide | 30.0 | 35.0 | 115 |
| Emulated touch Low, 4× CPU | Driving | 29.5 | 41.7 | 104 |
| Emulated touch Low, 4× CPU | Wide | 29.8 | 35.3 | 68 |

Desktop viewport 1440×900 / DPR1; touch 390×844 / device DPR2, with renderer DPR1.25 Medium / DPR1 Low. GPU: NVIDIA RTX 3050 6 GB Laptop / ANGLE D3D11. Observed peaks fit the inherited High 280 / Medium 200 / Low 140 draw budgets; **Low reaches its ceiling** in the desktop wide view, so no population/traffic headroom is certified. The strict desktop P95 20 ms and sustained physical-device targets remain unmet/unqualified. Actual final H.264/HD college videos were not performance-qualified by the small WebM test.

Estimated scene material/environment texture allocation is 79.17 MiB High and 55.17 MiB Medium/Low in this run; peak scene geometry-buffer estimates are 30.92 MiB desktop / 22.27 MiB touch. These estimates exclude render targets, shadow buffers and driver overhead and are not measured total VRAM or process memory. Three High→Low cycles showed no growing GPU-resource count; mobile texture counts decreased as asynchronous cache eviction settled. Every measured teardown returned owned renderer geometries/textures, city canvases, pending callbacks and audio nodes to zero. This does not replace a sustained physical-phone/heap/thermal soak test.

Remaining limitations: official college promotional artwork/films, current programme/registration service/media and measured campus plans/scans are still pending; only three validated architecture sources are available, so repetition remains noticeable from high views. Native facade additions remain replaceable project art; masonry is not a final bespoke futuristic kit. Background density and material transitions can improve further. No traffic/population is present. Final H.264 clips, Safari/iOS, physical touch hardware, audible mix and sustained thermal/memory performance require testing. The desktop P95 frame-interval target of 20 ms is not certified even where the measured average is near 60 FPS. No AAA/final-art or physical-device performance claim is made.
