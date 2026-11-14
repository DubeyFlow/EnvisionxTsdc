# Phase 6 — Intelligent Auto Drive

Implemented locally on 13 November 2026. No deployment. The existing 3D city remains the homepage, with the same persistent renderer, vehicle, cameras, destination registry and full-screen store pages.

## Visitor behaviour

Press M or select **Find a store** to open the destination navigator. All eight destinations show their building and section names. Auto Drive calculates a road route from the current vehicle pose, displays the destination, remaining distance and route, and drives the existing car using its ordinary steering, throttle, braking and collision controller.

The car slows for junctions and the final approach, parks in the store's configured bay, and offers **E / Enter Store**. Arrival never invokes store entry. The visitor can enter, select another destination, or keep driving. Store entry/return still preserves the same car and camera session.

WASD/arrows, either pedal, or touch steering/pedals interrupt Auto Drive immediately. Escape and the visible **Cancel Auto Drive** button cancel the route. Cancellation preserves position and velocity so the ordinary vehicle controller can coast or accept manual input. C and the camera button continue switching chase/cockpit modes without cancelling navigation. Utility dialogs, hidden tabs, loss of focus and store transitions retain the existing pause/input-cleanup behaviour.

## Routing and control

- `RoadNetwork.js` retains the shared connected, bidirectional road/driveway graph. A* uses Euclidean distance as its heuristic, respects initial heading and the parking approach direction, and excludes closed or unsafe edges.
- `CollisionWorld.js` supplies the same three-circle vehicle footprint used by manual driving. Navigation checks graph edges every 0.75 m with 0.05 m extra clearance. Its proxy revision changes when a box is added or removed; callers should use `addBox`/`removeBox` rather than modifying `boxes` directly.
- `NavigationPath.js` simplifies collinear nodes and rounds junctions with quadratic fillets. It reduces the trim until the rounded samples fit the road and collision proxies. It resamples the route for pure-pursuit steering. Art/model replacement does not change route or interaction logic.
- `AutoNavigator.js` projects onto nearby route segments with monotonic progress. Arc-length lookahead prevents jumping ahead to a different crossing. It anticipates turns, follows speed targets with bounded acceleration/braking and reserves braking capacity for the parking approach.
- Parking is reported only after the physical controller reaches the configured distance, speed and heading tolerances. Navigation never assigns vehicle coordinates or orientation. The app clears the remaining tiny velocity on arrival using its existing stop method; this does not relocate the car.
- A road/proxy revision, excessive deviation, blocked movement or lack of progress requests recalculation. Repeated failed recovery is bounded and returns a readable error. Successful travel resets the consecutive-retry budget. Unsafe starts, invalid destinations and disconnected routes fail without moving the car or opening a page.
- Edge clearance is cached per graph/proxy revision; planning does not load assets or create animation loops. All movement remains in the existing fixed 60 Hz simulation.

The road graph remains the current district's centreline model. It does not introduce traffic, lane simulation or autonomous three-point turns. If the car cannot safely connect in its current orientation, the visitor receives a recovery message and can reposition manually, reset, choose another destination or use Quick Browse.

## Tuning

`src/city/NavigationConfig.js` exposes all navigation tuning in metres, seconds and radians:

| Setting | Default |
| --- | --- |
| Cruise speed | 4.6 m/s (about 16.6 km/h) |
| Tight-turn target | 1.5 m/s |
| Maximum commanded acceleration / braking | 1.5 / 2.4 m/s² |
| Lookahead | 2–4.5 m, speed dependent |
| Rounded corner trim / waypoint spacing | Up to 4.5 m / 0.65 m |
| Parking position / speed / heading tolerance | 0.32 m / 0.045 m/s / 0.30 rad |
| Parking braking reserve | 0.45 of commanded deceleration for approach planning |
| Deviation / blocked / stall thresholds | 3 m / 1.5 s / 7 s |
| Consecutive recovery attempts | 3 |

The navigator constructor accepts tuning overrides for controlled testing. Manual driving's existing city speed limit and physics remain unchanged.

