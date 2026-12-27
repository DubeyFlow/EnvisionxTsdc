# ENVISION — official event integration

Implemented locally · 13 December 2026 · not deployed

## Result and source of truth

`data/festival-events.json` is now the single public programme source for the homepage, Events/detail routes, Schedule, Registration, Event Map, World phone and dynamic billboards. It contains **14 unique events and 17 day listings**. The public loader no longer merges the empty legacy programme into current content; historical adapters remain for compatibility.

The organiser-supplied brief is the authority. No festival dates were inferred from diary stationery. Calendar dates, times, venues, floors, rooms, fees, prizes, most rules, eligibility and coordinator details remain null or explicitly pending.

Before changes, source/data, registration service, test contract and edited page markup were backed up in `backups/official-events-2026-12-13/`. No Git reset, model download, city-layout replacement or deployment occurred.

| Day 1 — listing order only | Day 2 — listing order only |
|---|---|
| Life Size Ludo | QR Hunt — Phase II |
| QR Hunt — Phase I | Inkspiration |
| Among Us | BGMI |
| Startup Autopsy | FIFA |
| Vibe Not Brain Rot | Street Fighter |
| Bug Bash | Escape Room — tentative |
| Back to Pavilion | Life Size Ludo |
| Escape Room — Genjutsu | CSI Got Latent |
| Valorant | |

QR Hunt has one event ID with two phase records. Life Size Ludo has two sessions. Escape Room is confirmed for Day 1; only its Day 2 session is tentative. FIFA and Street Fighter are separate records.

Confirmed details are represented accurately: Among Us is the actual video game; Startup Autopsy analyses failed startups; Vibe Not Brain Rot builds a game or website through vibe coding; Back to Pavilion explicitly prohibits AI; Valorant is 5v5 with a five-player team draft; BGMI is Squad with no invented squad size. CSI Got Latent displays Keshav, Chetan, Kartavya and Prince, no faculty judges, and both required advance registration and pre-event submission steps.

## Data architecture and editing

Each event has stable `id`/`slug`, actual category, broader navigation groups, short/full descriptions, replaceable artwork metadata, day IDs, phase IDs, session records, participation format, team size, registration configuration, rules, eligibility, prizes, coordinators, status and editorial featured flag. Unknown values remain null. Featured is an editorial homepage selection, not an organiser competition classification.

- Edit `data/festival-events.json`, not component markup. All public programme consumers use `loadEvents()` from `EventData.js`.
- Keep `id`/`slug` stable to preserve detail and registration links. Actual categories and the broader navigation groups are separate; the UI groups do not rename official categories.
- Use `sessions[].dayId`, `phaseId`, `listingOrder` and per-session `status`. `listingOrder` is a display order, never a time claim.
- When confirmed, populate `days[].date` and full timezone-qualified `sessions[].start`/`end` timestamps. Sessions are the canonical timetable fields. `EventSchedule.js` sorts known times chronologically, keeps simultaneous starts and places untimed entries afterwards.
- Venue labels may be strings or structured objects. For the future map, use verified floor/location records in `data/event-map.json` and event-to-location IDs. Floors use `id`, `label`, `status:"verified"`, `imageUrl`; locations use `id`, `floorId`, `label`, `status:"verified"`, normalized `x`/`y` in `[0,1]`; links use `eventId`, `locationId` and optional `dayId`.
- Actual verified plan images and coordinates activate the floor selector and markers. The accessible location list works without a plan. Image failure returns to the list; no fictional city coordinates are reused as college venues.

## Pages and interactions

The existing `/events/?event=<slug>` architecture now provides a dedicated detail experience for all 14 events; no duplicate static event pages were created. The page includes the confirmed description, days/phases, format, rules, pending fields, registration action and related-event links. Existing direct URLs, history and Return to City remain supported.

Original SVG compositions give the events different identities: Ludo geometry, abstract signal patterns, an orbital composition, startup dossier/chart, playful remix art, debug fragments, design blueprint, perspective illusion, tactical forms, sketch construction, squad geometry, football pitch, versus graphic and performance stage. These are original graphics, not publisher artwork or real QR clues. The official ENVISION logo and existing licensed typography remain unchanged.

Events offers search, Day 1/Day 2 and six broader category filters. Schedule provides both day tabs, all 17 listings, correct QR phases, repeated Ludo and tentative Escape Room. It explicitly labels missing times and states that listing order is not chronological. Venue navigation appears only when venue information exists.

The homepage features six editorial selections and category discovery, with links to the complete programme. The World phone displays the programme count and links to Events, Schedule, Registration and the real-campus Event Map alongside its separate City Map. Existing billboards rotate through the central event names/art, day labels, pending times and official logo at the existing bounded update cadence. No participant information reaches public billboards.

The excessive shader was already reduced in the previous milestone. This update preserves the subtle hero effect and uses native SVG/CSS motion for event posters. Events no longer imports homepage Three.js solely for poster effects, and generic shader art can no longer cover the new event-specific SVGs. Reduced-motion support remains.

Optional interactions include the Ludo graphic dice, reversible Vibe remix toy, CSI stage reveal and a persistent fictional QR art fragment. The latter explicitly unlocks no competition clue or qualification and is acknowledged in the phone's fragment view. Existing city Lost Fragments, Secret District, graffiti, System Breach, honest credits and playable arcade remain accessible without gating festival information.

