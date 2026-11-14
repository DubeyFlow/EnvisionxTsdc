# Phase 11 — Mobile and performance engineering

Completed locally on 14 November 2026. No deployment. The existing playable city remains the homepage; the road graph, fixed-step vehicle controller, destination registry and content truth rules remain in place.

## Delivered

- Phone/tablet HUD regions with safe-area spacing, 48px minimum tested action targets, separate steering/pedals, camera/reset, destination selection/cancellation and stopped-store entry. Enter prompts collapse the mini-map and subordinate speed/status details rather than covering controls. Held pointers release on viewport changes, cancellation, blur and overlay entry.
- Responsive, scrollable store pages retain sticky Exit Store and now expose mute while reading. Primary form and search inputs use 16px text; focus outlines, native Enter activation, Quick Browse and an announced stopped-store prompt remain available. Critical page text stays opaque during its short optional GSAP movement.
- **? → Graphics & accessibility** supplies saved Automatic/Low/Medium/High presets and a Reduce motion choice, while respecting the device preference. Motion changes propagate to the intro, car/camera and campus viewport. Sound remains explicitly initiated and optional.
- Automatic pixel ratio uses sustained frame pressure and conservative hysteresis; presets scale shadow resolution/update rate, label resolution, anisotropy and distant detail. Rendering is capped at 60/s for fine-pointer and 30/s for coarse-pointer devices, independently of fixed 60 Hz vehicle simulation/input. These ceilings are not FPS guarantees.
- 817 repeated scenery instances share geometry: 32 tree crowns and 785 background window panes. Twelve background LODs drop distant detail with hysteresis. Static batching retains instance/LOD/animated rig boundaries. Thin glazing/trim no longer add unnecessary shadow-caster passes.
- The actual runtime car is Meshopt-compressed from **1,241,800 to 158,344 bytes: 87.25% smaller**. Required rig nodes remain, and precise CPU bounds agree within 2 mm after quantized attributes are expanded for batching. A failed optimized load retains the original driveable authored mesh without retry loops.
- Local licensed Meshopt/Basis codecs and GPU-aware KTX2 loading are configured. Actual compressed decoding, GPU upload/disposal and an intentionally forced RGBA fallback are tested. Current generated city tiles/live labels remain uncompressed; this phase does not claim a nonexistent compressed material library.
- Dedicated page modules load on store entry. Future supplied interiors can use verified, aligned, abortable asset scopes sharing the city codecs, with deduplication and disposal on exit. No real interior model has been supplied, so no actual TSDC interior/viewer is represented as finished.
- Store pages stop the city callback; utility dialogs suspend it. Entry, return and replay resume the same callback/renderer. Blur/hiding stops work and audio. Context loss disposes graphics and keeps accessible content available through Quick Browse. Swapped fallback geometry, instances, shadow targets, textures, workers and scoped resources have explicit ownership/disposal.

The browser checks found and resolved two lifecycle/accessibility bugs: asynchronous dialog closing could strand an animated entry/replay, and the gameplay Enter shortcut consumed native activation on focused links/buttons. Tablet breakpoint overlap and tiny tablet action targets were also corrected.

## Actual verification

**103/103 automated tests pass.** The original navigation/vehicle/store/content/campus regressions remain, including the road-start and store-to-store route matrices, three arcade games, registration failure safeguards and repeated returns. Added checks cover adaptive quality, render cadence/raw visible stalls, compressed rig/bounds/batching, instancing/LOD, resource scopes, preferences, native keyboard activation, multiple pointers and live reduced motion. The existing CPU scene/541-sample intro check passes. All 106 project JavaScript/MJS files pass syntax checks.

The final isolated browser run completed **20 checks**, six profiles, ten WCAG 2 A/AA axe audits with **zero reported violations**, and zero unexpected console errors/warnings. It uses a temporary headless Brave profile and locally fulfilled copies of the exact pinned CDN dependencies. The in-app browser connection was unavailable. This is not a claim about live-CDN resilience or complete WCAG conformance.

Tested in the actual browser:

- Desktop acceleration/braking and both cameras; actual Auto Drive to HQ parks and offers entry without opening a page.
- Emulated simultaneous touch steering/acceleration, pointer cancellation, braking/reverse, reset, camera switching, destination selection and Auto Drive cancellation.
- No clipped/small/overlapping tested HUD actions at **320×568, 390×844, 768×1024, 1024×768 and 844×390**, plus the active Auto Drive HUD. Real notches/home indicators/keyboards still need device checks.
- All eight store pages: correct content, no horizontal page overflow, visible 48px Exit Store, frozen city loop, identical saved car-state JSON and preserved alternating camera modes. These visits use controlled valid parking poses; they are not described as eight manually driven browser trips. The simulation tests supply the full route matrix.
- Campus search, floor switching, actual emulated pinch, zoom and fit; demonstration accuracy labels remain. Current registration/programme/media pending states remain truthful.
- Keyboard Quick Browse, page mute with no city RAF, explicit reduced motion, full nine-second mobile intro/cockpit handoff and skipping during the street shot.
- Live WebGL context loss and startup WebGL failure preserve content/2D campus access. Intentional optimized-GLB 404 retains a moving source car, with one failed request and no uncaught exception.
- Desktop and mobile teardown report **zero pending city frames, canvases, city audio nodes and renderer-tracked geometry/textures**. One optimized-car request occurs during the normal mobile session.

## Measured frame and resource results

Host: Windows headless Chromium 157 through Brave, ANGLE Direct3D11, **NVIDIA GeForce RTX 3050 6GB Laptop GPU**. Touch emulation uses that same GPU, DPR2 and an explicit 4× CPU slowdown; it is not a midrange phone.

