# Phase 12 — milestones A and B integration report

14 November 2026. **A completed; B's selected conversion/asset-lab validation completed with the limitations below. Stopped before C for approval. No deployment or live Netlify changes.** The city is still the existing working homepage; this delivery does not claim the cyberpunk city, NPC population, replacement car rig, traffic or new page art is implemented.

## Deliverables and decisions

- Verified recoverable local Git checkpoint `88b71cb10eddc5670338603b7ccec85a0ac1aeaf`, independent bundle and successful test restore. Recovery hashes/commands are in NEON_REBELLION_MASTERPLAN.md.
- Found all four requested asset groups locally. Matched three building glTF/BIN exports to the downloaded Standard MegaKit; resolved all 19 missing image dependencies from that same folder. No substitute assets downloaded.
- Converted only one complete Punk-style man and woman, retaining five real clips each. Kept all 24 source clip records in the audit; did not load a master wardrobe into the viewer or production city.
- Verified MegaKit's included CC0 licence and official Men/Women CC0 pages; local character structure corroborates the user's identified packs. Car's embedded exact source/author/licence matches the supplied Sketchfab candidate, supported by the original indexed model listing. Its attribution is visible in the lab and documented beside the derivative. See ASSET_INVENTORY.md and SOURCE.md for evidence/verification limits.
- Built six self-contained Meshopt GLBs, original source snapshots and repeatable selection/conversion tools. The car remains validation-only, not a production replacement.
- Added `asset-validation.html`: model selector, neutral/night lighting comparison, real clip selection/play/pause, skeleton/bounds, orbit/pan/zoom/fit, source links, source dimensions, explicit 4.2 m car preview and live resource/timing metrics. It uses one renderer/FrameLoop on its own tool page; it does not bootstrap another city.

## Actual model measurements

These are the decoded GLB bounds, not invented real-world surveys. Character bounds are the exported rest/start pose, so exact extent varies during animation. Building origins are offset and must be aligned deliberately in C.

| Candidate | XYZ size | Triangles | GLB bytes | Approx. GPU image estimate |
| --- | --- | ---: | ---: | ---: |
| Small building | 12.460 × 17.026 × 14.536 m | 18,344 | 4,018,684 | 25.33 MiB |
| Medium building | 15.055 × 25.009 × 13.056 m | 25,612 | 3,442,648 | 20.00 MiB |
| Large building | 20.644 × 28.000 × 16.644 m | 45,122 | 4,409,284 | 24.00 MiB |
| Punk man | 0.607 × 1.936 × 0.643 m | 5,500 | 417,484 | No image maps |
| Punk woman | 0.519 × 1.926 × 0.602 m | 5,956 | 427,900 | No image maps |
| Car, stored scale | 222.601 × 140.532 × 540.534 units | 11,424 | 2,072,628 | 21.33 MiB |

At explicit 4.2 m preview length, the car is ~1.730 m wide / 1.092 m high. This is compatible with exploring a fit to the current road envelope, but not a validated final collider/pivot rig. Original car was 2,491,076 bytes; candidate is ~16.8% smaller. Source textures/materials remain, including emission strength 10. Wheel hierarchy, axle pivots and true cockpit are absent/unverified. **Replacement is feasible after rig preparation, not a drop-in replacement now.**

Texture estimates count decoded image dimensions × 4 bytes × mip overhead; skeleton palettes, environment targets and driver allocations are additional. Building images are deliberately 512px validation derivatives. They are neither final close-view 1K deliveries nor KTX2 textures. Multiple GLBs embed repeated images; production needs shared material/texture ownership or atlas delivery before promoting all buildings together.

## Actual animation results

Each converted character contains Walk (1.3333 s), Idle (1.6667 s), Idle_Neutral (1.6667 s), Interact (1.2667 s), Wave (1.6667 s), four modular meshes and 62 shared joint objects. Both source masters have 24 clips; full names/durations are in the build JSON and NPC_ANIMATION_PLAN.md. There are **no supplied sit, phone or authored conversation/reaction clips**. Unsupported states are not represented as working activities.

Offline tests verify the original Walk deformation before/after canonical-bone consolidation and sample all five compressed clips at three times against reference surface samples within 2 mm. Browser probes verify all ten model/clip combinations change actual finite bone matrices; screenshots show textured buildings and skinned characters. This is a sampled conversion check, not exhaustive animation art certification. Source FBX import warns about pruning influences above four (21 men-master / 30 women-master messages); those warnings remain recorded. D must review elbows/hands/feet and blends before population.

## Browser validation and measurements

The in-app browser could not connect because its native bridge was unavailable. Tests used isolated headless Brave/Chromium with a temporary profile, localhost only and pinned Three/GSAP dependencies fulfilled from installed copies. The first sandbox-local preview could not be reached; browser/server tests then ran with the approved outside-sandbox local process setup. No accounts or remote application state were used.

Six models loaded on desktop 1440×900 and again on touch emulation 390×844 / device DPR2 / 4× CPU slowdown; the lab caps actual renderer DPR at 1.5. Both modes used the same **NVIDIA RTX 3050 6GB Laptop GPU / ANGLE D3D11**, not a physical phone. All images had nonzero decoded dimensions, all expected clips animated, cache reuse caused no duplicate request and at most two completed models stayed cached. Exactly six model requests per session. No reported unexpected console errors or warnings.

