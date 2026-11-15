# Vehicle regression — collision repair and 120 km/h upgrade

15 November 2026. All six focused repair stages completed. No deployment. Previous E1/E2 report is retained in `artifacts/phase12-supercar/VEHICLE_REGRESSION_E1_E2.md` and checkpoint **fa85a3f**.

## Test results

| Run | Actual result |
|---|---|
| Pre-fix browser diagnosis | Reproduced a false junction collision: footprint covered by road union, `valid=false`, W produced no movement |
| Original-speed restoration, before tuning | 36 existing +5 new CPU checks passed; 5 browser groups passed before any speed setting changed |
| Final `npm test` | **137 passed /0 failed**, about 11.8 seconds |
| `node --check`, src/scripts/tests | **164 JavaScript files passed** |
| `git diff --check` | Passed; only Git LF/CRLF notices |
| `node scripts/verify-vehicle-repair.mjs` | **16 final browser groups passed**, including real manual driving and all eight real-time Auto Drive arrivals |
| Existing `verify-phase11.mjs --functional-only` | **14 groups passed**, desktop/mobile content and lifecycle |
| Accessibility | **10 axe audits, 0 WCAG A/AA violations** |
| Console | **0 unexpected errors or warnings** in the final vehicle and functional browser runs |

## Browser environment

Isolated headless Brave/Chromium 157, Windows, ANGLE Direct3D11 on an NVIDIA GeForce RTX 3050 6 GB Laptop GPU. The in-app browser connection was attempted and unavailable; the established localhost harness was used. No personal browser profile or deployment. Pinned Three.js/GSAP were served from installed copies; live CDN availability is not certified.

## Actual manual driving

These were real browser keyboard inputs controlling the production vehicle; manual driving is not inferred only from pathfinding or unit tests.

