# Phase 8 — Interactive campus map

Implemented locally on 13 November 2026. No deployment. The Campus Navigation Center remains the existing physical city destination, guarded by the same stationary-zone entry and return state machine. The fictional district is separate from this campus viewer.

## Implemented

- Dedicated campus module with multi-building/floor selection, image-backed plans or an explicitly labelled demonstration schematic.
- Normalized rectangle/polygon room hotspots, room information, selection highlighting and keyboard-accessible directory.
- Search across all floors by room name/ID, department/group, alias or linked event.
- Venue markers with a toggle and separate demonstration/verified publication rules.
- Bounded, cursor-anchored smooth zoom, drag pan, two-pointer pinch/pan, fit/reset and keyboard navigation.
- Configurable floor image URLs and device-local raster preview. Preview hides unaligned hotspots, remains unverified and is discarded safely.
- Floor/room sharing links; initial links and in-page history changes resolve in the same mounted viewer without reloading the website or city.
- Structured exterior/floor/room GLB slots, geometry IDs, scan/coordinate metadata, optional lazy model catalog and room-view handoff hook. No model is required for 2D use.

The data preserves the existing prototype's **3 buildings, 7 floors and 33 room IDs**. All remain demonstrations. Normalization includes the complete prototype extents, including a legacy stair-core room that extended beyond its old nominal shell. This conversion does not establish accurate TSDC geometry.

No actual TSDC floor images, surveyed rooms, real department positions, confirmed campus event venues or scans were supplied. No such assets were invented or downloaded. The current D marker is expressly a demonstration, and real programme events cannot attach to demonstration rooms.

## Changes

| File | Purpose |
| --- | --- |
| `data/campus-map.json` | Schema 2, normalized floor/room geometry, references, statuses and future models |
| `src/campus/map/CampusData.js` | Validation, indexed identities, search, route resolution and venue publication gates |
| `CampusLinks.js` | Canonical room/floor URL parsing and generation |
| `MapTransform.js`, `MapViewport.js` | Image-space transforms, smooth on-demand motion, gestures, bounds and cleanup |
| `LocalPlanImage.js` | Validated local raster decoding and object URL lifecycle |
| `CampusMap.js`, `campus-map.css` | Viewer interface, room directory, sharing, image states and responsive layout |
| `CampusModels.js` | Optional injected lazy GLB catalog; null/planned files never load |
| `src/city/StoreViews.js` | Campus module mount/disposal replaces the former metre-based UI method |
| `src/city/DestinationManager.js` | Room/floor deep links through the persistent store router |
| `index.html` | Campus-specific stylesheet loading |
| `scripts/serve.mjs` | Correct JPEG/AVIF image MIME types for configured plan assets |
| `tests/campus-map.test.mjs` | Campus data, gesture, UI, lifecycle, deep-link and complete simulated interaction tests |
| `CAMPUS_MAP_GUIDE.md`, README, content guide | Configuration, future scan contract and testing limits |

The original campus prototype metadata and independent reference pages are preserved. City roads, vehicle mechanics, cameras and store-content systems are not rebuilt.

## Verification completed

**74 tests pass**, including **15 new campus tests**. The suite exercises all floors, all 33 normalized rooms, cross-floor/group/marker search, image/polygon alignment math, mouse pan, simulated two-pointer pinch, wheel/button animation settling, keyboard/focus, marker visibility, reset/fit, room/floor links, invalid links, preview cleanup and optional model ownership.

The complete integration test drives the real simulated car along the existing road graph to the Campus Navigation Center, stops, enters through StoreFlow, mounts the real DOM viewer, interacts with it, exits through the real manager and restores the exact car/camera snapshot. Existing tests also cover all eight store pages/Quick Browse entries, car/camera/navigation and single-loop regressions.

All **76 JavaScript files** pass syntax checks; content JSON validates and root IDs remain unique. Campus CSS parses successfully. HTTP checks return **200** for the root, campus data, viewer/viewport/model modules and stylesheet.

DOM tests simulate pointer/canvas/browser facilities. They are not a real touch-device or rendered-pixel test. The supported live browser connection again failed to initialise, so no live browser, device frame rate, native touch-capture or visual alignment result is claimed. Actual college-approved plan accuracy cannot be tested until the files and room information exist.

## Handoff

Use [CAMPUS_MAP_GUIDE.md](CAMPUS_MAP_GUIDE.md) to replace demonstration images/hotspots together, configure verified event-room relationships and prepare future LiDAR/Blender GLBs. Local image preview is temporary and never publishes or verifies a floor. The 3D hook/catalog are prepared interfaces; a full real 3D campus and its transitions remain future asset-dependent work.

Stop point: Phase 8 functionality and automated validation. Real desktop/mobile visual sign-off and college-supplied floor/scanned assets remain pending. No later milestone or deployment was started.
