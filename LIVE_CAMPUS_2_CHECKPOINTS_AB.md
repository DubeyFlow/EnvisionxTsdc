# ENVISION Live Campus 2.0 · Checkpoints A and B

The [Level 06 review](/campus-map/level-06/) is linked from the existing Campus Map. It shows a furnished cutaway of the Old Building at Thakur Polytechnic and a matching top-down plan. The original prototype, event directory and city return flow remain available on the main map route while the reconstruction is reviewed.

## Checkpoint A · Architectural reconstruction

The matching source was found as `OneDrive/Pictures/map.jpeg`, a 3120 × 4160 photograph of the Level 06 location plan. The audit script rectifies the printed poster with a four-point projective transform. Wall centerlines, door gaps, window bands and stair footprints were then traced in that corrected coordinate space. The hall's printed 81 ft 6 in × 32 ft interior dimensions provide provisional scale for both axes, about 24.84 m × 9.75 m.

The reconstruction includes the upper corridor and its six classrooms, five rooms above the horizontal wings, three classrooms below the western wing and the hall on the opposite side. Both lifts and staircases, the two washrooms, the four unlabeled spaces flanking the lifts, and the hall's three corridor openings are represented. The upper corridor narrows after the upper stairs and opens into the lift lobby. The wider wings, open landings and hall placement follow the photo. Classroom signs are assigned in reading order by wing in [roomNumbers.js](src/campus/level06/roomNumbers.js). Changing a number in that file leaves the architectural ID and geometry intact.

- The poster is a photographed location diagram. Perspective correction brings it into alignment for tracing. Small residual skew and glare remain, particularly along the left exterior and its window bands, so all dimensions beyond the printed hall measurement need a site check.
- The plan omits elevations, glazing details, stair rise, fixture locations and lift door construction. Cutaway heights, stair treads, washroom sinks, lift frontage and furnishings are illustrative. The purposes of all four small lift-side enclosures and the real classroom number assignments await confirmation.
- No organizer-confirmed event locations or times were added.

[Top-down screenshot](artifacts/live-campus-2/top-down.png) · [Rectified photo and wall-trace comparison](artifacts/live-campus-2/reference-comparison.png)

## Checkpoint B · Miniature environment

The browser builds real meshes for slabs, low walls, stairs, door leaves, windows and furniture. The photo is used only for the trace and comparison. Warm porcelain tiles, timber desks, cool wall trim, soft daylight and the navy display base give the model the look of a physical diorama. The classroom layouts include benches, studios and computer stations. The Examination Hall has an illustrative stage and seating, with all three traced doorways kept clear. Physical room plaques and corridor signs use one generated atlas. Furniture and fittings share instanced geometry, and the model uses an orthographic camera with a steeper, less rotated composition on narrow screens.

[Desktop cutaway](artifacts/live-campus-2/desktop-isometric.png) · [Mobile cutaway](artifacts/live-campus-2/mobile-isometric.png) · [Mobile WebGL fallback](artifacts/live-campus-2/mobile-fallback.png)

## Implementation and verification

- New review route at `campus-map/level-06/index.html`, with its data, plan, materials, architecture, furniture and viewer under `src/campus/level06/`.
- The existing Campus Map links to the review through `src/campus/live/LiveCampus.js` and `src/campus/live/live-campus.css`.
- `scripts/rectify-level06.mjs <source-jpeg>` reproduces the calibration artifact. `node scripts/verify-level06.mjs` compares the traced layout, captures the review, checks the existing map link and forces the WebGL fallback.
- Headless Brave rendered desktop at 1440 × 960 and portrait at 390 × 844 with zero unexpected browser errors. It verified both drawing modes, 14 classroom labels, room and fixture counts, distinct floor zones, valid wall segments and a top-down plan with WebGL blocked. A rendered frame used 30 draw calls and 42,646 triangles at both viewports. These are renderer counts from the static preview. Physical-device speed was not measured.
- All 163 existing unit tests passed. SHA-256 matched 180 protected files covering the intro, homepage, world, events, event data, registration, schedule and gallery. [Browser report](artifacts/live-campus-2/review-report.json)

The recoverable pre-change copy is in [backups/live-campus-2-checkpoints-ab-2026-12-17/](backups/live-campus-2-checkpoints-ab-2026-12-17/). The review stops at A and B. The selection, crowds, scheduling, organizer tools and final city integration for the new layout follow review of the architecture. No deployment was made.