After 0.7 s warm-up, each asset recorded a five-second neutral-light sample; metrics retain the latest 600 frames (~4.17 s at this host's ~144 Hz cadence). No city shadow/postprocessing/population load exists in this tool. Rendering is tied to its single browser RAF, not the city 60/30 render cap.

| Candidate | Desktop P95 render-submit CPU | Touch/4× CPU P95 render-submit CPU | Lab draws incl. helpers |
| --- | ---: | ---: | ---: |
| Small | 1.2 ms | 3.8 ms | 17 |
| Medium | 0.9 ms | 3.5 ms | 16 |
| Large | 1.2 ms | 2.6 ms | 16 |
| Man, Walk | 1.0 ms | 2.7 ms | 7 |
| Woman, Walk | 0.9 ms | 3.0 ms | 7 |
| Car | 0.7 ms | 2.6 ms | 4 |

All twelve short samples recorded ~144.02 mean RAF/render FPS and P95 interval ~7.1 ms on this host. **These values do not qualify 60/30 FPS for the populated production city or any physical mobile device.** Render-submit CPU does not measure completed GPU time or isolate AnimationMixer CPU. Browser evidence: `artifacts/phase12/validation-browser.json` and desktop/mobile model screenshots.

The first browser run exposed skeleton palette textures surviving model disposal. Cache eviction/session cleanup now explicitly disposes skeletons and decoded image bitmaps. Final teardown on both devices reports zero pending frames, canvases, cached models and renderer-tracked geometry/textures. A one-asset/two-entry bounded lifecycle check cannot prove absence of all long-session leaks.

Existing production-city browser smoke confirmed its original optimized car, eight landmarks and moving controller; cleanup succeeded. Source directories return HTTP 403. A focused follow-up verified actual emulated touch pinch, visible skeleton, reduced-motion/no-autoplay, explicit car normalization, retained model after an intentional 404 and clean disposal during an aborted load. These two deliberate failures are recorded separately, not counted as unexpected errors. Evidence: `artifacts/phase12/lifecycle-browser.json`.

### Final regressions

**109/109 automated tests pass** (103 existing plus six asset checks); the CPU geometry/541 intro-camera sample check passes. **114 project JavaScript/MJS files pass syntax checking.** The existing city browser suite completed **14 functional checks**, ten axe WCAG 2 A/AA audits with zero reported violations, and zero unexpected errors/warnings. Profiles were intentionally skipped in this regression run; no new production-city FPS qualification is claimed.

The browser regression includes real Free Drive/braking/both cameras, actual Auto Drive to HQ stopping without page entry, emulated simultaneous touch controls/reverse/reset/cancellation, all eight store pages and identical saved pose/camera return, campus floor/search/pinch/fit, reduced-motion replay, optional page audio controls, Quick Browse, WebGL/context loss, missing-car fallback and disposal. Eight page visits use controlled valid parking poses; they are not eight manually driven browser journeys. The simulation tests cover the route matrix. Evidence is kept under `artifacts/phase12/regression/`, preserving Phase 11's historical results. Browser axe audits are bounded automated checks, not complete accessibility certification.

## Files and production boundary

New tool UI: `asset-validation.html`, `src/validation/{main,AssetWorkbench,ValidationAssets,inspectModel}.js`, `validation.css`. New pipeline/QA: `scripts/prepare-neon-assets.mjs`, `scripts/neon/{character-pipeline,inspect-gltf}.mjs`, `scripts/verify-neon-assets.mjs`, `scripts/check-neon-lifecycle.mjs`, `tests/neon-assets.test.mjs`. New data/assets/evidence: `data/neon-assets.json`, `assets-source/neon-rebellion/`, `assets/models/neon-validation/`, `artifacts/phase12/`.

Existing changes are limited to `.gitignore` (exclude recovery bundles), `scripts/serve.mjs` (deny original-source URLs), `scripts/verify-phase11.mjs` (optional evidence output directory, preserving older results) and README (current test/documentation links). No production city/page/control source file, root index, destination registry or gameplay data changed. No production request references validation models. The six requested documents are:

- [Masterplan and checkpoint](NEON_REBELLION_MASTERPLAN.md)
- [Exact asset inventory](ASSET_INVENTORY.md)
- This integration report
- [NPC animation plan](NPC_ANIMATION_PLAN.md)
- [Sports-car plan](SUPERCAR_INTEGRATION_PLAN.md)
- [Cyberpunk design system](CYBERPUNK_DESIGN_SYSTEM.md)

## Reproduce locally

1. `npm ci` only if the development dependencies are absent; native production remains buildless.
2. `node scripts/prepare-neon-assets.mjs "--megakit=C:\Users\Chetan Dubey\Downloads\Downtown City MegaKit[Standard]"` regenerates the selected derivatives using the existing local pack and installed temporary-browser image encoder. No asset download. `ENVISION_BROWSER_PATH` can select another installed Chromium executable.
3. `node scripts/serve.mjs`, then open `http://127.0.0.1:8000/asset-validation.html`.
4. `node --test tests/neon-assets.test.mjs`, `npm test`, `npm run test:geometry`.
5. With server running: `node scripts/verify-neon-assets.mjs`; existing city regression: `node scripts/verify-phase11.mjs --functional-only --out=artifacts/phase12/regression`.

Keep source snapshots and checkpoint bundles out of deployment packaging. The local server protection is not a Netlify deployment manifest. Nothing was deployed.

## Remaining gates and next action

B validates selected files, dependencies, sampled rig fidelity and an isolated renderer. It does not produce eight final facades, a new car rig, conversational/sitting/phone motion, traffic, source-engine window shaders or final performance certification. Blender was not found; the documented Three FBX pipeline was used instead. Real campus plans/models, official current programme/media and registration backend remain pending.

After approval, begin **C only** with HQ's fixed existing footprint/door/bay. Prototype its broadcast facade from the validated small shell plus authored entrance/sign elements and preset-aware night lighting; protect roads and triggers, then compare chase/cockpit and run route/store regression. Do not proceed directly to NPCs/car/traffic or redesign all pages in one edit.
