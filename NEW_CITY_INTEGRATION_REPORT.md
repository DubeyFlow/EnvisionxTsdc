# ENVISION — complete dense city and eight-store replacement

Updated 16 November 2026. Local implementation only; not deployed. Recoverable pre-correction checkpoint: **70ffbdd**.

## What was wrong

The prior scene retained the oversized legacy street loop, plaza and eight MegaKit store shells. The new GLB was a separate northern skyline at ×7 and Z=-160. Its internal architecture was not scattered by that fallback, but the playable world still had the old sparse composition. Earlier per-building extraction experiments were discarded because semantic material meshes spanned multiple buildings.

## Replacement

The new asset is now the entire architectural environment, including all eight destinations. The active scene does not instantiate HQFacade, DestinationFacade, ArchitectureInstances, HQStreetscape, CityEnvironment, or the old procedural street/plaza. Old files and assets remain recoverable on disk. A browser request audit must contain only the district, sports car and two NPC GLBs.

There is **one** CyberDistrict instance. The master source is unchanged; its SHA-256 is tested. The optimized derivative bakes the source world transforms into geometry while preserving relative vertex positions and architectural clusters. No building is individually translated, stretched, cloned or spread around legacy coordinates.

- Uniform parent scale: **8**, no rotation. Parent position: **(-17.6387537757, 0, 1.4)**.
- World X = 8 × (native X − 2.2048442219626736); world Z = 8 × (native Z + 0.175).
- Source footprint approximately 29.84 × 15.74 native units becomes 238.7 × 125.9 metres; maximum height approximately 162 metres.
- Source: 94,995,028 bytes / 1,257,909 triangles. Runtime derivative: **11,560,184 bytes / 560,635 triangles**, 11 embedded images.
- Low connected clutter below .5 native height was removed during the prior derivative build; ground and all higher architectural components remain in their original relative arrangement. No whole-scene collider is created.
- Every architectural material surface stays visible at every quality preset. Low does not hide wall or storefront material groups. Resolution, shadows, effects, sign sampling and NPC density still scale.

## Eight actual source frontages

These are eight different spatial building cells in the imported city, not eight renamed old models. Source mesh names describe shared material surfaces, so they cannot honestly be treated as semantic building IDs. Stable source-cell references are stored in SOURCE_FRONTAGES and the destination registry. The existing billboard manager and poster files are reused without a new media-management system.

Thin doors, framing, threshold accents and signs identify the ENVISION tenancies. They are fittings on the source architecture, not standalone box buildings. The TSDC exterior remains explicitly fictional; it is not a model of the real college. Full-screen website pages remain the store interiors.

| Destination | ID → page | Actual source architectural cell | Entrance X/Z and facing | Parking X/Z |
|---|---|---|---|---|
| ENVISION HQ | hq → about | north-01: West-end billboard-fronted block | (-100, -6.5), S | (-100, -1.6) |
| Event Arena | events → events | north-02: Rounded corner and dark glazed assembly block | (-54, -7.2), S | (-54, -1.6) |
| Registration Hub | registration → registration | north-03: Stone-framed window-grid tower | (-18, -6.3), S | (-18, -1.6) |
| Campus Navigation Center | campus → campus | north-04: Glazed tower and corner advertising podium | (28, -5.8), S | (28, -1.6) |
| Schedule Station | schedule → schedule | south-03: Broad screen podium and tall slab | (-18, 15.3), N | (-18, 1.6) |
| Media Garage | media → gallery | south-04: Narrow tower and stacked media frontage | (28, 6.7), N | (28, 1.6) |
| Game Arcade | arcade → games | south-05: Stepped tower and framed billboard canopy | (62, 6.1), N | (62, 1.6) |
| TSDC Building | tsdc → college | south-06: East-end pale crown and theatre-sign frontage | (105, 5.2), N | (105, 1.6) |

Parking axis is east–west; either physical direction is legal. Entrance zones have half-width 2.4 m, half-depth .8 m, and entry speed threshold .22 m/s. Only explicit E/Enter/tap opens content. No legacy triggers remain registered at the old store coordinates.

