# ENVISION — The Blue Dimension

The homepage picks up the blue Signalverse cinematic with a full-height editorial hero, the official ENVISION logo and direct links to Events, Registration and the playable World. The palette uses the existing site blue `#0866F5` and the logo’s `#046AF8`, with midnight navy, ice white and signal cyan. The mobile layout uses a separately cropped chamber shot and keeps Register available in the header. The original cinematic hands its logo to the new masthead through its existing landing hooks.

## Homepage interactions

| Feature | Implementation |
| --- | --- |
| Living title | The masthead’s layered type and chamber art follow a damped pointer response. The official logo remains legible throughout. Touch and reduced-motion layouts use a stable composition. |
| Break the Frame | Pull either tab to separate illustrated panels and reveal the full artwork. The tabs also work as buttons with keyboard or touch. Reset restores the starting frame. |
| City gateway | Layered architectural frames surround a real city capture. A lazily loaded shader bends the image on desktop. Activation opens the existing World directly after a 385 ms transition. Reduced motion opens it immediately. |
| Event poster exhibition | Day filters render each day’s centrally configured listings, including confirmed and explicitly tentative sessions. Families vary in composition and motion, and the selected day survives a visit to an event detail page and browser Back. |
| Live Campus | A captured view of Level 06 shows the classroom layout and simulated students. The link opens the existing map, where visitors can search rooms and explore schedules. The preview identifies activity as simulated. |
| Festival clock | The countdown uses Asia/Kolkata calendar days. It distinguishes pending dates, an upcoming date, a scheduled festival day and a completed festival. |
| Anti-gravity type | Individual letters in “The frame was never the limit” respond to the pointer and settle into the heading. A keyboard- and touch-friendly button triggers the same composition. Assistive technology receives the heading as one phrase. |
| Secret transmissions | Signal 06 and Return Frequency open two optional messages in place. Discovery is stored locally. |

About, Schedule and Registration have separate editorial entry points. The footer preserves routes, official links, credits and intro replay. The mobile menu is a native modal with Escape and focus restoration. Native scrolling, direct links and visible focus states remain available throughout.

## Audit and cleanup

The home-specific preloader, former homepage stage and remix behavior, duplicate poster mounting, old shared custom cursor and retired homepage CSS were removed after checking their references. Existing intro sources, the original logo, city and campus runtimes, event data, content pages and asset libraries were retained. A SHA-256 check covers 206 protected paths. No existing project files were deleted. The pre-change recovery checkpoint is `337df88` and the completed snapshot is `HEAD` in [the local recovery repository](backups/blue-dimension-2026-12-18/). This work stayed local.

The homepage uses the browser’s transforms, a shared spring scheduler and intersection-based reveals. Decorative animation settles when idle. The gateway uses a photo fallback until the shader is needed and caps its render pixel ratio at 1.25. It releases its GPU resources when the page is hidden, when the menu or cinematic takes over, and when reduced motion applies. The homepage does not mount the playable city or the campus renderer.

## Files changed

| Area | Files |
| --- | --- |
| Homepage and routing | [index.html](index.html), [site.js](src/festival/site.js), [components.js](src/festival/components.js) |
| Homepage design and features | [blue-dimension.css](src/festival/home/blue-dimension.css), [Home.js](src/festival/home/Home.js), [Interactions.js](src/festival/home/Interactions.js), [Posters.js](src/festival/home/Posters.js), [FestivalClock.js](src/festival/home/FestivalClock.js) |
| Shared cleanup and shader | [Network.js](src/festival/network/Network.js), [network.css](src/festival/network/network.css), [WarpSurface.js](src/festival/network/WarpSurface.js) |
| Verification | [verify-blue-dimension.mjs](scripts/verify-blue-dimension.mjs), [festival-clock.test.mjs](tests/festival-clock.test.mjs), [browser report](artifacts/blue-dimension/browser-report.json), [screenshots](artifacts/blue-dimension/) |

The four new WebP files were derived from existing local project captures. No external artwork was added.

| Shipped image | Size | Local source |
| --- | ---: | --- |
| [signalverse-hero.webp](assets/site/signalverse-hero.webp) | 127,704 B | Signalverse tracking shot |
| [signalverse-hero-mobile.webp](assets/site/signalverse-hero-mobile.webp) | 60,914 B | Portrait crop of the same shot |
| [dimension-city.webp](assets/site/dimension-city.webp) | 51,022 B | Existing World preview |
| [dimension-campus.webp](assets/site/dimension-campus.webp) | 83,732 B | Existing Level 06 simultaneous-events capture |

## Configure official content

1. Set the confirmed ISO calendar dates in the `days` entries of [festival-events.json](data/festival-events.json). The existing organizer workflow can also supply dates under `days` in [campus-level06.json](data/campus-level06.json), keyed by `day-1` and `day-2`. Keep dates unset until the organizer confirms them. The countdown uses midnight IST because the configuration supplies a date and no opening time.
2. Update the existing event records and sessions with approved titles, rules, fees or schedule information. Keep event IDs and slugs stable so poster links, registration and campus assignments continue to resolve. Update timed campus sessions through the organizer data.
3. Configure [registration.json](data/registration.json) when an official service is confirmed. Follow its existing external or API configuration. An API registration must return a confirmed status and a nonempty reference. The current draft remains usable while submission is disabled.

## Verification

The Node suite passed all 172 tests. The local Chromium run exercised the original logo handoff and Skip, hero motion, dragging and keyboard activation, event day filtering and Back/Forward, the city gateway and real vehicle movement, Live Campus and Room 602, Registration’s disabled submission, Schedule, Gallery, touch navigation, reduced motion, countdown fixtures and resource disposal. Desktop 1440 × 960, tablet 820 × 1180, phone 390 × 844 and 320 px layouts were checked. Both intro completion and Skip released the intro canvas, and no application or console errors were recorded.

The desktop route loaded 33 local resources totaling 955,376 uncompressed bytes with the intro bypassed, including existing fonts and branding. The final local headless Chromium run recorded 134 ms to DOMContentLoaded and a 7.1 ms p95 over 36 foreground frame intervals during the hero interaction. First contentful paint was unavailable in that run. Physical mobile hardware, Safari, production-network performance and FPS targets remain unverified. Official dates and a registration service are still pending. [Browser report](artifacts/blue-dimension/browser-report.json)

[Desktop](artifacts/blue-dimension/desktop.png) · [Full homepage](artifacts/blue-dimension/desktop-full.png) · [Mobile](artifacts/blue-dimension/mobile.png) · [Mobile menu](artifacts/blue-dimension/mobile-menu.png) · [Cinematic handoff](artifacts/blue-dimension/cinematic-handoff.png) · [Contact sheet](artifacts/blue-dimension/contact-sheet.png)
