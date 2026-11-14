# City entry and store-loop correction

The former root page still ran src/punk/site.js. It loaded an editorial landing page and linked to city.html. Store entry used a small dialog and had no entrance/return transition. Those were the causes of the architectural mismatch.

## Recoverable checkpoint

Before replacement or removal, the complete 89-file project was archived to:

`backups/envision-before-city-entry-correction-20261112.zip`

Every archive entry was SHA-256 compared to its original before editing. All 89 comparisons passed. Archive SHA-256:

`69AE8BFC7251323EC91D7BB17F64EF9C755FA2B2912EC4C9BA2543D71596B91E`

Recover any removed file by extracting the corresponding archive entry. Extract to a separate directory first so current city work is not overwritten. Keep the backup outside public deployment artifacts; the development server source denies backup URLs.

## Current entry and interaction contract

`index.html` boots the full-screen city directly. There is no scrolling homepage, legacy hero, forced Enter button or old navbar. A cinematic introduction is not implemented in this correction; INTRO currently represents engine startup before immediate car control.

`city.html` is an initial compatibility redirect to the canonical root entry. It does not initialise another city. Normal store entry/exit and browser Back/Forward within the application do not reload the document or construct a renderer.

Explicit states: INTRO → CITY_DRIVING / CITY_AUTODRIVE → STORE_INTERACTION → STORE_TRANSITION → STORE_PAGE → RETURN_TO_CITY → CITY_DRIVING.

The two physical stores remain HQ and Campus Navigation Center. Passing them only provides a contextual label. Interaction requires an axis-aligned designated zone and absolute speed ≤0.22 m/s. E, Enter and the Enter Store button all revalidate simulation state. Auto Drive stops and exposes the same interaction; it never opens a page.

Entry captures vehicle state and camera pose/mode, stops controls, moves the existing camera toward the entrance for 0.85 s, and opens only the selected full-screen section. Exit hides that section, reverses the camera transition and restores the same car pose and camera mode with zero speed. Reduced motion uses immediate transitions. Quick Browse explicitly bypasses parking but preserves the current car location.

HQ contains About, purpose, host-college overview and organiser availability information only. Campus contains an interactive demonstration schematic with building/floor selection, room hotspots/directory/search, zoom/fit and prototype room/provisional marker information. No real plans, surveyed rooms or confirmed venues are fabricated.

Other essential sections remain available as dedicated full-screen Quick Browse views; no additional physical landmark milestone was added. Schedule, registration, events and gallery render supplied data or truthful pending states. The three existing action games are reused with corrected keyboard cleanup. College information is separate from About.

## Files changed or added

- Root/UI: index.html, city.html, src/city/city.css.
- Single destination source and state machine: src/city/config.js, src/city/StoreFlow.js (new).
- App/section routing: src/city/CityApp.js, DestinationManager.js, StoreViews.js (new), main.js.
- Camera and contextual interaction: src/city/DrivingCamera.js, CityScene.js, CityHUD.js, InputManager.js.
- Reused game cleanup: src/punk/games/reflex.js, keyboard.js, campusRun.js.
- Development server backup protection: scripts/serve.mjs.
- Tests: tests/store-flow.test.mjs (new), tests/city-simulation.test.mjs.
- Documentation: README.md, CITY_SLICE_STATUS.md, ARCHITECTURE_CORRECTION_REPORT.md (new).
- Recovery artifact: backups/envision-before-city-entry-correction-20261112.zip (new).

## Obsolete files removed

All are recoverable from the verified archive:

1. src/punk/site.js
2. src/punk/site.css
3. src/punk/hero.js
4. src/punk/intro.js
5. src/punk/intro.css
6. src/festival/main.js
7. src/festival/festival.css
8. src/site/base.css
9. src/site/hero.css
10. src/site/sections.css
11. src/site/sections-2.css

The previous index.html is recoverable from the same archive. Existing vehicle mechanics, road graph, collision, resources, legacy campus/room utilities and data were retained. Legacy tools are not the primary website or store routing mechanism.

## Verification

Run `node --test tests/city-simulation.test.mjs tests/store-flow.test.mjs`.

All 27 automated checks pass. They exercise moving/reverse pass-by, stopped prompts, stale-prompt guard, out-of-zone rejection, explicit enter/exit for both stores, transition timing, repeated visits, same car/camera/progress restoration, Auto Drive arrival without entry, Quick Browse preservation, actual camera-rig entrance/return motion, vehicle simulation, collisions, input focus and resource cleanup. Camera/flow tests use renderer-independent adapters; they are not a live pixel/browser test.

The local HTTP root was checked: HTTP 200, city module present, former hero absent. Compatibility entry returned HTTP 200. JavaScript syntax, local imports and duplicate root HTML IDs were checked.

The browser skill was attempted again but could not initialise because its native bridge was unavailable/untrusted. No successful live browser pass is claimed. Before approving another milestone, manually verify the full loop in the running browser: reload the root, drive past both stores, stop in each bay, press E, inspect the full-screen section, Exit Store, then resume in the same car/camera. Repeat with Auto Drive, Enter while moving, reduced motion, mobile controls, Back/Forward and failed graphics/data loading.

No additional city-art, scan or destination-building milestone is included in this correction.