## Roads, collision and pedestrians

The source contains one connected boulevard, six cross streets and a western diagonal street, not the old ring road. Main-road width is approximately 8.4 m; narrow branches approximately 5.2 m; the western cross street approximately 9 m. These accommodate the existing 4.05 × 1.668 m sports car and its conservative collision envelope. The 120 km/h manual maximum and fixed-step controller remain. This cap is not a recommendation for narrow corners.

RoadNetwork follows those source centrelines and five-point parallel stopping bays. DenseGroundQuery tests the exact extracted ground triangles: lower road plane for cars, raised pavement for pedestrians. Numeric spatial cells and precomputed triangle half-planes avoid temporary allocations during the fixed-step circle sweeps; a reference comparison tests identical containment. The visual road and curb positions are therefore not approximated by a new oversized asphalt ribbon. The mini-map follows the revised graph.

CollisionWorld retains swept vehicle circles and rounded AABB contact. Twelve conservative building-core proxies serve walls/camera obstruction; fifteen **visible** road-end barriers have matching proxies. Neither the GLB bounds nor arbitrary destination rectangles are added as giant collision objects. Developer helpers remain available with ?debug=collision / F8.

A* and pure pursuit still drive the actual vehicle. Added low-speed reverse routes and a full-stop setup leg handle opposite bays and tight approaches near intersections. Bay entry has an aligned final segment, safe heading check and configured braking. Impossible/blocked routes return a readable error; the source comb has no invented outer detour road. Manual interruption and camera switching remain available. The only controller adjustment is proportional throttle braking while already reversing, needed to keep automatic reverse manoeuvres smooth; forward speed/acceleration/collision tuning is unchanged.

Sixteen existing Quaternius actors keep their rigs, clips, motion and density management. Eight short local footway components lie on the source pavement, outside roads and entry corridors. They do not invent uncontrolled road crossings. Crowded reactivation can wait for safe spacing; NPCs never become vehicle collision boxes.

## Loading, lifecycle and provenance

The optimized district loads once through the shared AssetRegistry. Driving and Auto Drive remain suspended until that critical model is ready, including after Skip Intro. Quick Browse remains usable during a slow load. There is still one renderer and one app frame loop; store pages suspend it and return to the same vehicle/camera/session. Missing critical district data exposes Quick Browse instead of showing an empty driving world or restoring old buildings. Imported geometry/materials/textures and NPC mixers dispose with the scene.

[Asset audit](NEW_CITY_ASSET_AUDIT.md), [derivative provenance](assets/models/cyber-district/SOURCE.md) and [live attribution](city-credits.html) retain the source artist and CC BY 4.0 terms. No asset was downloaded by this correction. Existing verified/pending content, registration integration rules and campus demonstration labeling are preserved.

## Files changed

| System | Main files |
|---|---|
| Complete architectural replacement | src/city/CityScene.js; src/city/neon/CyberDistrict.js |
| Source geometry and road contract | src/city/neon/DenseLayout.js; DenseGroundData.js; DenseGroundQuery.js; src/city/RoadNetwork.js; scripts/prepare-dense-ground.mjs |
| Eight tenancy entrances and stopping bays | src/city/config.js; src/city/neon/DenseEntrance.js; DenseStreetFittings.js |
| Physical navigation | src/city/AutoNavigator.js; the proportional reverse-braking expression in CarController.js |
| Existing pedestrian system adaptation | src/city/npc/PedestrianData.js; PedestrianNetwork.js; NPCManager, NPCActor and PedestrianMotion unchanged |
| Loading, HUD, intro framing and debug | src/city/CityApp.js; CityHUD.js; CollisionDebug.js; intro/CityIntroTour.js; main.js; index.html |
| Isolated original-source preview | new-city-preview.html; src/validation/NewCityPreview.js |
| Attribution and derivative records | city-credits.html; assets/models/cyber-district/SOURCE.md and build.json; scripts/prepare-cyber-district.mjs |
| Validation | scripts/verify-dense-city.mjs; verify-dense-visuals.mjs; verify-dense-lifecycle.mjs; existing browser-harness/phase11 checks; tests/dense-layout.test.mjs and updated regression fixtures |

