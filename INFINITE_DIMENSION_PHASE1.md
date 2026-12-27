# ENVISION — Infinite Dimension / Phase 1

Implemented locally on 13 December 2026. Not deployed.

## Scope and audit

Read AGENTS.md, START_HERE.md, the latest implementation report, current homepage/startup, intro handoff, rendering systems and browser harness before changing files. The new brief supersedes the previous bright six-chapter homepage direction for this phase. The existing content pages and playable World retain their own designs and behavior.

The homepage now contains **only the two requested spatial compositions**. The camera travels through black exhibition space, passes the ENVISION plane and approaches BREAK / THE / FRAME at separate world depths. There is no event dimension, gallery dimension or city portal. Those existing pages remain reachable through the original navigation and URLs.

Recoverable pre-change snapshot: `backups/infinite-dimension-phase1-2026-12-13/`. It contains the original homepage/startup, previous experience modules, Git status and 114 protected-file hashes. The previous six-chapter modules remain in `src/festival/experience/`, unused by the new homepage. Existing uncommitted work was preserved.

## Files

| File | Purpose |
|---|---|
| `index.html` | Fixed-canvas host, independent native scroll track, minimal controls and semantic fallback |
| `src/festival/site.js` | Starts/preloads the spatial module on Home; retains other page branches and intro call |
| `src/festival/spatial/SpatialExperience.js` | Scroll/input coordination, bounded camera damping, progress, lifecycle, quality and fallback |
| `src/festival/spatial/SpatialScene.js` | Procedural architecture, camera, lighting, fog, dust and reversible choreography |
| `src/festival/spatial/TextAtlas.js` | High-resolution local-font atlases, glyph planes and disposal |
| `src/festival/spatial/journey.js` | World-space camera path, damping and approach functions |
| `src/festival/spatial/spatial.css` | Homepage-only dark art direction, fixed navigation, mobile controls and readable fallback |
| `tests/spatial-journey.test.mjs` | Mapping, bounded motion, settling, rate consistency and reversal |
| `scripts/verify-infinite-phase1.mjs` | Full intro → spatial scene → content/World → return browser QA |
| `scripts/verify-infinite-lifecycle.mjs` | DPR, cached-page hooks, live context loss and partial-initialization failure |
| `scripts/capture-infinite-phase1.mjs` | Final desktop/mobile art review and keyboard fallback checks |
| `scripts/profile-infinite-phase1.mjs` | Isolated rendering/scheduling/resource measurements |

No production dependency, framework or build requirement was added. The browser still uses native HTML/CSS/ES modules and the project's existing Three.js r170. The existing intro/other-page GSAP use is preserved. The camera uses a native scroll controller equivalent to the requested ScrollTrigger mapping.

## Journey and visual specification

- One fixed full-screen canvas; a separate 600svh desktop / 550svh narrow-screen track uses native scrolling. No wheel/touch interception, scroll snapping or first-person game input.
- Normalized progress maps the PerspectiveCamera from **Z +18 to −59**, with fixed Euler orientation. The first title lies at **Z 0**; the camera crosses its plane. Down moves forward; up reverses the same choreography.
- Critically damped motion bounds speed and guards against overshoot. Parallax is limited to 0.42 world units horizontally on desktop and 0.12 on narrow screens; vertical travel is smaller. FOV is 44° desktop / 50° narrow.
- ENVISION uses separately movable glyph planes sharing one texture atlas. The letters open sideways before the camera crosses; subtitle and scroll instruction recede. No second timed opening runs after Rosie.
- BREAK, THE and FRAME lie at **Z −30, −46 and −76**. Their original composition uses perspective scale and negative space. The final FRAME approaches the center as the camera arrives; it remains ahead of the Phase 1 endpoint for later extension.
- Seventeen rectangular monuments extend into depth. Their widths/heights/offsets vary. Repeated dark-metal beams and restrained red insets use instancing; selected gates separate and rotate around the camera's approach. Reverse scrolling restores them.
- Black background, depth fog, machined-metal roughness variation, restrained red practical light, studio reflections and an engraved dark floor establish depth. Sparse procedural dust drifts during active rendering. There is no bloom, chromatic aberration, motion blur or external environment/model download.
- White type is real depth-tested scene geometry with local licensed Anton/Space Grotesk canvas atlases, not an HTML hero. Desktop word atlases are 2048×512; narrow-device atlases use 1024-pixel width. Captions have smaller atlas heights. The original logo is retained in the header.

## Unchanged intro and World

No intro source, styling, sound, assets, animation, camera or timing was edited. The unchanged `prepareHome` callback prepares the spatial scene behind the existing final handoff. The unchanged `.wall-logo img` target is now the real header brand; the intro still runs its original handoff timeline. `escape:finished` enables the spatial rendering loop. Skip/Mute/Replay remain the original controls.

