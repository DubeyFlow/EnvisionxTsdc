# ENVISION — functional World and interactive experience

Implementation report · 13 December 2026 · local only, not deployed

## Audit and resulting architecture

The existing World has eight destinations, a connected road graph, A* Auto Drive, car physics/collision proxies, chase/cockpit cameras, mobile pedals, settings, billboard infrastructure and three original browser games. No Contact or Team building exists. Their identities were not invented or added.

The main connection defect was that stores opened the older `StoreViews` panels. Those panels read the empty legacy programme, while the current website uses the centralized programme/confirmed-title merger. This made store Events and Registration inconsistent with the website. The campus route was a static announcement; the arcade and college had no dedicated current website routes.

Stores now use a single `StoreRegistry.js` for their actual page URLs and descriptions. `WorldExperience` connects that registry to the existing app, input gates, minimap, roads, collision validation, scene and render loop. Existing legacy panels remain available for the isolated historical tests; the normal World and graphics-failure paths navigate to the actual website routes.

Before editing, the prior city, festival source, World markup and campus page were copied to `backups/functional-world-2026-12-13/`. Existing unrelated working-tree changes were preserved. No repository reset or city-model replacement was used.

## Store-to-page mapping and browser results

| Existing store | ID | Actual route | Result |
|---|---|---|---|
| ENVISION HQ | `hq` | `/about/` | E entry, page, same bay and cockpit return passed |
| Event Arena | `events` | `/events/` | Same; confirmed BGMI record visible |
| Registration Hub | `registration` | `/register/` | Same; pending submission remains disabled |
| Campus Navigation Center | `campus` | `/campus-map/` | Same; Event Map directory loads |
| Schedule Station | `schedule` | `/schedule/` | E entry, page, same bay and cockpit return passed |
| Media Garage | `media` | `/gallery/` | Same; honest pending-media archive |
| Game Arcade | `arcade` | `/arcade/` | Same; existing playable game catalogue |
| TSDC Building | `tsdc` | `/college/` | Same; existing college information and source links |

Approach highlights remain attached to the actual entrances. Stopped entry shows the store name, short description and existing E/mobile Enter action. Passing or moving through a zone does not navigate. Duplicate navigation is locked. Entry stops movement/rendering, releases pointer lock if present, and opens the full website page in one action.

Every page in a World session exposes **RETURN TO CITY**. Session storage retains vehicle pose, camera position/target/FOV/mode and discovery/fragment progress. Return stops velocity and validates the full vehicle footprint against the existing road/collision system. Invalid poses fall back to a nearby valid road position. The original intro and old World tour do not replay. A full page navigation releases the prior renderer; return creates the existing World runtime and restores its session rather than preserving a hidden GPU scene.

## Implemented interactions

- **Event Map:** the existing `/campus-map/` route now offers event search, category filtering, venue status and event links. `data/event-map.json` separates real-campus floor/location/event references and future model slots from fictional city coordinates. All real locations remain empty pending official supply.
- **Expanded city map:** click/tap the existing minimap or map action. Roads, building core footprints, stores and player direction use existing world coordinates. Marker colors distinguish discovered locations and selection. The HTML destination list provides keyboard-accessible selection.
- **Waypoints:** selection highlights a world-space ring and map destination, displays approximate distance/direction and starts the existing physical A* Auto Drive. Escape cancels; manual controls retain their existing override. Arrival never opens a page.
- **Phone:** P or its visible mobile button opens a focused modal and pauses movement/rendering. Events, Schedule, Registration and Gallery open their real pages; City Map, discoveries, fragments, settings and arcade perform their named actions inside the device.
- **Fast travel:** discovered stores expose travel to their predefined bays, validated against collision proxies before moving. The brief transition respects reduced motion and safely handles cancellation.
- **Billboards:** existing Event Arena, Registration Hub and Schedule Station screens receive bounded CanvasTexture updates with confirmed titles, opening-soon and TBA messages. Existing architecture, sign meshes and other billboard artwork remain. No new renderer or model download is involved.
- **Lost Fragments:** five golden signals sit above reachable existing road bays. Stop, then F/tap Collect. The records cannot be collected twice through the interface. Local progress unlocks the Secret District overlay, an original brand composition and explorer badge. Its messages are explicitly optional fiction.
- **Graffiti and credits:** a separate small tag by HQ opens a reveal and credits experience. Source/asset credit links are retained; missing developer and current organiser names are stated as unavailable, not invented.
- **SYSTEM BREACH:** four rapid activations of the footer signal mark unlock a temporary brand-compatible treatment, with an obvious restore button. The optional reward overlay can also toggle its visual treatment. Content and registration are unaffected.
- **Arcade:** the existing Reflex Riot reaction challenge, Keyboard Chaos and Campus Run are reused on the dedicated page and in the phone. Their start/restart, score, local-best and desktop/touch controls are preserved. Game disposal runs when leaving the device/game.
- **Settings/audio:** original synthesized interface sounds are gesture-enabled and muted by default. Interface volume and effect preference persist locally. Existing graphics-quality, reduced-motion and city audio controls remain; the original cinematic audio is unchanged.

