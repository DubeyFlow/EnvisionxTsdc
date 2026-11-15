# Vehicle collision repair

15 November 2026. Recovery checkpoint: **`fa85a3f`**, `Checkpoint supercar E1-E2 before collision repair and 120 kmh tuning`.

## Exact reproduced cause

`RoadNetwork.contains(x,z,radius)` previously required each vehicle circle to fit inside **one individual road capsule**. At connected intersections, a circle can fit across the union of two road surfaces while fitting neither strip by itself. The five-circle sports-car envelope exposed this error more readily. `CarController` then rejected the entire translation and yaw update and set speed to zero. Repeated attempts at the same junction could leave the car stuck on visibly valid asphalt.

Actual pre-fix browser reproduction: **X=−4, Z=51.25, yaw=0**, near the arrival T-junction. All five circle perimeters were covered by the visible road union (128 perimeter samples per circle), but `collision.valid` returned false. Holding W left X/Z unchanged and `blocked=true`. No console errors. Evidence: `artifacts/vehicle-repair/before-diagnosis.json` and `before-junction-block.png`.

An additional conservative contact error existed around building corners: circles were checked against square-expanded AABBs, rejecting clear space outside the true rounded corner. An isolated regression reproduces and protects that case. This is a secondary code defect, not evidence that every reported street stop came from a building.

No pushback impulse, vertical physics or rigid-body solver exists here. An actual launch or flip was not reproduced; the reproduced failure was a false stop/stuck pose. The camera can make abrupt stops feel stronger, but it does not change the physics collider.

## Imported-model and collision audit

- Production vehicle obstacles were **eleven explicit world-space boxes**: eight destination envelopes, the plaza sculpture and two plaza benches. No obstacle box overlapped a road graph centreline in the pre-fix browser audit.
- MegaKit hierarchies, LOD/instance bounds and decorative children are not automatically registered as vehicle obstacles. Imported world bounds are used for visibility and the separate pedestrian network. No hidden imported collision mesh participates in car movement.
- NPCs do not add boxes or push the car. Their existing occupied-path guard yields to the shared vehicle footprint. Pedestrian-only background obstacles remain separate from vehicle collision.
- The supplied coupe remains 4.05 × 1.668 × 1.053 m, −Z forward, root Y=.025 m. The existing five-circle footprint remains independent of wheels, lamps, underglow and camera helpers. No model replacement, scale change or visual-body transform drives collision.
- Road limits come from the road data. Sidewalks are outside that drivable union; there is no separate hidden sidewalk-mesh solver. Parking is connected through the same union and registry. Entrance/bay coordinates were not changed.

## Repair

`RoadSurfaceQuery` queries the **connected union** of the rendered ribbons/caps. Single-capsule containment remains a fast sufficient case. Junction coverage also checks the circle centre, inner ring and a 32-sample outer ring. The outer radius has .52% padding, exceeding the chord sagitta; tolerance is about 5 mm for a 1 m circle. This is a conservative simplified surface query for this district, whose road union contains no sub-car holes, not a general polygon Boolean solver. Collinear compaction and a spatial grid avoid scanning the dense A* node samples for each point.

`CollisionWorld` now uses circle/box radial separation, diagnostic contact categories/normals and swept movement. Intermediate poses are spaced by at most .10 m of translation-plus-rotational travel and .025 rad of yaw. First contact is refined by ten bisections. One swept tangential remainder allows a glancing approach to move along a curb instead of rejecting every component. There is no penetration pushout, bounce or sideways impulse. Movement remains bounded by the requested travel.

The controller advances only to the safe pose, derives wheel roll from actual travel and reduces speed according to motion retained at contact. Tiny contact creep below .25 m/s stops. Delta time is bounded; nonfinite state is recovered to the valid spawn. Building/road collisions remain enabled at all speeds.

## Developer overlay

Open **`http://127.0.0.1:8000/?debug=collision`**, skip the intro, then use **F8** or the panel button to toggle helpers. Normal URLs do not import or create the overlay.

| Colour | Meaning |
|---|---|
| Green | Actual five-circle vehicle envelope |
| Red | Explicit building boxes |
| Orange | Solid prop boxes; no fabricated parking obstacles |
| Blue | Exposed road-union limits |
| Yellow | Sidewalk guide, not a second collision volume |
| Purple | Existing NPC personal-space circles; these do not block the car |
| White | Parking approach graph |

The panel names current contact/category. Helpers use the existing render loop and are disposed with the city. Screenshots: `fixed-junction-debug.png`; compare with `before-junction-block.png`.

## Execution order and validation

Collision geometry/response were repaired first. **Before speed tuning**, 36 existing driving/navigation/store tests and five new collision checks passed, then the actual browser verified spawn forward/reverse, both steering directions, the reproduced junction, parallel road-edge movement, curb/reverse recovery, HQ Auto Drive parking and overlay lifecycle. `restoration.json` records this original-speed stage. Only after it passed was `VehicleTuning.js` introduced.

The subsequent tuning and final tests are recorded in [SUPERCAR_PERFORMANCE_TUNING.md](SUPERCAR_PERFORMANCE_TUNING.md) and [VEHICLE_REGRESSION_TEST_REPORT.md](VEHICLE_REGRESSION_TEST_REPORT.md).

## Changed files

- `src/city/RoadSurfaceQuery.js`, `RoadNetwork.js`: surface union/query cache.
- `src/city/CollisionWorld.js`, `CarController.js`: contact, sweeps, bounded response and finite-state guards.
- `src/city/CollisionDebug.js`, `CityScene.js`: developer helpers, explicit obstacle labels and cleanup.
- `src/city/VehicleTuning.js`, `NavigationConfig.js`, `AutoNavigator.js`: centralized units and separate manual/automatic tuning.
- `src/city/DrivingCamera.js`, `CityHUD.js`: restrained speed framing and real telemetry conversion.
- `tests/vehicle-repair.test.mjs`, `tests/city-simulation.test.mjs`: new regression coverage and updated superseded 35 km/h assertions.
- `scripts/diagnose-vehicle-collision.mjs`, `scripts/verify-vehicle-repair.mjs`, `scripts/browser-harness.mjs`: before/after browser evidence and optional debug URL.
- Three vehicle reports and `README.md`: current behavior, measurements and limits.

Sports-car GLB, city layout, road graph connectivity, destination positions, architecture, billboards, NPC population/behavior and store content remain intact. No deployment or unrelated milestone work.