## Files

| File | Change |
| --- | --- |
| `src/city/NavigationConfig.js` | New navigation tuning module |
| `src/city/NavigationPath.js` | New collision-checked route smoothing/resampling |
| `src/city/AutoNavigator.js` | Clearance-aware planning, projection/following, speed control, parking, cancellation and recovery |
| `src/city/RoadNetwork.js` | A* edge eligibility and revisioned edge closures |
| `src/city/CollisionWorld.js` | Revisioned proxy addition/removal |
| `src/city/CityApp.js` | Shared collision world injection, specific route errors, manual override and coasting cancellation |
| `src/city/CityHUD.js` | Remaining distance, route/parking status and destination bay marker |
| `src/city/DestinationManager.js` | Section labels and distinct accessible destination action names |
| `index.html`, `src/city/city.css` | Readable route status, including compact mobile layout |
| `tests/auto-navigation.test.mjs` | 11 new simulation/input/HUD checks |
| `tests/phase5-stores.test.mjs` | Existing route matrix now passes the actual building collision world to navigation |
| `README.md`, `PHASE6_REPORT.md` | Current controls, engineering and verification record |

## Verification actually completed

`node --test tests/*.test.mjs`: **44 tests passed, zero failed**.

The new navigation suite drives all eight stores from eight road starts/directions, including lateral offsets and an already moving car: **64 trips**. Every simulated step checks a valid footprint, no collision, no coordinate jump, bounded heading change and the configured acceleration. Each trip checks speed/braking limits, no parking overshoot on the final approach, final position within 0.32 m, speed at most 0.045 m/s and heading within 0.30 rad. A stricter overshoot check exposed late braking during development; the braking reserve fixes that regression.

The existing **64-trip** arrival/store-to-store matrix also passes with building proxies, plus a continuous eight-store tour preserving alternating camera modes and requiring explicit entry on every visit.

Additional checks cover:

- An obstructed cross street: A* takes the outer loop and the car completes the trip without contacting the obstruction.
- A newly added obstacle during an active route: proxy cache invalidates, the route recalculates, and the trip completes.
- A graph edge closed during an active route: graph revision triggers a different successful route.
- Disconnected parking nodes, invalid/non-finite destinations and unsafe starts: readable rejection, unchanged vehicle state.
- Already parked selections: immediate completion without moving or opening content.
- Manual pedals/steering: route cancellation without changing car position or speed.
- Chase/cockpit switching repeatedly during an actual simulated trip: finite camera transforms/FOV, unaffected car and route.
- Touch steering through the real InputManager: override, release on lost capture and rejection while controls are disabled.
- Real CityHUD drawing against a canvas test double: destination, route, remaining distance, parking status and cancel visibility.
- Stalled vehicle: bounded recovery, then a readable failure rather than an infinite retry.
- Existing fixed-timestep, vehicle, collision, keyboard/form focus, camera, resource disposal, store entry/return and single-loop regressions.

All **58 JavaScript files** under `src`, `scripts` and `tests` passed `node --check`.

HTTP smoke checks against the existing static server returned **200** for the root city and the new configuration/path modules and updated navigator. The served root contains the new route HUD. Local socket access required running the server/check outside the restricted socket sandbox; the server binds only to `127.0.0.1`.

## Browser sign-off still required

No live browser playtest or measured frame rate is claimed. The supported in-app browser connection failed to initialise. The Windows browser fallback then stopped because it could not reliably determine the active browser URL; no further computer-use input was attempted.

Before visual release, verify in a real desktop and mobile browser: M/Find a store and selection, route visibility at both map sizes, E/touch entry after parking, Escape/cancel/manual interruption, camera switches during turns, dialog/form focus, touch capture, rendered motion comfort and performance. The automated touch/HUD checks do not establish rendered layout or device usability.

All architecture and car art remain the previously declared replaceable graybox. No new models, textures or external art were downloaded, and no accurate college buildings, rooms or event data were invented. Phase 6 stops here; no later milestone or deployment was started.
