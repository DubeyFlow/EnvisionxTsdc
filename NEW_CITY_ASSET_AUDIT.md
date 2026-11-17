# New city asset audit — inspection and isolated preview only

**Historical inspection record — 16 November 2026, before integration approval.**

**Current implementation:** the subsequently approved dense city correction replaces the complete live environment and all eight store buildings at ×8. See [NEW_CITY_INTEGRATION_REPORT.md](NEW_CITY_INTEGRATION_REPORT.md) and [CITY_REPLACEMENT_REGRESSION_TEST.md](CITY_REPLACEMENT_REGRESSION_TEST.md). The source counts and licence evidence below remain the original audit; its provisional ×10 comparison is not the production layout. Nothing has been deployed.

Decision: **usable as a candidate environment, not a drop-in replacement.** The supplied city renders completely, and its main street widths look viable at a provisional ×10 scale. It needs scale calibration, spatial separation/optimization, a new road configuration, eight remapped destination approaches and adapted pedestrian routes before gameplay integration.

## 1. File and recovery checkpoint

The requested `assets-source/cyberpunk-city-new/` directory does not exist in this checkout. The matching downloaded GLB was found at:

**`assets/cyberpunk/buildings/cyberpunk_city.glb`**

Its embedded source URL is exactly the user's Sketchfab model ID `3f24e5c5bf924f46b30d9a392afa9624`. No other city asset was substituted.

| Property | Actual value |
|---|---|
| File bytes | **94,995,028** — 95.00 MB /90.59 MiB |
| SHA-256 | `c7ee6ea189844680e3962c4ffb0984d7d78df15969707f3bd3dfc1e79216ea4c` |
| Format / exporter | glTF 2.0 binary, Sketchfab-16.68.0 |
| Triangle count | **1,257,909**, not a low-poly city |
| Exported POSITION vertices | **1,836,889**, including material/normal/UV splits |
| Meshes / primitives / materials | **68 /68 /16** |
| Embedded images | **12**, no external buffer/image dependencies |
| Skins / animation clips | **0 /0** |
| Extensions used | `KHR_materials_emissive_strength` |

Recoverable Git checkpoint created **before preview/audit changes**: **`b521cfb` — `Checkpoint vehicle repair and supplied city before isolated audit`**. It includes the completed collision/120 km/h work and the newly supplied source GLB. The GLB remains byte-for-byte unchanged.

Machine-readable inspection: `artifacts/new-city/inspection.json`.

## 2. Licence and usage rights

