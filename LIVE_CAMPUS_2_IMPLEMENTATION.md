# ENVISION Live Campus 2.0 · Checkpoints C–G

The main Campus Map at `/campus-map/` now opens the illustrated Level 06 reconstruction. The campus shop and the existing site navigation use the same route. The earlier `/campus-map/level-06/` URL also opens the explorer.

## Try the map

- In **Live mode** the clock shows India Standard Time. The current programme contains confirmed event titles and festival days. Published dates, times and room assignments are still pending, so event search can show **Location to be announced**.
- In **Preview mode**, choose **Day 2 / 10:20** and search for **BGMI**. Select it to focus the demonstration in Room 602. FIFA, Inkspiration and CSI Got Latent are simulated in parallel. Set **09:49** to see gathering, **10:20** for scheduled activity, and **11:18** to see BGMI completed. Play and speed advance the preview clock.
- To see a route, choose a classroom or an event with an assignment. Select **Lift lobby** or one of the two staircase landings under **Route from a known starting point**. The floor path shows the route to a doorway. The estimate uses the provisional hall-based scale.
- Drag or pinch the model. Use Rotate view, Full floor or the keyboard controls when the model has focus. The top-down plan remains selectable in 2D and uses the same finder, schedule and route.

## Organizer configuration

Edit [roomNumbers.js](src/campus/level06/roomNumbers.js) to update signs and illustrative furniture profiles. Change the label mapped to an architectural ID when a classroom number is confirmed. The physical room and existing assignments stay linked to the ID. The same file sets desktop, touch and low-device student populations.

Add approved records to [campus-level06.json](data/campus-level06.json). Its official session override array ships empty. Each record refers to a session ID from [festival-events.json](data/festival-events.json). Use a published local date and 24-hour time in each record. The file is maintained by project editors. The public site has no organizer editing interface.

| Field | Meaning |
| --- | --- |
| `sessionId`, `verified` | Existing programme session ID and explicit organizer confirmation. The latter must be `true` to apply the record. |
| `roomId` | Architectural ID from `roomNumbers.js` or `exam-hall`. Use JSON null to clear an assignment. |
| `date`, `start`, `end` | `YYYY-MM-DD` and `HH:mm` in Asia/Kolkata. `days` may provide a shared date keyed by `day-1` or `day-2`. Use `endDate` for a session ending on another date. |
| `delayMinutes` | Optional positive delay applied to the published start and end. A delayed session without revised timing suppresses crowd admission until timing is supplied. |
| `status` | `confirmed`, `tentative`, `delayed`, `cancelled`, `completed` or organizer-confirmed `live`. |
| `popularity`, `capacity`, `behavior` | Simulation weight, optional participation budget and override for one of `gaming`, `creative`, `presentation`, `performance`, `walking`, `activity` or `puzzle`. |

Events and Schedule consume the same merged session data. An open, visible Live map checks for new data about every 30 seconds and re-routes an already selected event if its assignment changes. The deployed file would need to be updated through the site's normal publishing workflow. The project has no shared organizer backend. Preview sessions remain separate in `src/campus/level06/activity.js`, with event titles shared from the programme.

## Implementation

| Files | Work |
| --- | --- |
| `src/campus/level06/camera.js`, `scene.js`, `plan.js`, `architecture.js`, `interiors.js` | Damped camera, picking, visual room states, selectable 2D plan, selected-room cutaway, event banners and activity lighting. |
| `src/campus/level06/navigation.js`, `crowd.js`, `src/campus/live/NPCManager.js`, `CameraController.js` | A* route graph based on traced doors and furniture, visitor wayfinding, pooled humanoids, background walks, conversation gestures and staged participation. Reuses the earlier map's camera gestures and instanced humanoids. |
| `src/campus/level06/activity.js`, `organizer.js`, `roomNumbers.js`, `layout.js`, `data/campus-level06.json` | IST lifecycle, isolated demo sessions, signed-off schedule overrides, room and furnishing configuration. |
| `src/campus/level06/review.js`, `markup.js`, `level06.css`, `standalone.js`, both Campus Map HTML entries | Branded explorer, live/preview controls, finder, responsive detail, accessible fallback and city linking. |
| `src/festival/site.js`, `EventData.js`, `OfficialEvents.js`, `OfficialEventMap.js` | Canonical Maps page integration and shared organizer data for Events, Schedule and the venue directory. |
| `tests/level06.test.mjs`, `scripts/verify-level06-final.mjs` | Architecture, schedule and crowd regression coverage plus browser captures and live city handoff. |

## Verification

Run `node --test tests/*.test.mjs` and `node scripts/verify-level06-final.mjs`. The browser harness uses project-local dependencies and headless Brave. It covers desktop, tablet and phone viewports, desktop raycasting and rotation, touch pinch and pan, keyboard use with WebGL disabled, official and demonstration schedules, wayfinding, and the actual Campus Store return to the saved car pose and cockpit mode. Organizer edits are tested via an isolated fixture. The previous city, intro, source event data and registration files are hash-checked.

[Browser report](artifacts/live-campus-2-final/review-report.json) · [Isometric campus](artifacts/live-campus-2-final/desktop-isometric.png) · [Top-down plan](artifacts/live-campus-2-final/top-down.png) · [Focused classroom and route](artifacts/live-campus-2-final/focused-room.png) · [Active BGMI demo](artifacts/live-campus-2-final/active-bgmi.png) · [Simultaneous activity](artifacts/live-campus-2-final/simultaneous-events.png) · [Mobile view](artifacts/live-campus-2-final/mobile-isometric.png) · [Photograph comparison](artifacts/live-campus-2/reference-comparison.png)

All 167 tests passed. The browser report recorded zero unexpected errors and 146 matching preservation hashes. The desktop and mobile overview used 54 draw calls in the sampled runs. The focused BGMI preview used 60. The report includes raw frame samples and triangle counts.

The model retains the photograph's geometry and the hall's printed dimensions. Classroom placements, furniture, elevations and dimensions beyond the hall still need on-site confirmation. This is simulated activity, and the map uses manually selected origins. Crowd decisions and seating gestures are lightweight approximations, with population and rendering detail scaled by device. Browser measurements cover the local headless renderer. Actual phone performance was outside the test setup.

The recoverable pre-change Git checkpoint is `3d21edb` under `backups/live-campus-2-checkpoints-cg-2026-12-17/`. Nothing was deployed.