The homepage displacement was reduced substantially: the radial displacement coefficient changed from `.38` to `.08`, with target strength `.28` instead of `.85`. Essential type and the official logo remain DOM images/text. Existing selective GSAP frames and event-filter masks remain. Native cross-document transitions produced Chromium abort diagnostics when crossing the World boundary, so they are explicitly disabled; short CSS page-entry masks and same-document event transitions remain, with reduced-motion fallbacks.

## Actual verification

- Full unit suite: **151 passed, zero failed** (`unit-tests.txt`). This includes the existing 120 km/h vehicle configuration, collisions, safe reset, A* routes from multiple starting positions, input/mobile gates, camera rigs and registration safeguards. After final failure-path changes, the 18 intro/session tests passed again (`final-unit-tests.txt`).
- Main browser suite: **9 groups passed, no captured console/page errors**. It tested every store through its real Enter button, real page and return link; position/cockpit preservation; map routing/cancel; HQ fast travel; fragment persistence/reward; arcade mounting; graffiti/credits; theme reset; and touch phone/map controls.
- Focused browser suite: **4 groups passed, no captured errors**. Moving entry is rejected; the phone stops the city loop; Reflex Riot starts and a keyboard hit scores; gesture sound/mute, volume/effect persistence and Event Map search work. The scoring check fixes the random target in the test context only.
- Final browser checks: **3 passed**. Updated mobile phone opens and passes its automated accessibility scan; interrupted fast travel clears its transition; graphics loss disposes the extension and Quick Browse still reaches the real Events page.
- Automated WCAG A/AA scans: **zero reported violations** on Event Map, College, Arcade and the mobile phone dialog. These are automated checks, not a complete assistive-technology audit.
- Cleanup measurement: city loop stopped, pending frames **0**, canvases **0**, renderer geometries/textures **0**, continuous city audio nodes **0** after disposal.
- Preservation: all **9 original intro source hashes** and **17 protected asset/driving records** match the earlier backups. No city models, character models, original intro assets or official logo were changed.

Tests used the existing isolated Brave/Playwright harness with local mirrors of the project's Three.js/GSAP versions. The in-app browser bridge was unavailable earlier in this conversation. Physical phones, Safari/Firefox and live CDN delivery were not certified. No FPS target is claimed for this update. Collection testing placed the car at each configured bay through the test hook; it did not manually drive five discovery trips. Browser fast travel was exercised at HQ; the unit suite validates clearance of all eight bays. Gallery page access was tested; no new approved media exists to test as production festival photography.

## Changed and added files

New runtime/data: `src/city/StoreRegistry.js`, `WorldSession.js`, `WorldExperience.js`, `world-experience.css`; `src/festival/WorldReturn.js`, `EventMap.js`, `network/BreachMode.js`; `data/event-map.json`; `arcade/index.html`; `college/index.html`.

Updated runtime/pages: `src/city/CityApp.js`, `CityHUD.js`, `DestinationManager.js`, `main.js`, `billboards/BillboardManager.js`; `src/festival/site.js`, `network/Network.js`, `network/InterfaceSound.js`, `network/WarpSurface.js`, `network/network.css`; `world/index.html`; `campus-map/index.html`.

Verification: `tests/world-session.test.mjs`; `tests/intro.test.mjs` now injects a null extension factory into the old scene stub, preserving its isolated assertions; `scripts/verify-functional-world.mjs`, `verify-functional-extras.mjs`, `verify-world-final.mjs`, `verify-world-preservation.mjs`.

## Evidence and remaining content

Reports and screenshots are under `artifacts/functional-world/`: `report.json`, `extras-report.json`, `final-report.json`, `preservation.json`, unit logs, all eight `store-*.png` captures, `city-map.png`, `mobile-map.png`, `mobile-phone.png`, `arcade.png` and `secret-district.png`.

Official programme details, real campus plans/venues, current team names and approved gallery media still await supply. Registration submission stays disabled until an actual service is configured; the existing contracts and validation were not replaced, and no success is simulated. No new external assets or services were downloaded or deployed.
