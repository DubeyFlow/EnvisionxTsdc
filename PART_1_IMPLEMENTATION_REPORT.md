# Part 1 implementation report — BREAK THE FRAME

17 November 2026. Checkpoint before edits: **857b34c**. This checkpoint includes the existing uncommitted dense-city work and supplied logo, preserving a recovery point without discarding it. No deployment.

## Implemented

- New campaign homepage: logo-based asymmetric hero, monumental headline, manifesto, clearly labeled campaign-theme poster wall, lightweight world feature, honest future-campus teaser, registration CTA and branded footer.
- Full About page: large editorial hero, official-source historical context kept explicitly historical, CREATE / CONNECT / CHALLENGE messaging, experience directory and Events/Registration close.
- Static page foundations for Events, Registration, Schedule, Gallery and Experiences. Existing data gates and registration code are reused. The official programme, media and endpoint remain pending; there are no invented announcements or fake submissions.
- Campus Map coming-soon page only. No campus scene or floor navigation added.
- Shared desktop and modal mobile navigation, footer, focus/keyboard handling, reduced motion and optional GSAP motion.
- Entire city preserved at /world/, with direct-load/refresh-safe section history and Return to Website. No heavy 3D requests are made by festival routes.

## Files

Created the eight festival route documents plus world/index.html; src/festival/components.js, festival.css, site.js, world-return.css; assets/site/world-preview.png and compressed 69,420-byte WebP derivative; scripts/prepare-festival-preview.mjs and verify-rebirth.mjs; the three requested documents.

Modified root index.html, city.html, the three URL writes in src/city/DestinationManager.js, browser-harness defaults, five world test-fixture entry paths and README. No city rendering/driving/controller/asset/NPC data were redesigned. All original assets remain on disk.

## Validation

- npm test: **141 passed, zero failures** after moving world HTML fixtures to /world/. Includes existing registration validation and response-verification tests, vehicle/collision/camera/store/NPC tests and the physical route matrix.
- Actual isolated headless Brave browser, desktop 1440×1000 and mobile 390×844: all eight festival routes loaded and refreshed with no horizontal overflow; navigation links resolved; no canvases or heavy world asset/module requests on festival routes.
- Actual /world/: W driving, C camera, Auto Drive to HQ, E entry, direct store-URL refresh, exit back to /world/#city and Return to Website passed. This is a representative route regression, not a repeat of every prior world browser case.
- Mobile menu navigation, native modal focus containment, Escape and opener-focus restoration passed. Mobile screenshots use reduced motion; desktop screenshots exercise normal GSAP.
- Eight desktop axe WCAG 2 A/AA scans reported zero violations. Final console evidence is in artifacts/rebirth/results.json. Another 32 route/viewport checks at 320×568, 768×1024, 1024×768 and 844×390 found no horizontal overflow; a no-JavaScript homepage/navigation fallback was also checked. No physical phone or cross-engine Safari testing was performed. The in-app bridge was unavailable; the existing isolated browser harness was used.

## Screenshots

[Desktop homepage](artifacts/rebirth/home-desktop.png) · [Mobile homepage](artifacts/rebirth/home-mobile.png) · [Desktop About](artifacts/rebirth/about-desktop.png) · [Mobile About](artifacts/rebirth/about-mobile.png) · [Mobile menu](artifacts/rebirth/mobile-menu.png) · [Preserved world](artifacts/rebirth/world-preserved.png). Captures were visually inspected; no claim of design-award status is made.

## Part 2 boundary

Advanced event discovery/detail design, the next registration UX, richer scheduling and gallery editorial work remain for subsequent instructions. Approved current programme, registration configuration and licensed festival media are still needed. No new campus model, fictional college geometry, traffic, NPC feature or billboard-management system was introduced. Part 2 has not been started.
