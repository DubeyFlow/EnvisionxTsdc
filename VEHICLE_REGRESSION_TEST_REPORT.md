# Vehicle regression — E1/E2

15 November 2026. Final integration runs passed. These are E1/E2 verification checks; the E4 performance/optimization campaign has not started.

## Automated checks

| Run | Actual result |
|---|---|
| `npm test` | **129 passed, 0 failed**, about 54 s; saved in `artifacts/phase12-supercar/unit-tests.txt` |
| JS syntax (`node --check`, src/scripts/tests) | **158 files passed** |
| `git diff --check` | Passed; Git emits only existing LF/CRLF conversion notices |
| `node scripts/verify-supercar.mjs` | **8 integration checks passed**, no console errors or warnings |
| `node scripts/verify-phase11.mjs --functional-only --out=artifacts/phase12-supercar/regression` | **14 checks passed**, no console errors or warnings; 10 axe audits, **0 WCAG A/AA violations** |

Existing CPU tests exercised all eight destinations from eight road starts/directions, all 56 ordered store-to-store trips, rerouting, blocked/unreachable paths, parking without teleporting, manual interruption, camera switching and state-machine return. These ran against the new shared vehicle footprint. These route matrices are simulation tests, not claims of 64 browser-driven recordings.

New asset tests decode the actual Meshopt derivative, check source/output hashes and licence metadata, confirm all 11,424 triangles and four unchanged texture images, validate normal/tangent orthogonality, and test every model vertex against the collision proxy at full steering lock and multiple wheel roll angles.

## Actual browser interactions

Testing used isolated headless Brave/Chromium **157**, Windows, ANGLE Direct3D11 on **NVIDIA RTX 3050 6 GB Laptop GPU**. No personal browser profile. The in-app browser connection was attempted but unavailable, so the existing localhost harness was used. Pinned Three.js/GSAP dependencies were served from installed copies for deterministic offline testing; live CDN availability is not certified by this run.

| Behavior | Evidence/result |
|---|---|
| Primary supplied car and textures | `supercar.glb`, correct body/wheel nodes, 1024px maps, shader compilation; no errors |
| Forward, steer, brake, reverse | Actual W/A/S input, changing wheel roll, front-only steering, brake uniform and reverse lamp response |
| Cameras | Chase and C-switched hood view render; first-person remains active through an Auto Drive trip |
| Auto Drive and parking | Browser trip from spawn physically arrives at HQ, speed 0, bay error ≈0.185 m; page stays closed until explicit E |
| Store entry/return | E opens HQ; W cannot drive while reading; exit restores exact X/Z/yaw and camera mode |
| Eight sections | Existing browser suite enters/returns from all eight stores on an emulated touch viewport, preserving pose and alternating camera modes |
| Mobile controls | Two-finger steer/throttle, cancellation, brake/reverse, reset, camera, destination selection and cancel passed in emulation |
| Campus and essential content | Search, floor switch, pinch, fit, Quick Browse, page scroll/exit, mute and reduced-motion replay passed |
| Responsive layout | 320×568, 390×844, 768×1024, 1024×768, 844×390; tested critical touch-control rectangles have no clipping/overlap |
| NPC compatibility | Existing occupied-path guard waits with 0 m travel while blocked, resumes after clearance; no advanced awareness claimed |
| Loading/failure | One primary-car request per session; forced 404s for both supplied and optimized fallback cars retain drivable authored geometry without uncaught errors |
| Renderer lifecycle | Desktop/mobile cleanup: loop stopped, 0 pending callbacks, 0 city canvases, 0 GPU geometry/texture ledger entries, 0 city audio nodes |
| WebGL failure | Initial failure and context loss retain Quick Browse and the 2D campus tools |

The model tests cover visible-body containment; the browser suite verifies gameplay and road/parking behavior. No expensive mesh-level contact physics was added.

## Captures

All below are actual localhost browser renders under the existing night lighting:

- [Front three-quarter](artifacts/phase12-supercar/front-three-quarter.png)
- [Rear three-quarter](artifacts/phase12-supercar/rear-three-quarter.png)
- [Night headlights on the road](artifacts/phase12-supercar/headlights-night.png)
- [Red brake lamps](artifacts/phase12-supercar/brake-lamps.png)
- [Third-person driving](artifacts/phase12-supercar/chase-driving.png)
- [First-person hood fallback](artifacts/phase12-supercar/first-person-hood.png)
- [Parked HQ with explicit entry prompt](artifacts/phase12-supercar/parked-hq.png)
- [Actual wheel motion/steering recording](artifacts/phase12-supercar/actual-wheel-motion.webm)

The clip records the live renderer through a 2D canvas copy; no fabricated wheel animation or postproduction. Decoding verified 1440×900 nonblank frames and changing imagery. `recording-decoder.json` and `recording-frame-*.png` contain playback evidence. Headless capture has irregular frame delivery; it is motion evidence, not an FPS benchmark. Debugging corrected capture/test fixtures: the default Playwright encoder was unavailable, direct WebGL capture initially produced an empty clip, and braking/navigation assertions needed independent starting poses after the recording. Final successful evidence supersedes those attempts.

## Limited performance observation

Five-second **parked HQ** sample, desktop 1440×900, Auto/High, DPR1, 2048px city shadow map; NPC system active. From `artifacts/phase12-supercar/results.json`:

| Measurement | Observed |
|---|---|
| Duration | 5,005 ms |
| Render intervals | 300 |
| Mean render cadence | **60.01 FPS** |
| Median / p95 render interval | **14 / 21 ms** |
| RAF stalls >100 ms | 0 |
| Last observed render submission time | 4.1 ms, CPU-side; not GPU execution time |
| Last frame, including shadows | 151 draw calls / 203,638 triangles, entire scene |
| Scene resource estimate | 31,862,124 geometry-buffer bytes; 103,131,819 texture bytes, estimates rather than measured GPU allocation |

This short parked sample on a laptop GPU does **not** establish sustained driving performance, a source/optimized-car speedup, mobile 30 FPS, thermal stability or all-device targets. E4 comparison/profiling remains deferred.

Browser resource observations: across all eight pages JS heap went from 19,561,012 to 20,605,860 bytes after loading page modules. Repeated HQ visits went from 20,973,784 to 20,737,704 bytes; event listeners stayed at 96. No growth trend was observed in this short repeat test; this is not a prolonged leak certification.

## Untested or remaining

Physical Android/iOS controls, Safari/WebKit, real phones/tablets, prolonged GPU/thermal behavior, wall-clock all-destination browser tours and external CDN availability still require testing. No authentic cockpit, engine recording, Ackermann/suspension rig or shadow-casting headlight occlusion is present. The source black finish remains difficult to read from some unlit angles. Broader chase/body-motion/driving polish is E3. No deployment, E3 or E4 work was performed.

Machine-readable results: `artifacts/phase12-supercar/results.json`, `regression/functional-results.json` and `recording-decoder.json`.
