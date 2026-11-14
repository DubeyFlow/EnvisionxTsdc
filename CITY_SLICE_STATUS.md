# ENVISION — Current status / Phase 5

The canonical entry is `index.html`: the full-screen city boots directly, with immediate Free Drive after engine startup. No old landing page has been restored. `city.html` remains a compatibility entry only.

## Eight physical destinations

ENVISION HQ (About), Event Arena (Events), Registration Hub (Registration), Campus Navigation Center (Campus Map), Schedule Station (Schedule), Media Garage (Gallery), Game Arcade (Mini-Games) and TSDC Building (College Information) now share one complete registry and interaction system.

Each has distinct replaceable graybox architecture, a 3D sign, a recessed/open entrance, an aligned entrance anchor/camera, a marked safe bay, a speed-gated interaction zone and a connected driveway. All eight corresponding views are full-screen, responsive sections.

## Interaction contract

- Passing a store tints its sign subtly and may show a label; it never forces a stop or opens a page.
- Eligibility requires the configured zone and absolute speed ≤0.22 m/s.
- E, Enter and the mobile button revalidate eligibility.
- Auto Drive stops and presents the same prompt; it never enters automatically.
- Entry captures the car/camera, clears controls, transitions to the entrance, then opens only that section.
- Exit reverses the transition, restores the same car pose/camera mode with zero speed, and resumes the existing renderer/session.
- Escape or route changes can cancel an entrance transition without revealing stale content.
- Reduced motion uses instant transitions; Quick Browse opens the same views without relocating the car.
- Browser Back/Forward and browser-cache restoration do not force document reloads.

## What is temporary or missing

All final landmark GLBs, car/cockpit art, shared production material/vegetation/prop/lighting/audio assets and authentic college photographs/plans/scans are absent. The runtime art is explicitly temporary. The TSDC pavilion is fictional and campus floor tools use labelled prototype data. Official event/registration data is not fabricated.

See [PHASE5_REPORT.md](PHASE5_REPORT.md) and [ASSET_MANIFEST.md](ASSET_MANIFEST.md) for exact filenames and missing source requirements.

## Verification

33 offline automated tests pass, including all eight store loops, the 64-trip route matrix, continuous eight-store visits, pass-by/moving-entry rejection, Auto Drive stop-only behavior, interruption/queued navigation, car/camera preservation and the single-pending-frame scheduler.

A separate pinned Three.js r170 CPU check validates all eight mesh builds, sign text, finite vertices, entrance alignment, footprint allowances and material batching. Street batching and car construction/update in both camera modes also pass. The buildings total 3,674 graybox triangles. These are not browser pixels or FPS measurements.

All 50 source JS files and two development scripts pass syntax checks; local imports resolve and root IDs are unique. Local root/new module HTTP checks return 200.

Live browser rendering/mobile verification remains pending because the supported browser bridge could not initialise. Reload [the local root](http://127.0.0.1:8000/) and inspect all eight pass/stop/enter/exit loops, legibility, shadows, touch, forms/games and Back/Forward before visual sign-off.

Phase 5 implementation stops here. No deployment or later phase was performed. The historical correction report and verified recovery archive are retained unchanged.
