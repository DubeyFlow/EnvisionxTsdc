# Campus map data, floor images and future scans

The Campus Navigation Center is a store in the fictional ENVISION city. Its viewer represents a separate campus dataset. Entering or following a campus link never relocates the car into a supposed real campus.

## Current accuracy

No real TSDC floor images or scans have been supplied. `data/campus-map.json` is schema 2 and explicitly **demonstration** data. Its 3 buildings, 7 floors and 33 room IDs were preserved from `campus.config.json`; no surveyed layout was inferred. Synthetic canvas bounds include the prototype's full room extents. The legacy file remains unchanged for the independent prototype utilities.

The demonstration badge, floor captions and room details identify this status. The single D marker is a **demonstration venue marker**, not an announced event or confirmed venue. No current event is assigned to it.

## Floor and room structure

Each building has a stable `id`, `name`, `status`, optional `model` descriptor and `floors`. Each floor has:

| Field | Meaning |
| --- | --- |
| `id`, `name`, `level` | Stable floor identity, display name and order |
| `status` | `demonstration` until college-approved data exists |
| `sourceUrl` | Official HTTPS source/approval reference when publishing verified data |
| `image.src` | Actual local `assets/...` path or HTTPS floor image; null uses the labelled schematic |
| `image.width`, `image.height` | Exact intrinsic image dimensions; current null-image demo canvases use synthetic dimensions |
| `image.alt`, `image.credit` | Description and supplied image credit |
| `rooms` | Room metadata and image-relative geometry |
| `areas` | Optional normalized background schematic regions, used only when no image is configured |
| `model` | Optional future floor scan descriptor |

Room records keep `id`, `name`, `department`, `description`, `aliases`, `status`, `hotspot` and `model`. IDs must be globally unique strings of 1–100 letters, digits, underscores or hyphens. Reuse IDs when replacing art or geometry; do not bind navigation to mesh array indexes.

### Normalized geometry

Coordinates use the image's upper-left as `(0, 0)`, right edge as `x = 1`, bottom edge as `y = 1`. They are independent of image resolution and fictional city metres.

- Rectangle: `type: "rect"`, `x`, `y`, `width`, `height`. x/y are the top-left corner. All coordinates must be finite, within 0–1, and fit within the image.
- Polygon: `type: "polygon"`, `points: [[x, y], ...]`. Supply at least three non-collinear normalized points; maximum 128. Do not repeat an unrelated world-space room outline without aligning it to the actual image.

The renderer converts these coordinates to the selected image's viewBox. Image and hotspot layer share exactly the same viewport transform. UI components do not contain room-specific positions.

## Adding an approved floor image

1. Obtain the actual college-approved plan and room/department information. Store an optimized image in `assets/` or use its approved HTTPS source. Keep credits/usage permission with the project.
2. Set `image.src` and its actual pixel width/height. Replace the demonstration hotspots with positions traced against that exact image.
3. Preserve or map stable IDs to the approved room identifiers; supply names, department/group and descriptions from verified information.
4. Review every outline against the image. Set floor/room statuses to `verified` only after approval and provide the floor's HTTPS `sourceUrl` reference.
5. Test fit, high zoom, phone layout, room selection and shared links before release.

Validation rejects a floor marked verified without an image/source, and rejects demonstration rooms overlaid on a verified floor. Setting a JSON status is a publication action by the content owner; the software cannot establish the truth of an image or approval itself.

Only the currently selected floor image is inserted. A failed image displays a clear error while the directory and supplied hotspot data remain usable. It does not fabricate a replacement real floor plan.

## Device-local image preview

The viewer's **Preview a floor image** accepts PNG/JPEG/WebP up to 15 MB, 12,000 pixels per side and 40 megapixels. Decoding rejects corrupt/unsupported files. This is a temporary local preview, not a server upload, saved campus edit or approval process.

All room hotspots and venue markers are hidden over a preview: existing coordinates have not been aligned to it. Selecting a registered room, switching floor, restoring the configured plan or exiting releases the preview and its object URL. Late decoding cannot revive a preview after exit. To publish the image with interactive rooms, configure the approved image and corresponding normalized metadata together.

## Search and venue markers

