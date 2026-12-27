# ENVISION · The Illegal Broadcast

## Phase 01 · Cinematic environment

An underground relay chamber holds 28 CRT receivers. Two stepped banks and a narrower side rack sit behind wheeled service stands and floor cables. A single warm practical draws the eye into the aisle. Low red light picks out the right equipment bank. The oversized Signal 06 set sits on a steel cradle and keeps a roughly 2.2-metre marked approach clear for later character blocking.

The 13.4-second preview opens beside the service stands, cuts to a side view through the racks, and pushes in toward Signal 06. The portrait camera adjusts position and field of view to keep the center screen framed. The title and Skip control are accessible HTML. The film is silent in this phase.

## Preview locally

Start the existing static server with `node scripts/serve.mjs` and open [the cinematic](http://127.0.0.1:8000/?intro=1). [Preview mode](http://127.0.0.1:8000/?intro=preview) repeats the camera sequence and allows pausing. The still views are [entrance](http://127.0.0.1:8000/?intro=preview&shot=entrance), [racks](http://127.0.0.1:8000/?intro=preview&shot=racks) and [Signal 06](http://127.0.0.1:8000/?intro=preview&shot=signal).

Rendered captures are in `artifacts/illegal-broadcast/`. These include three desktop angles and two portrait compositions.

## Supplied assets

| Asset | Inspection and use |
| --- | --- |
| `assets/models/retro_crt_tv.glb` | The 12.74 MB source contains 3,149 triangles across four primitives. The cabinet faces +X. Its curved phosphor surface and separate glass overlay sit in front of two cabinet primitives. Five 2048² PNG maps and one JPEG are embedded. The source identifies meipal and CC BY 4.0. |
| `assets/models/broadcast/crt.glb` | The 789 KB runtime GLB retains the two cabinet primitives and curved phosphor geometry. Cabinet maps are 1536² and 1024² JPEGs. The original glass overlay, original screen artwork, and a few repeated cabinet decals were removed or replaced. The display is reoriented at runtime and shaded with ENVISION feeds. |
| `assets/characters/teen-in-streetwear-base.glb` | The 1.45 MB source has 4,998 triangles in ten skinned meshes and Idle, Walk, and Run clips. Its bound height is about 1.76 scene units. No attribution or licence appears in the GLB metadata. The file remains local and the cinematic does not load it. |

[Original CRT on Sketchfab](https://sketchfab.com/3d-models/retro-crt-tv-d3025abdf2b64882bf60f207b2042a5c) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Implementation

- `src/festival/intro/IntroGate.js` mounts the broadcast in place of Fourth Wall. It handles Skip, replay, Escape, tab visibility, reduced motion, context loss, modal focus, and the handoff to the original homepage.
- `src/festival/intro/broadcast/Chamber.js` blocks the room, central receiver cradle, aisle, racks, overhead ventilation, cables, lights and service equipment. It merges compatible parts by material.
- `Surfaces.js` creates reusable worn-concrete and steel maps, contact occlusion and printed signs. `Receivers.js` instances the 27 secondary cabinets and batches their screens by feed. The central screen is a separate mesh and shader with its own signal texture and gain. The other sets use dead glass, static, calibration bars, or red and monochrome relay graphics.
- `BroadcastScene.js`, `Camera.js`, and `CameraTiming.js` handle the one renderer, three camera tracks, practical lighting, restrained desktop bloom, and a lower-cost render path. The signal output and its local light change together. Baked contact patches complement one static shadow map. The renderer, scene resources, and animation loop are released at exit.
- `index.html` switches the intro boot label and stylesheet. `intro-credits.html` credits the CRT. `scripts/prepare-broadcast-crt.mjs` regenerates the optimized asset. `scripts/verify-broadcast.mjs` captures the scene and exercises the cinematic in the project’s browser harness.

The previous cinematic is recoverable from nested Git checkpoint `3468523` in `backups/illegal-broadcast-2026-12-17/`. The homepage body, page routes, the city and store navigation, registration, event data, and campus viewer remain in the existing project.

## Verification

All 163 project tests and five browser check groups passed. Brave rendered three desktop and two emulated portrait captures without browser errors. The checks covered the live camera sequence, pause and resume, Skip from the portrait view, Escape, replay, automatic homepage handoff, renderer cleanup, context-loss fallback and reduced motion. A SHA-256 comparison matched all 141 protected files against the pre-change checkpoint.

## Scope

The central screen is ready for later portal work. This phase includes the independent display and light response. Character blocking beyond the reserved aisle, character animation, and portal behavior belong to later phases. Physical phone and cross-browser graphics performance remain unverified. No deployment was performed.