## Registration and service boundary

The existing registration service and external-form contract are preserved. All production registrations remain **Opening Soon**, because no verified backend or form has been supplied. No draft is a receipt, no submission is stored in localStorage, and no successful registration is simulated.

Valorant supports a five-player preparation draft; BGMI supports a team-name draft while explicitly leaving squad size/roster requirements pending. These are preparation fields, not invented official requirements. Live team submission is blocked unless a service explicitly supports `teamPayloadSchema:"envision-team-v1"`. That opt-in contract adds `team:{name,members}` to the existing participant payload and validates the confirmed team size. It still requires the service to return `status:"confirmed"` and a reference. Organisers must approve final field requirements before enabling it.

CSI Got Latent has a dedicated pre-event section in its detail and registration views. Actual form fields, URL, submission requirements and judging format remain pending. The UI does not invent a submission form. Verified per-event registration URLs (`registration.verified`, open status, safe URL) and verified pre-submission URLs can be connected through `RegistrationContext.js`; the existing global registration service configuration remains supported.

## Store mapping

| Existing store | Actual destination | Current browser result |
|---|---|---|
| ENVISION HQ | `/about/` | Entry/page/same bay and cockpit return passed |
| Event Arena | `/events/` | Passed; current official programme visible |
| Registration Hub | `/register/` | Passed; actual submission disabled pending service |
| Campus Navigation Center | `/campus-map/` | Passed; real-campus Event Map directory |
| Schedule Station | `/schedule/` | Passed; new two-day programme |
| Media Garage | `/gallery/` | Passed; approved-media gate preserved |
| Game Arcade | `/arcade/` | Passed; original games preserved |
| TSDC Building | `/college/` | Passed; existing college information |

No Team or Contact store exists in the current city. No new physical destination was invented. The centralized store registry, deliberate stopped entry, render pause/disposal, validated session restoration and direct Quick Browse routes are preserved.

## Actual testing and evidence

- Full unit suite: **154 passed**, zero failures. Two additional team-contract tests were added afterwards; the final focused event/registration suite passed **8 tests**. Those contract tests use synthetic responses only and do not assert a production backend exists.
- Event browser suite: **7 groups passed**, all 14 detail routes/art checked, no captured console/page errors. It verifies filter intersections, all 17 listings, special event facts, team/CSI draft states, Map search/selection, five mobile page/detail layouts, phone and billboard data consumption.
- Store regression: **all eight stores passed** actual Enter-button navigation and return-position/cockpit checks. Its nine groups also passed routing/cancel, safe HQ travel, fragment persistence/reward, arcade mount/exit, graffiti/credits, mobile map/phone and theme reset. No captured errors; disposal measured zero pending frames, canvases, geometries, textures and continuous city-audio nodes.
- Four automated WCAG A/AA scans reported zero violations: Events, Schedule, CSI registration and Event Map. These complement functional checks and are not a complete assistive-technology audit.
- Final captures verify decoded branding, original poster art and no broken images. A request-intercepted **test-only** plan/venue fixture verified automatic floor-image/normalized-marker activation and selection; no fixture was written to production data.
- Optional QR fragment persistence and Vibe remix/reset were browser-tested. Final homepage, Events, CSI detail and Valorant registration layouts fit **320px and 390px** viewports without horizontal overflow.
- Preservation verification matches all nine original intro source hashes plus the prior protected asset/driving records. No city asset, character, collision/controller tuning or original intro source/audio was changed.

Evidence: `artifacts/official-events/report.json`, `capture-report.json`, decoded `final-*.png` and mobile screenshots; `artifacts/official-events-unit.txt`, `official-events-final-unit.txt`; current store results in `artifacts/functional-world/report.json`. Tests use the existing isolated Brave/Playwright harness with local Three.js/GSAP mirrors. Physical mobile devices, Safari/Firefox, live CDN delivery and a production registration service were not certified. No new FPS claim is made.

## Files changed

- Central data and UI: `data/festival-events.json`; `src/festival/EventData.js`, `Events.js`, `EventMap.js`, `Registration.js`; new `EventSchedule.js`, `EventArtwork.js`, `OfficialEvents.js`, `OfficialEventMap.js`, `RegistrationContext.js`, `EventToys.js`, `official-events.css`.
- Runtime integrations: `src/city/WorldExperience.js`, `src/city/content/RegistrationService.js`; `src/festival/network/Network.js`, `WarpSurface.js`, `network.css`.
- Stylesheet links on existing Home, About, Events, Registration, Schedule, Gallery, Campus Map, Experiences, Arcade and College HTML files; Events' programme status label updated.
- Tests/scripts: updated `tests/festival-frame2.test.mjs`; new `tests/official-events.test.mjs`, `official-registration.test.mjs`, `scripts/verify-official-events.mjs`, `capture-official-events.mjs`.

## Organiser confirmations still needed

Calendar dates/edition, session times, venues/floors/rooms/plans, fees, prizes, detailed rules and eligibility, coordinator contacts, most formats/team sizes, final approved artwork, working registration service/privacy information and CSI's form fields/URL/submission requirements/judging format. Day 2 Escape Room still needs confirmation. Production gallery media and technical-team credits remain pending from earlier milestones.