Search spans all buildings/floors, room IDs/names/aliases, department/group labels and linked event titles. Selecting a result switches to its floor, highlights the room and focuses the map while preserving keyboard focus in the chosen control.

The current programme comes from `data/programme.json`. Verified venue markers require all of:

- A published event with `status: "verified"` and an official HTTPS source.
- A session `venue.roomId`, or a `campus-map.json` marker with `status: "verified"`, `eventId` and `roomId` referencing it.
- A verified room on a verified image-backed floor.

Event/floor/room IDs remain structured references. Actual events are never placed onto demonstration rooms merely because their IDs happen to match. The current dataset's D marker is excluded from verified floors and remains clearly labelled as a demonstration.

## Controls and direct links

- Drag: pan. Wheel, pinch or +/− buttons: zoom around the cursor/touch centre. Double-click background: zoom in.
- Focus the map: arrow keys pan; +/− zoom; Home/0 fits. Room hotspots and directory buttons support Enter/Space.
- Fit plan: show the complete floor. Reset view: clear selection/search, restore the configured image and fit the current floor.
- Building/floor selectors and cross-floor search use the same selection model.
- Copy floor link / Copy room link: copy if the Clipboard API is available; otherwise select the URL and explain how to copy it.

Examples below identify **demonstration** locations:

```text
#store/campus?building=block-a&floor=a-1
#store/campus?building=block-a&floor=a-1&room=a-1-library
```

Room IDs resolve to their actual registered parent floor/building. Missing IDs produce a message and fall back to a valid floor. Initial links work through the existing store flow or WebGL fallback. Hash/Back/Forward changes within the open campus page update the mounted viewer, without a new renderer, page reload or repeated data fetch. Selection replaces the current store URL rather than filling browser history with every click. A floor link never includes a device-local preview file.

## Future 3D contract

Building exterior, floor and room records each reserve a `model` descriptor:

- `src: null` until an actual optimized GLB exists. `plannedSrc` is a filename plan only and is never loaded.
- `status`, `alignment`, `geometryRef`, `units: "metres"`, `upAxis: "Y"` and optional `view` camera/target data.
- `geometryRef` identifies a stable building/floor/room node; do not use changing child indexes.
- `view` may provide local model-space `position`, `target` and `fov` for future floor/room transition choreography. Convert these through the campus root transform; do not treat city-road positions as campus scan coordinates.
- The top-level `scanPipeline` reserves capture method, source/permission references, coordinate convention and optimization metadata. Current values do not claim a completed scan.

For iPhone LiDAR/photogrammetry, keep approved capture provenance, clean/align the geometry in Blender, use metre scale and a consistent Y-up origin, preserve stable node names and export optimized GLBs with suitable texture sizes/LODs. Verify floor/room alignment and the image-to-model relationship against college source material before enabling them.

`CampusModels` is an optional, renderer-independent lazy catalog. It loads only an actual `.glb` with both `status` and `alignment` set to `verified`, and only after an explicit `request`. Requests deduplicate by URL, failed/late results remain safe, and disposal releases catalog-owned assets. Inject a loader and a release callback appropriate to the existing asset owner; when using Three.js roots, the callback/owner must dispose their geometry, materials and textures without double-disposing shared city resources.

`CampusMap` accepts an optional `requestModel(roomId, {signal})` hook. Its room-model action is absent until a verified/aligned supplied room model and a handler exist. A future handler can coordinate the persistent city's renderer/asset owner and camera transitions while keeping the saved city car/camera state. This phase does not add a second renderer or invent scanned interiors. All normal 2D operations work without a model or loader.

## Lifetime and validation

One map instance owns its DOM listeners, pointer captures, ResizeObserver, uploads and on-demand CSS transform animation. It schedules at most one map animation frame while moving, then settles to zero; this is separate from, and does not duplicate, the city's Three.js render loop. Reduced motion applies transforms immediately. Exit aborts the map scope and cancels all of these resources.

Run `npm test` after `npm ci --ignore-scripts`. Campus tests cover normalized data, accuracy gates, polygon/image coordinates, mouse/touch gestures, search/markers, keyboard/focus, sharing, deep links, reset/fit, preview decoding/cleanup, optional model loading and the simulated drive → store → map → same car/camera loop. Real-device pinch behaviour, rendered readability and actual approved image/model alignment still require browser/college review.