Each preset repeats the same Auto Drive route start after a 1.5-second warm-up, then measures 15 seconds. Desktop records 900 rendered intervals per profile; touch records 450. P95 uses the bounded recent window; long visible stalls are retained, not hidden by the simulation delta clamp. Heavy tests were not run alongside these profiles.

| Configuration | Preset / final level | DPR | Mean rendered FPS | P95 rendered interval | P95 JS render-submit time | Peak draws including shadows |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1440×900 | High | 1 | 60.01 | 20.9 ms | 3.3 ms | 216 |
| Desktop 1440×900 | Medium | 1 | 60.01 | 20.9 ms | 3.0 ms | 216 |
| Desktop 1440×900 | Low | 1 | 60.01 | 20.9 ms | 2.4 ms | 102 |
| Touch emulation 390×844 / 4× CPU | High | 1.75 | 30.00 | 34.9 ms | 5.9 ms | 189 |
| Touch emulation 390×844 / 4× CPU | Low | 1 | 30.00 | 34.9 ms | 4.7 ms | 75 |
| Touch emulation 390×844 / 4× CPU | Automatic / Medium | 1.25 | 30.00 | 34.9 ms | 5.3 ms | 189 |

No frame above 100 ms was recorded in those measured windows. These are short warm-run measurements, not sustained target certification. In particular, **the desktop 20.9 ms P95 does not satisfy the creative specification's ≤20 ms gate**. Actual phones, tablet GPU performance, Safari, cold loads, heat/battery behaviour and three-minute P95 runs remain unqualified. The slight mean above 60 reflects interval/timestamp sampling around the cap.

The scene texture estimate is **68.50 MiB on High versus 23.50 MiB on Medium/Low**, about 65.7% lower. Owned scene geometry buffers total about 4.16 MiB. These are calculated resource estimates, not measured total VRAM; driver allocations and shadow/depth targets are additional. Shadow-inclusive Phase 11 draw counts must not be compared directly with the previous phase's main-pass-only snapshot.

The normal KTX2 fixture decoded to a supported compressed target with 349,552 mip bytes; disabling compressed capabilities deliberately produced a 1,398,100-byte RGBA fallback. Both GPU uploads returned to the prior texture count on disposal. The fixture is test-only and attributed separately.

Automatic needed no downshift in the short emulated workload. A separate controlled-timing probe verified the complete callback to the real renderer: DPR **1.25 → 1.0**, then restored Automatic. That synthetic probe is recorded separately and is not benchmark data.

After garbage collection, first visits across all eight pages changed the main V8 heap from **10.39 to 12.47 MiB**, including first-use modules, audit caches and the current view. Warm repeated visits to the same store changed **12.50 to 12.54 MiB** (36,736 bytes); DOM nodes stayed at 1,042 and event listeners at 93. This bounded check does not prove absence of every long-session leak or measure worker/driver memory.

## Evidence and reproduction

- [Machine-readable complete results](artifacts/phase11/results.json)
- [Full mobile intro and skip result](artifacts/phase11/intro-results.json)
- [Controlled DPR adaptation result](artifacts/phase11/adaptive-results.json)
- [Phone HUD](artifacts/phase11/hud-390x844.png), [tablet portrait](artifacts/phase11/hud-768x1024.png), [landscape](artifacts/phase11/hud-844x390.png)
- [Campus page](artifacts/phase11/page-campus.png); `page-{store}.png` records all eight pages.
- [Performance guide and commands](PERFORMANCE_GUIDE.md)

Run `npm test`, `npm run test:geometry`, then the localhost server and `npm run test:browser`. The focused `scripts/check-menu-lifecycle.mjs --intro` and `--adaptive` checks cover the cinematic and renderer-pressure paths. The older visual harness remains compatible with the optimized car; its Phase 10 evidence remains historical.

## Files changed

New runtime: `src/city/PerformanceManager.js`, `MotionPreference.js`, `ExperienceSettings.js`, `StaticBatch.js`, `mobile-performance.css`.

Updated runtime: root `index.html`; `src/city/CityApp.js`, `CityScene.js`, `AssetRegistry.js`, `Materials.js`, `Geometry.js`, `EnvironmentArt.js`, `FieldCar.js`, `InputManager.js`, `CityHUD.js`, `DestinationManager.js`, `StoreViews.js`, `main.js`, `intro/IntroDirector.js`, `intro/IntroAudio.js`, `content/PageMotion.js`; `src/campus/map/MapViewport.js`.

Assets: optimized car/optimization metadata, `assets/vendor/` codecs/licences/source record, and the separately attributed test KTX2 fixture. Original car and all existing content/assets remain.

Production/QA: `scripts/optimize-field-car.mjs`, `prepare-codecs.mjs`, `prepare-ktx-fixture.mjs`, `browser-harness.mjs`, `verify-performance-browser.mjs`, `verify-phase11.mjs`, `check-menu-lifecycle.mjs`; updated `serve.mjs`, `verify-visual-browser.mjs`; `tests/performance.test.mjs`, `tests/intro.test.mjs`; package/lock development dependencies and QA scripts. Documentation: README, asset manifest, car source record, performance guide and this report.

## Remaining qualification

Use named physical iOS/Android phones and tablets, an interactive desktop browser and assistive technology to check safe areas, virtual keyboards, touch latency, screen readers, zoom, cold/slow network conditions, long sessions and thermal behaviour. Run the specified sustained performance tours before claiming the final FPS gates.

Final landmark art, production material atlases/KTX2 sets, engine recordings/music, real TSDC plans/scans/interiors and current official programme/registration/media are still pending. Current source geometry remains development art. New production assets require their own budgets, licences and reprofile; this phase does not convert those missing assets into completed work. No deployment was performed.
