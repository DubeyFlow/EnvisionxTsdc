# ENVISION — dense city replacement regression

16 November 2026. Local validation only. Nothing deployed to Netlify or another host.

## Result

**141 automated tests passed; zero failures.** The additional physical-navigation matrix completed **176 trips with zero collision contacts**: spawn→all stores, all 56 store pairs, both ends of all six cross streets→all stores, and both headings on the western diagonal→all stores. Eight distinct source building-cell references and removal of all eight legacy trigger locations are checked.

The actual headless-browser tour completed **all eight** destination selections, physical Auto Drive arrivals, explicit E entry, correct page selection, locked driving while reading, and exact vehicle X/Z/yaw and camera-mode restoration. It also completed three live approaches from the source cross/diagonal streets. Passing through the HQ zone at driving speed did not open a page.

## Commands run

Serve the checkout with node scripts/serve.mjs, then:

~~~text
npm test
node scripts/verify-dense-city.mjs --out=artifacts/dense-city/gameplay
node scripts/verify-dense-lifecycle.mjs
node scripts/verify-phase11.mjs --functional-only --out=artifacts/dense-city/mobile-final
node scripts/verify-dense-visuals.mjs
~~~

Asset geometry can be reproduced with scripts/prepare-cyber-district.mjs; exact CPU road/pavement data with scripts/prepare-dense-ground.mjs. Neither overwrites the supplied master.

## Actual browser coverage

