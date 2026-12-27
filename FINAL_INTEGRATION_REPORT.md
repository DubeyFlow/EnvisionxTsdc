# Final integration and navigation polish

Implemented without deployment. Existing uncommitted work was retained.

## Backup

`backups/final-integration-2026-11-17T09-37-07-931Z/` contains the pre-change World bootstrap, intro director, World HTML, navigation stylesheet and browser harness. `protected.json` records hashes of the homepage/startup and every Rosie cinematic file; the integration test confirms they remain identical.

## Changes

- `src/city/main.js`: opts the dedicated World into `directEntry`; marks the opening session completed when Return to Website is clicked.
- `src/city/intro/IntroDirector.js`: direct-entry mode bypasses its legacy tour, tutorial and replay. Its existing shared audio, startup callback and cleanup remain intact. The archived/default cinematic path remains available to existing tests, but normal World startup cannot run it.
- `world/index.html`: legacy overlay is hidden from the initial HTML paint, obsolete replay control is hidden, and Return to Website uses `/?intro=0` as a storage-independent replay safeguard. Native cross-document navigation participates with all World transition animations explicitly disabled.
- `src/festival/frame.css`: locally hosted Space Grotesk at weight 600, 13px desktop labels, balanced gaps, subtle one-pixel hover movement, animated accent underline, persistent active-page indicator and keyboard focus. Tablet widths use the existing menu instead of crowding the links. Mobile labels use the same readable family; reduced motion disables movement.
- `assets/fonts/space-grotesk/`: actual variable font, OFL licence and source/hash manifest from the official Google Fonts repository. No runtime font service or package dependency is required.
- `scripts/browser-harness.mjs`: supports direct World startup without trying to click an intentionally hidden Skip button.
- `tests/direct-world.test.mjs`, `scripts/verify-integration.mjs`: direct-entry and end-to-end regression coverage. Evidence is in `artifacts/integration/`.

## Entry lifecycle

World loading begins immediately. The shared completion bridge starts the existing driving state once, without an intro timeline or scripted camera tour. Actual city asset readiness still gates controls through the existing input manager; the real loading notice remains. No second Enter button, welcome/tutorial overlay, countdown or flythrough is shown.

Vehicle physics, spawn, cameras, environment/models, Auto Drive, NPCs, collision, stores, audio and resource lifecycle were not rewritten. Shared intro/audio code was safely bypassed rather than deleted. Sound still requires the existing user gesture.

Rosie's assets, animation, lighting, timing, camera choreography and homepage handoff were not edited. Main-site markup/startup also matches the backup hashes. The World is still a separate route and does not initialize behind content pages.

## Actual validation

- `npm test`: **145 passed, 0 failed**, including a new direct-entry test and the existing vehicle, 120 km/h, collision, Auto Drive, store, campus and media regressions.
- `node scripts/verify-integration.mjs`: **10 check groups passed**. Fresh Rosie playback completed; its homepage became interactive; the World link opened direct gameplay; the actual car moved under W input; chase/cockpit toggles worked; Auto Drive activated/cancelled; Return restored the scrolling homepage without replay; a fresh direct World URL also worked; a World-first session returned without Rosie; desktop font and mobile menu were checked; protected hashes matched.
- `node scripts/verify-frame2.mjs`: **14 regression groups passed** across About, Events, BGMI/VALORANT details, Registration, Schedule, Gallery, Experiences and the temporary Campus Map. Eight page axe scans reported zero automated violations. This is not full accessibility certification.
- Screenshots: `artifacts/integration/nav-desktop.png`, `nav-mobile.png`, `world-direct.png`.

An initial Chromium cross-document opt-in cancellation was resolved by opting the World into native navigation while explicitly disabling all World transition animations. The final integration run recorded zero application errors and zero transition diagnostics; no opening animation was added.

Testing used the project's isolated Brave/Playwright harness with matching local Three.js/GSAP modules supplied in place of CDN requests. Physical mobile/Safari performance and live CDN delivery remain unverified. No FPS target is claimed. No deployment was performed.

Preview: main site `http://127.0.0.1:8000/`, force Rosie `/?intro=1`, direct World `http://127.0.0.1:8000/world/`.
