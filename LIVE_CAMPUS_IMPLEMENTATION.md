# ENVISION — Live Campus

Implemented locally · 13 December 2026 · no deployment

## Outcome

`/campus-map/` now opens a living, cutaway sixth-floor demonstration with an elevated orthographic camera, furnished classrooms 601–606, animated miniature students and schedule-driven crowds. The existing Campus Navigation Center store still opens this route. Its Return to City link restores the saved vehicle position and cockpit/chase mode without replaying either intro.

**This is not the actual TSDC layout.** The visible floor, demonstration room numbers/positions, furniture and all sample times/allocations are temporary. The page banner, model badge, simulation clock, room panels and event finder identify this boundary. Student counts represent visual simulation actors, never actual attendance.

Official event names/descriptions/formats come from the existing centralized `data/festival-events.json`. None of the official data files, registration configuration, city assets or original intro source were changed. Architecture and demonstration scheduling are separate modules; no second official event list was created.

## Audit and preservation

The existing map route held the official event/venue directory. That directory remains available in an accessible disclosure beneath the model, including when WebGL fails. Existing 2D campus utilities and legacy model adapters remain intact.

The city has two compatible Quaternius skinned characters and verified runtime manifests, but their street wardrobe/scale and animation-mixer ownership are tailored to the playable World. The map uses original procedural, articulated humans with shared instanced geometry instead. No character or architecture download was needed, and none of the city NPC files were edited.

Backup: `backups/live-campus-2026-12-13/` contains the previous map page, festival source, all data, store registry and original intro source hash manifest. Unrelated working-tree changes were preserved; no repository-wide revert was used.

## Architecture

All new runtime files are under `src/campus/live/`:

| Module | Responsibility |
|---|---|
| `floorPrototypeConfig.js` | Prototype dimensions, six room records, wall/window/door positions, door orientation, desk layouts, corridor, stairs/lift, walkable areas, waypoints/edges, actor spawns, gathering slots, camera bounds and device population caps |
| `demoScheduleConfig.js` | Seventeen explicitly fictional room/time allocations referencing the fourteen official event IDs and QR phase IDs |
| `FestivalClock.js` | Day, demo minutes, play/pause, playback speed, reset and Asia/Kolkata clock formatting |
| `EventScheduler.js` | Room states, simultaneous events, prototype/official adapters and verified organiser-status override hook |
| `NavigationGraph.js` | Corridor routing, directed circulation, valid walkable positions and approach paths |
| `CrowdManager.js` | Fixed-step pooled students, ambient walking/waiting, reserved gathering positions, gradual admission/departure, spacing and event-specific participant poses |
| `FurnitureFactory.js` | Shared geometry/material batches for desks, chairs, benches, lab stations and repeated fittings |
| `FloorBuilder.js` | Cutaway architecture, tiles, doors/windows, boards, fans, furniture, railings, visible stairs, lift and notice board |
| `NPCManager.js` | Instanced heads, hair, torsos, articulated arms/hands/legs/shoes; walking, sitting, working, presenting and cheering poses |
| `CameraController.js` | Orthographic framing, smooth focus, wheel/pinch zoom, pointer pan, keyboard controls, bounded movement and quarter-turn views |
| `EventMapScene.js` | Single renderer/loop, picking, projected HTML labels, lighting, quality scaling, visibility/lifecycle and disposal |
| `EventPresentation.js` | Separate demo/official time and status language; scheduled activity never implies live confirmation |
| `LiveCampus.js` | Clock, finder, accessible directory, room information, official-mode guard and responsive interaction wiring |
| `live-campus.css` | Brand interface, model labels, controls, mobile sheet and fallback presentation |

Outside this folder, only `campus-map/index.html` and the campus branch in `src/festival/site.js` were changed for runtime integration. `scripts/verify-official-events.mjs` now expands the retained official directory before testing it. New tests/capture scripts are listed below. The store registry already had the correct mapping and remains byte-identical to the backup.

## Floor and camera

The prototype has a central circulation corridor and two rows of three rooms. Interiors include tiled floors, open doors/frames, windows, desks, chairs, teacher desks, whiteboards, computer stations, a small performance area, puzzle-room storage, fans, room signs, notice sheets and railings. Roofs are omitted. Camera-facing walls lower while other walls retain depth; glazing remains lightly transparent.

Warm daylight, rough standard materials, restrained blue/yellow signage, hemisphere fill and shadow-map contact shadows give a miniature architectural presentation. No bloom, particles, nightclub lighting or post-processing chain was introduced.

The orthographic camera starts around 45° azimuth / 40° elevation and fits the whole floor. It supports mouse wheel, drag pan, mobile pinch/drag, reset/fit, room focus and predefined quarter-turn rotation. Keyboard arrows pan, +/− zoom and 0 resets. Pan and zoom are bounded. Mobile selection returns the model into view and moves the selected-room composition above the bottom sheet.

Room selection uses raycasting against room footprints or equivalent HTML room buttons. Labels prioritize active rooms, collapse secondary information at overview scale and avoid overlapping visible label rectangles. The event finder and accessible directory remain independent of picking.

## Crowd and activity model

Default pool caps are 46 on capable desktop, 24 on touch devices and 18 on devices reporting limited CPU concurrency. These are configurable visual budgets. A subset sits inside rooms; other students circulate, wait, approach entrances and watch/cheer. No per-student GLB or AnimationMixer is loaded.

The corridor uses directed circulation. Gathering slots sit outside the central walking strip. Admission is gradual, one pending approach per room; outer/back positions fill before inner/front positions. Front positions clear first on dispersal. Movement checks minimum spacing and stays in configured walkable areas. The existing pool is reused throughout.