VehicleTuning.js, CollisionWorld.js, both camera systems, store state machine, eight content pages, registration/content data, NPC rigs/clips and original asset binaries were preserved. Retired visual-factory tests use explicit legacy layout fixtures so they continue checking archived assets without putting them back in the live scene.

## Evidence and remaining limits

See [regression results](CITY_REPLACEMENT_REGRESSION_TEST.md) for exact commands, test counts, performance samples and limits. Browser screenshots below are actual rendered output. They show original source advertising, whose 1024-pixel atlases look soft at close range. ENVISION panels remain labeled temporary artwork. Some direction changes use extended low-speed reverse routes because the source has no outer loop; multi-point turnaround planning remains a refinement. Architecture LOD and real-device qualification remain future quality work; no physical-phone FPS claim is made. Source lighting is largely baked, and large shared meshes limit fine-grained frustum culling. No new 3D interior, actual TSDC scan or official programme/registration endpoint was invented.

## Matching camera comparison

Both pairs use 1440 × 900, FOV 50 and identical positions/targets. Wide camera (150,135,180) targets (0,25,0); street camera (-77.2,3.2,0) targets (-66,.9,0), with car (-70,0), yaw π/2.

| Before | After |
|---|---|
| ![Old sparse layout](artifacts/dense-city/before-wide.png) | ![Dense source architecture](artifacts/dense-city/after-wide.png) |
| ![Old street](artifacts/dense-city/before-street.png) | ![New source street](artifacts/dense-city/after-street.png) |

## All eight replacement destinations

### ENVISION HQ

![ENVISION HQ in the replacement city](artifacts/dense-city/destinations/hq-entrance.png)

[Architectural context](artifacts/dense-city/destinations/hq-building.png). Source cell: north-01, native X -12.714 to -8.4, north side.

### Event Arena

![Event Arena in the replacement city](artifacts/dense-city/destinations/events-entrance.png)

[Architectural context](artifacts/dense-city/destinations/events-building.png). Source cell: north-02, native X -7.275 to -3.05, north side.

### Registration Hub

![Registration Hub in the replacement city](artifacts/dense-city/destinations/registration-entrance.png)

[Architectural context](artifacts/dense-city/destinations/registration-building.png). Source cell: north-03, native X -2.4 to 1.725, north side.

### Campus Navigation Center

![Campus Navigation Center in the replacement city](artifacts/dense-city/destinations/campus-entrance.png)

[Architectural context](artifacts/dense-city/destinations/campus-building.png). Source cell: north-04, native X 2.375 to 6.5, north side.

### Schedule Station

![Schedule Station in the replacement city](artifacts/dense-city/destinations/schedule-entrance.png)

[Architectural context](artifacts/dense-city/destinations/schedule-building.png). Source cell: south-03, native X -2.4 to 1.725, south side.

### Media Garage

![Media Garage in the replacement city](artifacts/dense-city/destinations/media-entrance.png)

[Architectural context](artifacts/dense-city/destinations/media-building.png). Source cell: south-04, native X 2.375 to 6.5, south side.

### Game Arcade

![Game Arcade in the replacement city](artifacts/dense-city/destinations/arcade-entrance.png)

[Architectural context](artifacts/dense-city/destinations/arcade-building.png). Source cell: south-05, native X 7.15 to 11.275, south side.

### TSDC Building

![TSDC Building in the replacement city](artifacts/dense-city/destinations/tsdc-entrance.png)

[Architectural context](artifacts/dense-city/destinations/tsdc-building.png). Source cell: south-06, native X 11.925 to 16.025, south side.


The separate localhost-only [original-source lab](new-city-preview.html) defaults to the same ×8 calibration and includes overview, reverse, top and street views. It displays the untouched full master, including clutter omitted from production.