Embedded metadata declares **“Cyberpunk City” by mortalityrexotable**, source [Sketchfab listing](https://sketchfab.com/3d-models/cyberpunk-city-3f24e5c5bf924f46b30d9a392afa9624), **CC BY 4.0**. The indexed listing corroborates the model title, the same account handle, current display name **golukumar**, attribution licence and approximately 1.3 million triangles. This matches the actual downloaded model's metadata/counts.

The direct Sketchfab page fetch returned 403, and its API was unavailable through the web tool. Verification therefore uses the file's exact embedded source/author/licence plus the indexed primary listing, rather than claiming a successful live page/API fetch. No licence sidecar was found beside this GLB. Evidence is retained in `artifacts/new-city/licence-evidence.json`.

Under the declared [CC BY 4.0 terms](https://creativecommons.org/licenses/by/4.0/), sharing and adaptation, including commercial use, are permitted with appropriate attribution, a licence link and disclosure of changes; attribution must not imply endorsement. The preview visibly credits the title, creator/handle, source, licence and preview-only scale/centring/lighting changes. No transformed asset was exported.

**Status: declared CC BY 4.0, corroborated; not CC0.** This is sufficient for this attributed local inspection. The licence provides no warranty of all underlying third-party rights. The asset visibly contains real commercial logos, advertisements and Times Square references. Before public college production use, review those source textures and replace the selected destination graphics with approved ENVISION art; do not imply sponsorship or that this is the TSDC campus. No brand/advertising changes were made in this inspection stage.

## 3. Geometry structure and separability

This is not one monolithic mesh, but it is also **not a clean modular gameplay kit**. The hierarchy contains Sketchfab/FBX wrappers, `ny_times_squareFBX`, groups such as advertising screens, metal, glass, street level and generic `Object01` names. Most render meshes have generic leaf names (`Object_8`, `Object_110`, etc.). Many metal/glass/screen groups span several buildings or the whole district.

- **Ground is separate:** `Object_32` / mesh `Object_9`, under the `landscape_02` hierarchy, has 2,976 triangles and one connected component. It includes street, kerb, pavement and raised details, rather than individual named drivable road sections.
- **Buildings are partially spatially separate:** multiple wall/street-level chunks exist, but complete building assemblies are split across shared metal, glass and advertisement meshes. There are no eight destination-ready semantic roots or entrance/parking metadata.
- **Props are largely aggregated:** 46,266 position-welded connected components across the material groups. This includes tiny disconnected surface/prop pieces and does **not** mean 46,266 individually usable assets. For example, one glass mesh contains 16,014 components, many with only a few triangles. Connected-component extraction alone will not reconstruct complete buildings or props across material boundaries.
- No named navigation graph, road widths, parking nodes, store triggers, collision proxies, door rig or NPC waypoints were supplied. No imported node was registered as gameplay collision.

All 68 meshes render in the overview/top view. Some rear façades are plain or sparsely detailed; the source includes bright baked/emissive graphics, high-contrast road texture patches and several white/plain street objects. Its street-level architecture is richer than its utility hierarchy. It will need ENVISION identity work, not simply different floating building labels.

## 4. Scale, orientation and origin

Actual **world-space bounds after all embedded transforms**, before preview scaling:

| Axis | Minimum | Maximum | Extent |
|---|---:|---:|---:|
| X | −12.714052 | 17.123740 | **29.837792** |
| Y | −0.285988 | 20.251367 | **20.537356** |
| Z | −8.215393 | 7.526616 | **15.742009** |

The transformed model is **Y-up**, with streets in X/Z. The nested FBX transforms already rotate the source into that orientation; do not add a blind −90° rotation. The origin is offset from the footprint centre. Some foundations extend below the street plane. The major lower road plane is approximately Y=0 and the dominant raised ground plane approximately Y=.009 native units.

The file does not establish a verified physical metre scale. At native ×1 the city footprint is only about 30×16 units and would be implausibly small beside the existing 4.05 m car. Preview choices are **native ×1**, **trial ×10** and **trial ×20**, clearly labelled as unverified. No source transform is baked or overwritten.

Trial ×10 yields roughly **298.38 ×205.37 ×157.42 m**. Its measured street widths and building proportions make it a reasonable calibration candidate, not an approved final scale. The approximately .009-unit kerb step becomes about 9 cm. Calibrate against multiple known features such as a door, lane and street object before promotion; one assumed dimension is insufficient.

For comparison only, the preview uses:

`worldX = 10 × (nativeX − 2.204844222)`

`worldZ = 10 × (nativeZ + 0.344388563)`

`worldY = 10 × nativeY`

This centring preserves the source ground plane. It does not copy new coordinates into the live city.

## 5. Roads, car fit and connectivity

`scripts/measure-new-city-ground.mjs` surveys the **candidate lower street plane**, inferred from the ground geometry and visual kerb/texture inspection. It selects 284 ground triangles whose world Y values lie within .001 native units of zero, then rasterizes them at .025 native units (25 cm at trial ×10).

| Survey | Result |
|---|---|
| Candidate lower-plane triangle area | 97.252 native square units |
| Ground-mask connectivity | One 4-connected component, approximately 96.932 native square units |
| Connectivity after 1 m circular clearance at ×10 | One component, approximately 73.340 native square units |
| Common horizontal street cross-sections | **.95–1.05 native units**, approximately **9.5–10.5 m at ×10** |

Representative sections: native X=−10, −6, −2 and +6 show about 10.5 m widths; X=+10 about 10.25 m; X=+14 about 9.5 m. The very long run at X=+2 follows a perpendicular street and is **not** a 148.75 m road-width measurement.

The 4.05×1.668 m sports-car body and existing conservative 2 m-wide circle envelope appear compatible with those main-road widths at trial ×10. The wire size probe is shown at actual car dimensions and can be placed by double-clicking a surface. This is a measurement aid, not a replacement car or a driving simulation.

**Limit:** this is ground-only connectivity, not a certified car route. Props, bollards, islands, overhead clearance, turning radius, curb transitions and parking need separate checks. The map is a compact finite street grid with several cut-off perimeter branches; those edges need deliberate turnarounds/bounds in a replacement. No Auto Drive test inside the new city was claimed or performed.

Survey evidence: `ground-survey.json`, `candidate-ground-plan.svg`, orthographic `top.png` and street-level `street.png`.

## 6. Existing road graph, destinations and NPCs

At the explicitly documented centred ×10 transform, **146 of 505 existing road graph nodes (28.9%)** lie on the inferred new street mask. The red comparison overlay visibly crosses building blocks and gaps. **All eight current bay centres and their car envelopes fail the candidate-street test.** These are necessary surface checks, not full mesh collision tests. No exhaustive search of other rotations/translations was made; some individual coordinates could potentially be retained under a different alignment. The existing complete loop and bay layout should not be assumed compatible.

| Destination identity/page to retain | Current physical bay | Inspection conclusion |
|---|---|---|
| ENVISION HQ / About | −38, +60 | Remap frontage, safe stopping area and entrance |
| Event Arena / Events | +86, +22 | Remap |
| Registration Hub / Registration | +38, +60 | Remap; keep service/data behavior unchanged |
| Campus Navigation Center / Campus Map | −38, −60 | Remap; real campus viewer remains separate |
| Schedule Station / Schedule | +38, −60 | Remap |
| Media Garage / Gallery | −86, −28 | Remap |
| Game Arcade / Games | +86, −28 | Remap |
| TSDC Building / College | −86, +22 | Remap; never label source geometry an accurate college building |

There are visibly enough façades to **consider** eight distinct destinations. However, eight verified safe pull-ins, pedestrian entrance corridors and editable doorway assemblies have not been established. Final destination positions must follow a frontage/clearance survey; this audit does not invent approved replacement coordinates.

A later replacement can retain stable store/page IDs, full-screen content, entry/return state machine, Quick Browse and registration functionality while remapping the single registry's physical entrances, parking poses, zones and camera anchors. The A* implementation and vehicle controller can be retained with a newly traced connected road configuration. The **120 km/h limit, steering/braking tuning and collision fix remain unchanged**.

Existing pedestrian route coordinates were authored around the old eight bays and sidewalks and cannot be copied blindly. Retain NPC models, mixers, population and behavior; rebuild only the future pedestrian graph along verified raised pavement, with prop/doorway/personal-space clearance and safe crossings. No NPC code or route data was changed now.

## 7. Performance assessment

| Cost | Actual inspection / preview |
|---|---|
| Transfer before HTTP compression | 95.00 MB source file |
| Geometry accessor buffers | 88,859,068 bytes offline; about **84.75 MiB** in the browser |
| Embedded images | Ten 1024×1024; two 1024×512; **10 JPEG +2 PNG** |
| Image payload | Approximately 6 MB total; geometry dominates the GLB |
| Decoded RGBA+mipmap estimate | 58.67 MiB per unique embedded image; browser texture-view estimate about 66.67 MiB; neither is measured GPU allocation |
| Materials | 16, with **15 double-sided**, all alpha mode OPAQUE; some “glass” is opaque material |
| Overview/top colour pass | **68 draw calls /1,257,909 triangles**, no shadows/postprocessing |
| Compression / LOD / instancing | No Draco/Meshopt/KTX2 extension, no supplied LOD system or GPU instance extension |
| Animation | Static; no skins/clips |

The historical manifest targets ≤900k visible desktop triangles, ≤350k mobile and ≤35/22 MB for a full desktop/mobile city stream. This source exceeds those targets before adding the car, NPCs, signs or shadows. Material-wide spatial aggregation also limits useful frustum culling: distant metal/glass/advertising can remain in a visible mesh even when a whole building is behind the camera.

The full source renders successfully on the test laptop GPU, but **no sustained FPS target is certified**. The preview intentionally renders on demand, not at an idle game-loop rate. A last CPU render-submission measurement of approximately .6 ms is not GPU frame time and must not be advertised as a gameplay FPS result. Decoding/copying a 95 MB file plus geometry/images also creates substantial startup memory pressure beyond resident buffers.

Future preparation should split spatial districts/building roots, preserve source material seams, simplify small repeated props, create façade-preserving LODs, use Meshopt/quantized geometry and compressed textures where useful, and load nearby chunks. Avoid one whole-city mesh collider or giant material-group AABBs. Use separately authored simple building/prop proxies and a verified drivable surface. These are recommendations only; **no optimized derivative, new collider set or replacement graph was implemented**.

## 8. Isolated preview and actual testing

Open **[localhost preview](http://127.0.0.1:8000/new-city-preview.html)** with `node scripts/serve.mjs` running. The page is separate from the production entry, guarded for localhost, and has no production-homepage link added. It reuses pinned Three.js r170, `ValidationAssets`, `AssetRegistry` and the controlled `FrameLoop`. It does not instantiate CityScene, vehicle physics, store routing or NPCs. Read-only road data is loaded only for the comparison overlay.

Features verified: complete GLB, overview/reverse/top/street camera buttons, orthographic top plan, native/trial scale changes, day/night readability, road/bay comparison, car-size probe and heading, surface picking, responsive mobile layout and explicit disposal. Source PBR/emissive materials are retained; there is no added bloom, city redesign or fake loading percentage.

Browser evidence uses isolated headless Brave/Chromium with pinned dependencies served locally by the test harness. The in-app browser connection was attempted but unavailable. Actual results:

- **Zero unexpected console errors or warnings** in the full preview run.
- Complete scene: 68 meshes, 16 materials, 1,257,909 triangles; shaders compiled.
- **One GLB request**, no CityScene/CarController load, and stable render count while idle.
- Cleanup: stopped scheduler, 0 pending callbacks, 0 canvases, 0 GPU geometry/texture ledger entries.
- Emulated 390×844 touch layout: no horizontal overflow; double-click surface selection and size-probe heading worked. Physical phone performance is untested.
- Forced missing-GLB fixture: readable error, no uncaught page error and all preview graphics/callbacks released.
- **Existing full unit suite: 137 passed /0 failed.**
- `git diff HEAD -- src/city index.html data` is empty relative to the pre-preview checkpoint. The source GLB SHA-256 is unchanged. No live-city functional files or existing assets were edited.

Screenshots in `artifacts/new-city/`: `overview.png`, `opposite.png`, `top.png`, `street.png`, `existing-graph-comparison.png`, `native-scale.png`, `night-overview.png`, `mobile-preview.png`. Machine results: `browser-results.json` and `interaction-results.json`.

## 9. Recommended replacement sequence — not executed

1. Approve this candidate and resolve physical scale using several measured features. Retain the untouched source and licence evidence.
2. Prepare semantic/spatial building and prop chunks, LODs and optimized materials; review source brands/advertisements and select eight ENVISION frontage compositions.
3. Trace and validate new road widths, intersections, borders/turnarounds and eight parking/entrance approaches in configuration. Create simple collision proxies, never an entire-GLB collider.
4. In a separate replacement branch, connect the existing car/collision/A* systems to that verified layout and remap registry world anchors while preserving page/store IDs and content.
5. Adapt pedestrian-route data, intro camera choreography and minimap extents to the new layout; retain current models/behavior and functional content.
6. Re-run actual Free Drive/Auto Drive, all eight entry/returns, mobile, 120 km/h/braking/collision, resource and performance tests before promotion.

**Stop boundary reached:** only inspection, an isolated preview, supporting measurements and this audit were created. Production replacement and Netlify deployment have not begun.

## Added files / reproduction

- `new-city-preview.html`, `src/validation/NewCityPreview.js`, `src/validation/new-city-preview.css`.
- `scripts/inspect-new-city.mjs`, `scripts/measure-new-city-ground.mjs`, `scripts/verify-new-city-preview.mjs`.
- This document and `artifacts/new-city/` evidence.

Reproduce with `node scripts/inspect-new-city.mjs`, `node scripts/measure-new-city-ground.mjs`, then the local server and `node scripts/verify-new-city-preview.mjs`. The source remains in its discovered location; no source copy or final-art substitution was made.
