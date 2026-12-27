# Break the Frame 2.0 — implementation and verification

## Delivered experience

The main website is now an editorial wall with a continuous opening/scroll composition, a poster-based event system, a local draft-pass workshop, a running-order board and an art-directed contact sheet. The separate Three.js World and temporary Campus Map remain available. Nothing was deployed.

The recoverable pre-overhaul Git checkpoint is `a9340a2`. The brief and actual before screenshots were audited before implementation; see `BREAK_THE_FRAME_2_AUDIT.md`.

### Home and About

- One 1.7-second GSAP opening score animates the actual hero: headline, real graffiti logo, blue plane, yellow tape and controls. No detached loading overlay, blocked navigation or forced wait.
- The same layers become the blue manifesto through one paused, scroll-scrubbed GSAP timeline. Desktop pinning spans 215 viewport heights; scrolling remains native. RAF updates are requested only on scroll/resize. No ScrollTrigger collection or independent perpetual render loop.
- Fine-pointer devices receive restrained physical perspective. Touch devices receive the full story in document flow, including wide tablets. Reduced motion, missing GSAP and no-JavaScript home rendering retain the complete narrative. Compact desktop controls fit the first viewport.
- About uses oversized moving type, an offset identity print, verified college editorial content and large numbered routes into the experience. The historical ENVISION 2025 information is explicitly distinguished from the pending current programme.
- Native cross-document View Transitions carry the logo and title where supported. Event posters have a shared visual transition into details. Unsupported browsers navigate normally; reduced motion removes animated transitions.

### Events and Schedule

`data/festival-events.json` is the editable main-site title supplement. BGMI and VALORANT are confirmed titles under Gaming / Esports. All unprovided rules, eligibility, team sizes, fees, prizes, dates, times and venues remain null/TBA. No other current event titles were found in the empty programme; none were invented.

`EventData.js` merges the supplement with verified records from the existing `data/programme.json`. An official record with the same ID wins. Existing verified events automatically join the same wall; there is no separate esports page. Search, category buttons, reset/empty results and schedule date filters share this data. Schedule dates use the existing `sessions[].start` / `end` contract and Asia/Kolkata timezone. The pending filter is usable before dates arrive.

Details have durable URLs (`/events/?event=bgmi`, `/events/?event=valorant`), support reload and browser back/forward, preserve filters and provide registration links carrying the event ID. The event-page masthead contracts to make room for the selected event. Unknown IDs have a clear recovery path.

### Registration

The complete form and designed pass are visible before registration opens. Event/name/institution changes update the draft. Selection receives a short masked type treatment; focus highlights the matching printed field. Mobile places the form first, then reveals the checked draft with a return link that preserves input values and the event query.

Local validation checks event selection, name, email, institution and optional phone. Draft review explicitly says it is not registration. Production submission is disabled and additionally guarded in code while configuration is unverified/unconfigured. Pressing Enter or forcing a submit event cannot manufacture confirmation.

The existing `RegistrationService.js` is reused unchanged. Configured API mode still requires verified service/endpoint/privacy configuration and an open event, validates consent, retains idempotency/timeout/error behavior, and accepts only an actual successful `{status:"confirmed",reference:"…"}` response. No ticket ID, payment or entry permission is invented. Configured external mode retains the official-service handoff. No participant data is stored locally by the preview.

### Gallery

The main gallery reuses the existing verified-media gate and full-screen viewer. Rights, credit and verified source are required before media appears. Images retain lazy loading/srcsets; videos load on viewer entry with native controls and are released on exit. The contact sheet provides filterable, explicitly labeled printed placeholders while approved media is missing. Instagram is an outbound source link only; nothing was scraped or rehosted.

No real festival media was supplied, so actual festival image/video playback cannot be claimed. The viewer was exercised with browser-only image fixtures. Existing video lifecycle unit tests also pass.

## File map

