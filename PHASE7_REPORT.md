# Phase 7 — Store website content

Implemented locally, 13 November 2026. No deployment. The 3D city remains the homepage; no conventional homepage or permanent site navbar was added.

## Delivered

| Destination | Page and behaviour |
| --- | --- |
| ENVISION HQ | Editorial print-poster identity, event purpose/creative vision, sourced college facts, clearly dated ENVISION 2025 history and current organiser publication state |
| Event Arena | Shared verified programme, category/search filters, dedicated event detail views, rules, eligibility, times/venues, source links and explicit registration handoff |
| Registration Hub | Ticket-desk identity, gated event selection, participant validation, review/edit, locked pending submission, service errors and confirmed-reference screen; API and official external-form adapters |
| Campus Navigation Center | Existing building/floor selection, searchable room directory, interactive schematic, zoom/fit and clear demonstration labels preserved |
| Schedule Station | Timetable identity, date/category/search filtering, timezone-aware timeline, venue references, detail views and timing-pending handling |
| Media Garage | Contact-sheet layout, photo/film filtering, lazy/responsive images, on-demand video, full-screen viewer, keyboard controls and video teardown |
| Game Arcade | Cartridge-shelf layout, explicit game selection, three existing functional games, instructions/local-best messaging, lazy mount and complete disposal |
| TSDC Building | College broadsheet identity, official institutional facts, source attribution, contact/directions links and honest future-campus information |

Every page uses the shared visible Exit Store header and the original store state machine. Entry still requires an explicit E/button action or explicit Quick Browse choice. Store content does not create a Three.js renderer. Return restores the captured car and camera; it does not rebuild the city.

Quick Browse remains a secondary eight-section dialog. A page's event-to-registration action is also explicit and uses the safe return/entry sequence with the event preselected. Gallery Escape is contained within the media viewer before any store exit can occur.

## Design and lifecycle

`store-pages.css` adds the shared editorial scale, responsive columns, warm paper/charcoal/red/yellow/sage palette and destination-specific treatments. It does not alter city geometry or driving. Page GSAP reveals are optional, pinned, shared on demand, limited to the first eight reveal groups and reverted on exit. Reduced motion skips them; failed animation loading leaves the page usable and visible.

The page renderer is split into `src/city/content/` modules: `Html`, `Editorial`, `ProgrammeData`, `ProgrammePage`, `RegistrationPage`, `RegistrationService`, `MediaGallery`, `ArcadePage` and `PageMotion`. `StoreViews.js` owns one AbortController per mount and retains the existing campus tools. Stale async responses cannot replace a newer view. Errors offer an explicit retry. Page exit aborts listeners/requests and stops games, video and animations.

DOM integration testing found and fixed an existing navigation bug: the delegated `[data-store]` selector also matched the outer store-page section, allowing ordinary page clicks or Exit Store to queue a reopening. The manager now accepts only explicit `button[data-store]` actions. Regressions cover all eight exits and the event-registration handoff.

## Verified information and pending services

The project owner confirmed the current programme, registration links/configuration and approved media are still pending. Those records remain unpublished. The prior prototype's Tech/Culture/Play sample copy is not presented as a confirmed programme.

College facts were checked against the official [About](https://www.tsdcmumbai.in/about.php) and [Contact](https://www.tsdcmumbai.in/contact-us.php) pages. The official [CSI page](https://www.tsdcmumbai.in/CSI-TSDC.php) supports the explicitly historical 2025 ENVISION context. Current committee names, event rules, schedules, fees and festival contacts were not inferred from that history.

The registration client is implemented and tested, but **no live registration service is connected**. Production stays closed. A 2xx alone never displays success; only an explicit confirmed response with a reference does. Tests use fixture-only records and mock responses, never real personal data or live submissions.

No real photographs, films, college floor plans, scanned buildings or final GLB art were supplied/added. The existing fictional district and demonstration campus labels remain. [CONTENT_GUIDE.md](CONTENT_GUIDE.md) describes the exact publication and service contracts.

## Verification

`npm test`: **59 tests passed, zero failed** (44 existing regressions plus 15 new content/DOM/service tests). All **68 JavaScript files** under `src`, `scripts` and `tests` passed syntax checks. All content JSON parsed, root HTML IDs are unique, and all **119 top-level store-page CSS rules** parsed successfully. HTTP smoke checks returned **200** for the city entry, page stylesheet, StoreViews, programme/registration/media modules and the three new data files.

The new DOM/service suite checks:

- All eight actual store modules mounted through the real manager/state machine, then exited to identical car/camera snapshots.
- All eight Quick Browse choices opening those same views without moving the car.
- Verified-record filtering, search/categories, event details/rules/eligibility, timeline dates/venues and the registration handoff/prefill.
- Registration closed/unconfigured and external modes; client validation; review; one POST on duplicate clicks; idempotency; confirmed-reference rendering only after a conforming response; errors, retries, timeout and interruption.
- Gallery selection, lazy image attributes, full-screen photo/film viewer, contained Escape, video controls and source release on exit.
- Each of the three real game modules mounting, starting, advancing a canvas loop and disposing it; late imports cannot resurrect a disposed game.
- Stale content fetch protection, retry, reduced-motion handling and GSAP context cleanup.

The DOM environment has test doubles for canvas drawing, media decoding, native dialog top-layer operations and GSAP execution. These are behavioural/lifecycle tests, not rendered-pixel or real-backend tests. Existing vehicle, 128-route navigation, camera, collision, state machine and single-loop regressions remain in the full suite.

Live browser verification remains unavailable: the supported in-app connection failed to initialise. Desktop/mobile rendered layouts, native focus trapping, actual media playback, animation appearance, motion comfort and performance still require a real-browser pass. No live browser or frame-rate result is claimed.

## Files and handoff

Added the nine content modules, `store-pages.css`, `data/programme.json`, `data/registration.json`, `data/institution.json`, the content tests, this report and the content guide. Updated `StoreViews.js`, `DestinationManager.js`, root CSS loading, the media manifest and README. `package.json`/lock and `.gitignore` add a test-only DOM dependency; they introduce no production framework, bundler or backend.

Stop point: Phase 7 page systems and tests. The next inputs needed for actual publication are the approved current event programme, organiser records, registration-service configuration/privacy notice, and licensed/credited photo/video assets. No later milestone or deployment was started.