- W forward and S reverse from spawn; A and D steering.
- The formerly blocked junction pose now moves freely. Parallel driving close to the sidewalk stays valid.
- Curb contact remains bounded and permits reverse recovery. No launching/flipping was observed; visual Y stays .025 m and body X/Z roll remain zero.
- W from **standstill at X=−76, Z=0, yaw=π/2** accelerates along the existing connected cross street through 25/60/100/**120 km/h**. No extended test road, position animation or disabled collision was used for this run.
- Final actual speed **33.333333 m/s**, HUD **120**, FOV about **54°**, no collision. Speed samples/screenshots use actual controller telemetry.
- Braking from independent starting momenta at 25/60/120 km/h stops without collision or instant reverse. The initial momenta are test setup, not a claim that each braking run began from rest.
- Full steering in both directions at 120 km/h stays finite and bounded on the actual street. Unit tests additionally enforce the 8 m/s² lateral cap and bounded heading changes over sustained steering.
- A temporary **4 cm QA wall** registered as a solid building obstacle stops the high-speed car at X≈−2.370 m. It is removed after the test; no QA obstacle is shipped in the city.
- C switches to the validated hood-level fallback; first-person driving is captured. There is no fabricated cockpit. Existing camera obstruction and switching tests pass.

Measured browser stopping distances match fixed-step calibration:

| Starting speed | Stop distance, excluding reaction time |
|---|---|
| 25 km/h | 3.62 m |
| 60 km/h | 16.85 m |
| 120 km/h | 52.70 m |

The full acceleration run is recorded in [manual-0-to-120.webm](artifacts/vehicle-repair/manual-0-to-120.webm). It records the live Three.js canvas through a 2D copy for browser compatibility. It is motion evidence, not an FPS benchmark.

## Eight-destination browser tour

The final run uses M and the destination selection panel, waits for real-time vehicle arrival, requires explicit E to enter, tests that W cannot drive while reading, exits and checks exact X/Z/yaw and camera-mode restoration. Each route departs from the preceding destination; pages never open automatically.

| Destination | Drive/park | Explicit page entry | Exact return |
|---|---|---|---|
| ENVISION HQ | Pass | About | Pass |
| Event Arena | Pass | Events | Pass |
| Registration Hub | Pass | Registration | Pass |
| Campus Navigation Center | Pass | Campus Map | Pass |
| Schedule Station | Pass | Schedule | Pass |
| Media Garage | Pass | Gallery | Pass |
| Game Arcade | Pass | Games | Pass |
| TSDC Building | Pass | College | Pass |

Auto Drive retains a 4.6 m/s cruise cap (16.56 km/h), 1.5 m/s turns and the existing parking controller. Separate CPU route matrices test eight starts per destination, all 56 ordered store-to-store trips, blocked/unreachable routes, replanning and manual interruption using the corrected collisions. These CPU matrices are additional simulation coverage, distinct from the eight actual browser arrivals.

The actual browser has sixteen loaded NPCs, eleven vehicle obstacle boxes and **zero NPC-registered vehicle obstacles**. Existing NPC movement/waiting regression tests pass. There is no new anticipatory awareness, traffic or NPC behavior system.

## Mobile, content and lifecycle

The existing functional browser suite passed two-finger steering/throttle, brake/reverse, touch cancellation, reset, camera switching, destination selection/cancellation, all eight responsive store pages, saved pose/camera, Quick Browse, campus search/floor switch/pinch/fit, mute and reduced-motion intro replay. Critical control bounds passed at 320×568, 390×844, 768×1024, 1024×768 and 844×390.

Missing both car downloads retains a drivable authored fallback. KTX2 normal/fallback transcode paths, initial WebGL failure and live context loss passed. No extra render loop was introduced. Desktop, mobile and debug cleanup returned: loop stopped, 0 pending callbacks, 0 city canvases, 0 GPU geometry/texture ledger entries and 0 city audio nodes.

Short repeated-page checks: 96 listeners remained constant; repeated HQ visits changed JS heap from 20,688,820 to 20,693,228 bytes and DOM nodes stayed at 1,037. This is bounded short-run evidence, not a long-session leak certification. Graphics FPS targets were not profiled or claimed in this focused repair.

## Evidence and reproduction

- `artifacts/vehicle-repair/before-diagnosis.json`, `before-junction-block.png`: original failure.
- `restoration.json`, `collision-stage-tests.txt`: collision restoration at original speed.
- `final.json`: 16 final groups, telemetry, all eight arrivals/returns and cleanup.
- `manual-25kmh.png`, `manual-60kmh.png`, `manual-100kmh.png`, **`manual-120kmh.png`**, `hood-driving.png`: actual driving captures.
- `fixed-junction-debug.png`, `debug-overlay.png`: collision helper views.
- `parked-*.png`: eight actual arrivals and entry prompts.
- `debug-and-video.json`: overlay isolation/revision/disposal and recording playback checks.
- `calibration.json`, `unit-tests.txt`, `regression/functional-results.json`: tuning and complete test evidence.

Serve the project with `node scripts/serve.mjs`. Run `npm test`, then `node scripts/verify-vehicle-repair.mjs`, then `node scripts/verify-phase11.mjs --functional-only --out=artifacts/vehicle-repair/regression`. Run browser suites in isolation. `--collision-only` uses the currently checked-out controller settings; the saved restoration report is the historical pre-tuning run. The diagnostic script similarly records the current checkout; use fa85a3f to reproduce the original implementation.

Early test iterations were corrected: fixed wall-clock waits could expire during shader compilation, a junction test held W long enough to reach the legitimate opposite curb after acceleration increased, and old 35 km/h/brake-duration assertions needed updating. Final successful results supersede those test-fixture failures.

## Remaining limits

Physical phones/tablets, Safari/WebKit, thermal behavior and prolonged sessions remain unqualified. 120 km/h needs substantial braking distance and is unsuitable for this city's tight corners. Real curbs/buildings still stop the car. Junction disk coverage is a conservative sampled union query, not general-purpose mesh physics. The model still uses a hood-view fallback, dark source paint and the existing synthesized engine sound. Official registration-service/event data remains pending; no backend success or event details were invented. No city, architecture, NPC, billboard or website redesign was performed.