| Files | Responsibility |
| --- | --- |
| `index.html`, `about/index.html` | New editorial compositions and semantic static narrative |
| `events/index.html`, `register/index.html`, `schedule/index.html`, `gallery/index.html` | Dedicated redesigned page compositions |
| `experiences/index.html`, `campus-map/index.html` | Shared stylesheet/static-fallback hook only; existing gateway and temporary campus content retained |
| `src/festival/site.js` | Shared chrome, page loading and abort lifecycle |
| `src/festival/Motion.js`, `motion-config.js` | Opening, scroll score, pointer/pass motion and cleanup |
| `src/festival/frame.css` | New visual system, native transitions, responsive and reduced-motion alternatives |
| `src/festival/EventData.js`, `data/festival-events.json` | Central data adapter and owner-confirmed title records |
| `src/festival/Events.js` | Wall, filters, URL details, history and schedule |
| `src/festival/Registration.js` | Draft pass, validation and existing service adapter |
| `src/festival/Gallery.js` | Contact sheet shell and pending-art treatment around existing viewer |
| `scripts/verify-frame2*.mjs`, `capture-frame2.mjs`, `tests/festival-frame2.test.mjs` | Development-only verification and captures |

No framework, bundler or production dependency was added. The real `logo.png`, existing licensed Anton font and actual World screenshot are reused. New poster/print artwork is CSS geometry. No external visual asset was downloaded.

## Actual verification

- `npm test`: **144 passed, 0 failed**. Includes existing vehicle/120 km/h, Auto Drive, campus, store, registration and media regressions, plus three new data/draft/submission-guard tests.
- `node scripts/verify-frame2.mjs`: **14 browser checks passed**. Opening/scroll, event search/reset/detail/history/direct URL/reload, pass validation and disabled production submission, shared pending schedule, gallery filters, mobile menu/events/pass review-return, reduced motion and no-JavaScript home narrative.
- Eight desktop routes: **zero automated WCAG A/AA/2.1 AA violations** in axe. This is an automated scan, not a complete accessibility certification.
- Browser-only fixtures exercised the existing confirmed-response API contract and approved-image viewer (next, Escape, focus return). They do not configure a real service or publish fictional content.
- Six principal pages checked at 390×844 touch. Additional layout checks covered all six at 1280×720 desktop, 768×1024 touch and 1024×768 touch: **no horizontal overflow or page errors**. Tablet touch uses the static narrative instead of desktop pinning.
- World smoke test loaded the actual car and city, skipped the intro, and disposed its loop: zero reported errors; pending frames, canvases, geometries, textures and audio nodes returned to zero. This phase did not manually re-drive every destination.
- Read-only Git comparison against the checkpoint confirmed **no changes** in `world/`, `src/city/`, `src/campus/`, `assets/`, `data/programme.json`, `data/registration.json` or `data/media.json`.

The in-app browser native bridge was unavailable; the project's isolated headless Brave/Playwright harness provided actual browser rendering. GSAP CDN imports were supplied by the installed identical-version local modules for repeatable offline tests. Live CDN delivery, real registration, physical iOS/Android behavior and Safari-specific transition behavior remain unverified.

## Visual review and artifacts

`artifacts/frame2/` contains before/after desktop screenshots, six full mobile-page screenshots, detail/manifesto/poster views, compact desktop/tablet views, browser/layout reports and `opening-and-scroll.webm` (a real browser capture encoded with MediaRecorder). First-five-second review, scroll review and responsive inspection drove refinements to headline contrast, highlight dimensions, logo/caption placement, compact controls, mobile form order and the static fallback layout.

`performance-sample.json` records a local unthrottled 1280×900 headless diagnostic. The captured run reported CLS 0, no sampled >50 ms long tasks, 18 resource entries, approximately 0.8 MiB decoded resource bodies, and no Three.js/GLB/NPC requests. LCP was approximately 0.45 seconds in this local harness. These values are not production-network benchmarks or real-device FPS claims.

## Remaining production inputs

Official event briefs/timetable/venues/fees/prizes, verified registration service/privacy configuration, and approved media with usage rights/credits are still required. Their absence no longer leaves the page design unfinished. Physical mobile and cross-browser testing should precede release. Deployment has not been performed.