Essential modules/fonts preload while the cinematic plays. The new scene is prepared once for the handoff; it does not run a competing continuous loop underneath Rosie. There is no new loader or subsequent timed introduction.

`artifacts/infinite-phase1/preservation.json` records **114 protected hashes unchanged**, with byte-identical intro boot markup and head scripts. This covers the entire intro runtime/assets, city runtime/World HTML, core data, existing content pages and their protected modules. No city assets, NPCs, physics, 120 km/h configuration, Auto Drive or store code was changed.

## Lifecycle, accessibility and fallback

- One owned, demand-driven RAF coordinates camera, object transforms, particles and rendering. It settles when input settles, pauses while the intro/menu is open, pauses when hidden/offscreen, and handles pagehide/pageshow.
- The native fixed navigation and Quick Browse remain above the canvas. Chapter jumps, progress and a Motion control are DOM elements. Quick Browse closes back to its invoking control without losing depth.
- Semantic headings remain available to assistive technology. Visually hidden fallback links leave the keyboard tab order while WebGL is active; they become normal links in the readable alternative.
- Reduced motion and save-data use both semantic scenes without importing Three.js. Unsupported WebGL or failed initialization exposes the same content/navigation immediately. Live context loss releases GPU resources and can recover through Motion.
- Desktop DPR caps at 1.6 and narrow screens at 1.15. A slow-frame window reduces DPR to 1; the reduction survives resize. Mobile starts without antialiasing and with fewer dust points. Orientation changes keep the same session.
- Leaving disposes text atlases, geometries, materials, instance buffers, environment/render targets, renderer lists/context and canvas. Failure after renderer creation also disposes partial allocations. Abort-scoped listeners prevent duplicate subscriptions.

## Actual tests and evidence

| Check | Result |
|---|---|
| `node --test tests/*.test.mjs` | **148 passed**, zero failures, including the three new journey tests and all existing core regressions |
| `node scripts/verify-infinite-phase1.mjs` | **13 groups passed**, browser errors `[]` |
| `node scripts/verify-infinite-lifecycle.mjs` | **4 groups passed**, browser errors `[]` |
| `node scripts/capture-infinite-phase1.mjs` | Final desktop/mobile compositions and keyboard checks passed, errors `[]` |
| Automated WCAG A/AA scans | **11 scans, zero violations**: two spatial desktop states, seven existing pages, touch mobile and reduced motion |
| Responsive QA | **15 scene/viewport cases**, no horizontal overflow: 390×844, 360×740, 768×1024, 1280×720 and 844×390 |

The full browser run checked natural Rosie completion and user-gesture sound, Skip/Escape/Replay, module preloading, actual camera Z travel through the opening, reversible letters/gates, stable rotation, native wheel and low-level touch-start/move/end scrolling, pointer limits, idle settling, Quick Browse focus, repeated Motion/preference changes, all existing content routes, disabled unconfigured registration, World driving/cockpit/store entry/exit and homepage return without replay.

The scroll assertions account for native integer-pixel scroll rounding. A browser synthetic scroll helper did not produce a touch scroll in this environment; real dispatched touch sequences did and are used by the final suite. Cached-page lifecycle hooks were tested with synthetic page-transition events; this is not a physical-device BFCache certification.

Browser QA used isolated Brave/Chromium on Windows. The in-app browser connection was unavailable. The existing harness fulfilled Three/GSAP CDN requests from installed local development modules. Production CDN availability, Safari/Firefox, assistive-technology use and physical iOS/Android behavior still need testing.

Evidence: `artifacts/infinite-phase1/` contains final opening/depth/arrival desktop and mobile screenshots, additional viewport captures, fallback captures, journey samples, browser/lifecycle/polish reports, preservation proof and performance measurements. Use these Phase 1 scripts for the current homepage; prior `verify-next-*` scripts target the archived six-chapter composition.

## Measured performance

Isolated headless native-scroll diagnostic at 1440×900 / DPR 1 on RTX 3050, ANGLE D3D11:

- Maximum **18 draw calls**, **928 triangles** in the sampled sweep.
- **17 geometry resources**, **7 textures** including the generated environment.
- 239 browser frame intervals: median **6.9 ms**, p95 **7.1 ms**; one interval exceeded 33 ms.
- Final cleanup: **17 geometries, 11 materials, 7 textures disposed**, zero pending RAF, zero canvas elements. Renderer memory counters after disposal: **0 geometries, 0 textures**.

These are headless scheduling/rendering diagnostics, not a claim that desktop/mobile FPS targets have been certified. Sustained physical-device performance, memory pressure and thermal behavior remain unmeasured.

## Phase boundary

Stopped at the spatial foundation. No event/gallery dimension or city portal was implemented. Existing pages and the separate playable World remain accessible. No event facts, college layouts or registration backend behavior were invented. Nothing was deployed.