Gaming participants sit at stations; creative participants have working-arm motion; presentation/performance rooms use a pooled presenter/performer; puzzle participants stand in the room's clear aisle. The QR demonstration leaves ordinary corridor walking, with no actual clues or unverified hunt route.

Changing day/time immediately updates room status, markers, selected-room information and target allocations. Characters then walk towards or away from the changed targets. The clock can remain paused while students continue ambient motion, or student motion can be paused separately. Reduced motion disables ambient movement by default and makes camera changes immediate. The simulation pauses while the model is off-screen or the document/menu hides it.

## Demonstration acceptance sequence

1. Open `/campus-map/` in **Prototype simulation** and select **Day 2**.
2. Set **09:45**: BGMI is upcoming in **demo Room 602**; normal circulation remains.
3. Set **10:15**: BGMI, FIFA and Inkspiration are simultaneously active demonstrations. Spectators gradually walk to their reserved entrance positions. Seated participants and room markers identify the activity.
4. Select Room 602 or search BGMI and choose **Find demo room**. The panel uses the confirmed BGMI description and Squad format, while labeling 10:00–11:00 and Room 602 as demonstration allocation.
5. Set **13:55** to finish all Day 2 examples and observe gradual dispersal. Setting **11:20** specifically completes BGMI while later demonstrations may be active elsewhere.
6. Select **Day 1 / 10:15**: Room 602 now shows the actual Among Us video-game event; Startup Autopsy and Vibe Not Brain Rot also have simultaneous demonstrations.

These times are test values only. The official programme's dates and session times remain null.

## Official-mode readiness and data boundary

Official mode currently hides the demonstration architecture and stops its renderer after the placeholder frame. It shows venue-pending information and never directs visitors to fictional rooms.

To integrate the real floor, replace the prototype configuration with verified room/wall/door/window/furniture geometry, valid walkable/navigation data and crowd approach/gathering positions. Set `source.verified` only after verification. Stable room IDs must match official `sessions[].roomId` or verified `data/event-map.json` location references. Actual timezone-qualified session timestamps drive official scheduled states using real time; display formatting uses Asia/Kolkata.

`EventScheduler.setLiveStatuses()` accepts verified `{sessionId,eventId,status,verified}` records for a future organiser-controlled feed. Only a verified `live` override produces organiser-confirmed live status. No feed or backend was invented or connected.

`futureModels` reserves model-reference slots. Importing, aligning and optimizing real scan/GLB assets is future work; this prototype does not claim to load those models automatically. Verified irregular floor outlines, actual furniture placements and route clearances still require authoring/validation against supplied plans.

## Actual verification

| Check | Result |
|---|---|
| Full existing/new unit suite | **163 passed**, zero failed |
| Campus unit coverage | Data separation, all 17 references, clock, phase/day/tentative states, official scheduling/live overrides, route reachability, spacing, gathering/dispersal and varied earlier activity durations |
| Initial browser suite | Four groups passed; one renderer, orthographic overview, simultaneous events, Room 602 selection, finder/camera/clock and official-mode guard; no captured errors |
| Extended browser suite | Eight groups passed; crowd sequence, day changes, actual ray picking, wheel/drag/rotation, pause/resume, cleanup, touch pinch/pan, mobile sheet, fallback and real Maps Store return loop; no captured errors |
| Official website regression | Seven groups passed, all fourteen detail routes checked, event/schedule filters, team/CSI registration guards, directory, phone/billboards and mobile layouts retained; no captured errors |
| Automated accessibility | Desktop and mobile campus scans: zero reported violations. Four website-route scans also reported zero. These are automated A/AA checks, not a complete assistive-technology audit |
| Final layouts | 1440px, 390px and 320px captures passed, with no horizontal overflow and working room selection |
| Resource cleanup | Loop stopped; pending RAF 0, canvases 0, renderer geometries 0, textures 0 |
| Preservation | All backed-up official data files, original intro source hashes and store registry unchanged; protected existing asset/driving records also match |

The crowd browser check observed real approach over a short interval, then accelerated longer travel through the same fixed-step simulator. It recorded 1 reserved / 0 gathered before BGMI, 3 / 0 during early approach, then 24 / 24 across three active demonstration rooms. The pool remained fixed and dispersed afterwards. This is an internal test of simulated actors, not attendance reporting or a recording of a full real-time festival sequence.

A local headless diagnostic on ANGLE/NVIDIA RTX 3050 sampled 180 frame intervals: median about 6.9 ms, p95 about 7.1 ms; the sampled view used 75 draw calls and approximately 26k triangles. Draw calls vary with camera/culling. These are development diagnostics, not physical-device FPS certification. Resolution is capped and may lower after a slow initial sample; low quality disables shadows. Device-dependent population caps are chosen at initialization.

Tests used the existing isolated Brave/Playwright harness and local mirrors of the project's Three.js/GSAP versions. Touch gestures were automated pointer events, not physical-phone tests. Safari/Firefox, physical midrange phones, assistive technologies and production-network/CDN conditions still need testing. The original intro was protected by hashes and existing tests, not reauthored or retimed.

## Evidence, commands and remaining inputs

`artifacts/live-campus/` contains `report.json`, `extended-report.json`, `final-report.json`, unit logs, overview/approach/gather/disperse captures, final desktop/crowd/BGMI-room images and 320/390px layouts. Scripts: `verify-live-campus.mjs`, `verify-live-campus-extended.mjs`, `capture-live-campus.mjs`. Unit tests: `tests/live-campus.test.mjs` and the existing suite.

Actual floor plan/dimensions, real room numbering, furniture and accessible routes, verified event allocations, calendar dates/times and any organiser live-status endpoint are still required before this can guide visitors around the real sixth floor. Procedural students/furniture remain replaceable prototype art. Registration remains unconfigured and does not simulate success. No deployment was performed.