| Area | Observed result / evidence |
|---|---|
| New world and all eight stores | One CyberDistrict, eight SourceFrontage roots, one district GLB request. No old MegaKit/HQ/store GLB requests. [Final captures and resource audit](artifacts/dense-city/visual-performance-results.json). |
| Source composition | One uniform ×8 transform; untouched master SHA-256 checked. [Matching before/after cameras and all eight exteriors](NEW_CITY_INTEGRATION_REPORT.md). Original source lab renders all 1,257,909 triangles and disposes to zero GPU resources. |
| Manual driving | Actual W/S, left/right steering, natural braking, reverse recovery and curb-parallel motion. Actual keyboard acceleration reaches 25/60/100/**120 km/h**. [Recorded acceleration](artifacts/dense-city/gameplay/manual-0-to-120.webm). |
| Collision | Swept stop at a controlled 4 cm QA wall at 120 km/h; bounded curb contact; valid source junctions and branch turns. Building-core proxies are scanned against **every source road surface**, including the diagonal. No city-sized collider. [Driving evidence](artifacts/dense-city/gameplay/final.json). |
| Auto Drive and parking | All eight actual browser arrivals; near-intersection setup/reverse manoeuvres; opposite-heading source-street cases; camera C during Auto Drive; unreachable/blocked route, recalculation and manual cancellation regressions. [176-trip matrix](artifacts/dense-city/route-regression.json). |
| Store state/session | Explicit E, correct page, no movement from W while reading, exact return pose/camera; pages do not reload the district. Passing a store never auto-enters. |
| NPCs | 16 existing actors loaded, existing skins/clips retained, none registered as car collision boxes. Three-minute fixed-step tests check legal pavement, entry corridors, personal spacing, bounded motion and repeated arrivals. |
| Mobile | Actual emulated multi-touch steering/throttle, cancellation, brake/reverse, reset, camera, navigator and Auto Drive cancellation. All eight pages opened by touch and returned to the same car/camera. HUD checks at 320×568, 390×844, 768×1024, 1024×768 and 844×390. [Final functional results](artifacts/dense-city/mobile-final/functional-results.json). |
| Campus/content | Search, floor switching, pinch, zoom and fit; eight responsive pages, keyboard Quick Browse and registration pending/integration rules preserved. No page redesign or invented programme data. |
| Accessibility | **Zero axe WCAG 2 A/AA violations in tested views**; visible controls, keyboard Quick Browse, reduced motion and page mute tested. This is scoped automated coverage, not a full accessibility certification. |
| Introduction | Actual UI replay, skip, complete camera tour, third-person handoff, unchanged car and no repeated district request. [Lifecycle results](artifacts/dense-city/lifecycle-results.json). |
| Slow / missing architecture | A deliberately held district request keeps driving locked after Skip; Quick Browse still opens About. Releasing the request enables the same session. A deliberate 404 makes one attempt, disposes graphics and preserves campus/content access, with no old-building fallback. |
| Failure handling | WebGL unavailable/context loss retains Quick Browse and 2D campus; missing compressed car GLBs retain the authored car without retry loops. Expected failure warnings were induced only in these fixtures. |
| Console and lifecycle | No unexpected console/page errors in normal runs. Store overlays stop the city loop. Final disposal leaves **0 canvases, 0 pending app frames, 0 GPU geometries, 0 GPU textures and 0 city audio nodes**. |

## Performance measurements

Actual browser: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/157.0.0.0 Safari/537.36. GPU reported by WebGL: **ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 6GB Laptop GPU (0x000025AC) Direct3D11 vs_5_0 ps_5_0, D3D11)**.

Each row is a 15-second moving Auto Drive sample after warm-up. The final samples ran sequentially, with no concurrent simulation-test processes. Three.js r170 / GSAP use the installed pinned copies through the QA harness; normal project import-map URLs remain unchanged. The app caps desktop rendering at 60 Hz and coarse-pointer rendering at 30 Hz. FPS below is observed rendering cadence; CPU submission is not GPU timer-query latency.

| Test viewport / conditions | Preset | Mean render FPS | p95 render interval | p95 CPU submission | Max draw calls incl. shadow/effect passes | Source surfaces visible |
|---|---|---:|---:|---:|---:|---:|
| Desktop 1440×900 / DPR1 | high | 59.81 | 21.0 ms | 9.3 ms | 182 | 59/59 |
| Desktop 1440×900 / DPR1 | medium | 59.26 | 20.9 ms | 7.4 ms | 149 | 59/59 |
| Desktop 1440×900 / DPR1 | low | 58.99 | 20.9 ms | 6.0 ms | 115 | 59/59 |
| Touch 390×844 / DPR2 / CPU×4 emulation | high | 24.74 | 48.8 ms | 37.2 ms | 174 | 59/59 |
| Touch 390×844 / DPR2 / CPU×4 emulation | low | 29.78 | 35.0 ms | 18.4 ms | 108 | 59/59 |
| Touch 390×844 / DPR2 / CPU×4 emulation | auto | 29.22 | 41.7 ms | 29.0 ms | 133 | 59/59 |

All **59/59** retained architectural surfaces stayed visible in every profile, including Low. Scene geometry buffers were approximately **17.80 MiB**; estimated texture allocation ranged from **94.35 to 110.35 MiB** in these samples. These are accounting estimates, not a measured total GPU-memory allocation. Current district images are embedded JPEG/PNG; KTX2 capability and RGBA fallback were exercised with the existing codec fixture, not represented as production texture compression.

The 390×844 runs are **desktop GPU plus touch/DPR/CPU-throttle emulation**, not physical phone measurements. Low/Auto approached the 30 Hz cap; High was slower. Physical midrange-phone qualification, longer thermal/soak runs and architecture LOD remain outstanding. No universal 60/30 FPS claim is made.

## Short-run memory stability

Across the repeated-store test after warm-up: DOM nodes **1039→1037**, event listeners **96→96**, post-GC JS heap **18.81→18.81 MiB**. This is a short-run stability check. Both desktop and mobile scene disposal returned the renderer resource counters to zero.

## Remaining limits

- The compact source topology has no outer road loop. Some direction changes use extended low-speed reverse routes; the longest simulated case here was **122.8 seconds** (diagonal-1→tsdc). A multi-point turnaround planner would improve that experience; current routes are physical, cancellable and tested for clearance.
- Source billboard/architectural textures are 1024-pixel atlases and visibly soft close up. Source advertising is retained. ENVISION poster artwork is still explicitly temporary. Thin project-authored entrance fittings identify eight different source architectural cells; no new explorable 3D interiors were added.
- Actual TSDC plans/scans, official current programme, verified media and a live registration endpoint remain pending as before this task. The fictional TSDC exterior and demonstration campus plans are not presented as accurate college geometry.
- The in-app browser bridge was unavailable in this session. All reported browser work used an isolated headless Brave profile against localhost, with real Three.js rendering and real keyboard/touch events. No personal browser profile or Netlify deployment was used.

Screenshots and source assignments: [complete integration report](NEW_CITY_INTEGRATION_REPORT.md). Recovery checkpoint before this correction: **70ffbdd**; earlier original-asset inspection checkpoint: **39c42d9**.
