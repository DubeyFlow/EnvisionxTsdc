# ENVISION — Asset Manifest & Production Pipeline

Current Phase 12 city-wide inventory: three selected MegaKit GLBs (`assets/models/neon/city/`), eight original WebP posters (`assets/posters/`) and the unchanged Field Car. These are actual local runtime assets, not the proposed paths below. Exact provenance, variants, bytes and triangle counts are in `assets/models/neon/city/SOURCE.md` and `build.json`; replacement instructions are in BILLBOARD_GUIDE.md. The earlier daylight production targets below remain historical design references. Official programme/posters/media, registration service and measured TSDC plans/models are still pending. Characters and sports car remain outside this delivery.

Subsequent approved D1/D2 inventory, 15 November: `assets/models/npcs/man-punk.glb` and `woman-punk.glb`, source-derived CC0 characters, one 62-joint skin each, with only Walk/Idle/Idle_Neutral/Interact/Wave. Runtime metadata is `assets/models/npcs/manifest.json`; full hashes/pose/ground checks and licences are in that folder's build.json/SOURCE.md. No FBX masters or unused wardrobes load into the city. Sports-car replacement remains outside production.

Version: 1.0 · 12 November 2026  
Status: PRODUCTION TARGETS AND LOCAL INVENTORY — remaining planned paths are not acquired assets  
Companions: [Creative direction](CREATIVE_DIRECTION.md) · [City layout](CITY_LAYOUT.md)

## 1. Verified local inventory

The initial inventory on 12 November 2026 contained only .gitkeep in assets/models/ and assets/photos/. Phase 10 adds these actual files on 13 November 2026. Other production paths below remain targets.

| Actual source/path | Format / measured size | Provenance / fallback / status |
| --- | --- | --- |
| assets/models/envision/field-car.glb | GLB; 1,241,800 bytes; 12,692 triangles, exterior plus cockpit | Original project-authored mesh; source/rig contract in adjacent SOURCE.md. Loaded once after handoff; authored mesh fallback. Development art awaiting approval; no third-party vehicle downloaded. |
| assets/fonts/anton/Anton-Regular.ttf | Unmodified TTF; 170,812 bytes | Official Google Fonts Anton source; SIL OFL 1.1 in OFL.txt; URL/date/SHA-256 in SOURCE.json. Self-hosted; system-face fallback. |
| src/city/SurfaceTextures.js | Six generated 256px material tiles plus brick bump variant | Original deterministic artwork; shared metre UVs. No downloaded material library or 2K normal/ORM/KTX2 set is claimed. |
| src/city/EnvironmentArt.js and Landmarks.js | Source-authored environment/façade kit; eight landmarks total 14,520 triangles | Replaceable development art, not approved final architecture or accurate TSDC geometry. |
| src/city/CityAudio.js and intro/IntroAudio.js | Original procedural Web Audio layers; no media files | Engine, air/road, interaction and intro development sounds; silent fallback. No recorded engine or mastered soundtrack is claimed. |

No final external landmark GLBs, campus scans, verified plan images, photographs or recorded sound files have been supplied. favicon.svg remains reusable. The Field Car uses a combined GLB and named Pivot nodes instead of the proposed separate exterior/cockpit/Steer files below. An art-approved replacement must retain or explicitly adapt its documented binder contract. Scene statistics and approval gaps are in PHASE10_REPORT.md.

Phase 11 inventory update, 14 November 2026: `assets/models/envision/field-car-optimized.glb` is the actual runtime car (158,344 bytes; original 1,241,800-byte export retained). `assets/vendor/meshopt/` contains the pinned 0.22.0 MIT decoder; `assets/vendor/basis/` contains the Three r170 Basis transcoder and Apache 2.0 licence, fetched by the browser only when KTX2 decoding is needed. The 6,629-byte KTX2 example under `tests/fixtures/ktx2/` is an attributed test fixture, not production art. Generated city tiles remain uncompressed; Medium/Low use 512×128 sign canvases. See PERFORMANCE_GUIDE.md and PHASE11_REPORT.md for measured results and limits.

Existing reusable source systems:

| Source | Current role | Production treatment |
| --- | --- | --- |
| src/experience/MetadataStore.js | Prototype stable IDs and spatial lookups | Preserve, add validation/provenance and transform support |
| src/experience/ModelLoader.js | Optional shell/floor/interior GLB slots | Extend for decoder configuration, ownership, retries and versioned manifests |
| src/experience/ProceduralCampus.js | Temporary campus geometry and pick volumes | Demonstration/test fixture; not final accurate campus art |
| src/punk/games/*.js | Three games and shared canvas utilities | Retain mechanics, reskin inside Arcade, fix teardown/input scope |
| src/punk/findSignal.js | Local signal collection | Retain progress system; author new city placement |
| src/punk/audio.js | Generated music/SFX and mute state | Retain infrastructure/development cues; final recording assets still required |
| data/media.json | Six empty photo slots | Populate only with real approved images |
| data/campus.config.json | Unverified three-building/seven-floor/33-room fixture | Keep distinct from verified plans/scans; current loadable model slots are null |
| data/rooms.json | Legacy room registry | Preserve links; do not infer verified positions from prototype layouts |
| data/schedule.json | Empty programme and null registration link | College/organiser input required |

All filenames below are proposed production paths. None is a claim that an asset has been downloaded or created.

## 2. Asset classes and status vocabulary

- **P — Procedural final:** generated from art-approved profiles/data; appropriate for road surfaces, kerb segments, simple props, route markings and interaction proxies.
- **A — Authored model:** custom-made or appropriately licensed external source, cleaned and delivered as GLB. Required for final car, cockpit and eight landmark façades. External means outside runtime-generated geometry; it does not mean it must be purchased from a marketplace.
- **G — Authored graphic/audio:** original or licensed 2D, type, sound or music production.
- **C — College supplied/validated:** factual campus imagery, plans, scans, identity and event information.

Per-asset status progression: planned → rights-cleared → source-received → optimised → browser-reviewed → approved. Verification is independent: fictional-art, prototype or college-verified. A downloaded model is not automatically production-ready; a scan is not automatically a validated floor plan.

## 3. Measurement conventions and global budgets

Triangle counts are rendered triangles, not authoring polygons. Per-file transfer budgets are compressed HTTP payload targets for geometry and small embedded nonshared data, excluding shared textures unless stated. Budgets are ceilings to review against, not promises about compression ratios.

LOD0 is the close view; LOD1 target 35–50% of LOD0; LOD2 target 10–20%. Silhouette and sign readability take priority over equal reduction ratios. Use screen-space size/hysteresis to select LODs, with stable materials to avoid obvious popping.

| Runtime budget | Desktop baseline | Mobile baseline |
| --- | --- | --- |
| Target frame rate | 60 FPS | Stable 30 FPS |
| 95th-percentile frame time | ≤20 ms | ≤40 ms |
| Visible triangles | ≤900k | ≤350k |
| Draw calls, including shadows | ≤250 | ≤150 |
| Pixel ratio cap | 1.5–1.75 | 1–1.25 |
| Active shadow maps | One 2048 map maximum | One 1024 map or baked/simple contact shadows |
| Estimated resident texture allocation target | ≤192 MiB | ≤96 MiB |
| Initial playable transfer, all dependencies | ≤12 MB | ≤6 MB |
| Full city streamed session target, excluding gallery/scans | ≤35 MB | ≤22 MB |

GPU memory estimates must account for actual texture format and mipmaps; a 1 MB downloaded image is not a 1 MB GPU allocation. Expose an explicit low preset. Decide optional shadow/ambient effects only after profiling on named devices.

Provisional mobile startup allocation (within 6 MB): code/dependencies/fonts 1.2 MB; city LOD2 geometry 0.9 MB; car/cockpit reduced geometry 0.8 MB; shared textures 1.5 MB; lighting 0.25 MB; graphics 0.15 MB; contingency 1.2 MB. Reconcile actual byte totals after the vertical slice; do not silently exempt CDN libraries/fonts.

Loading priority: accessible HTML shell → arrival illustration + low-detail full district + car → nearby HQ/Registration detail → selected route/landmark detail → optional sound → other districts → gallery/scans on demand. Both driving cameras must work on the startup asset set; first-person cannot wait for a mandatory large cockpit download.

## 4. Landmark model manifest

All paths in this section have status **planned** and class **A**. Each delivery includes an editable .blend source, GLB LOD0/1/2, simplified collision source and anchor metadata. Budget includes the authored threshold/set visible from outside; does not assume complete furnished interiors.

| Asset ID | Proposed runtime file | LOD0 triangles | Material slots max | Geometry transfer target | Source requirement / fallback |
| --- | --- | ---:| ---:| ---:| --- |
| landmark.hq | assets/models/city/landmarks/envision-hq-lod0.glb | 55k | 6 | ≤1.4 MB | Original printworks elevation; LOD1 then illustrated HQ panel |
| landmark.events | assets/models/city/landmarks/event-arena-lod0.glb | 80k | 7 | ≤1.9 MB | Original warehouse/truss design; LOD1 then illustrated Arena panel |
| landmark.registration | assets/models/city/landmarks/registration-hub-lod0.glb | 40k | 5 | ≤1.0 MB | Original ticket pavilion; LOD1 then direct registration content |
| landmark.campus | assets/models/city/landmarks/campus-navigation-center-lod0.glb | 60k | 6 | ≤1.5 MB | Original survey studio; LOD1 then floor-plan DOM entry |
| landmark.schedule | assets/models/city/landmarks/schedule-station-lod0.glb | 45k | 5 | ≤1.1 MB | Original hall/mast; LOD1 then schedule surface |
| landmark.media | assets/models/city/landmarks/media-garage-lod0.glb | 55k | 6 | ≤1.3 MB | Original contact workshop; LOD1 then gallery surface |
| landmark.arcade | assets/models/city/landmarks/game-arcade-lod0.glb | 60k | 6 | ≤1.4 MB | Original sawtooth shed; LOD1 then Arcade DOM entry |
| landmark.tsdc-pavilion | assets/models/city/landmarks/tsdc-pavilion-lod0.glb | 65k | 6 | ≤1.6 MB | Fictional exhibition pavilion, never sourced as alleged real TSDC architecture; LOD1 then college content |

Companion paths use the same stem with -lod1.glb, -lod2.glb and -anchors.json. Building transforms/envelopes come from CITY_LAYOUT.md; local +Z faces the principal entrance and is transformed to the specified front cardinal. Confirm this convention during the first export.

Required named anchors: entrance, sign, parkingReference, entryCamera, contentFrame and interactionBounds. ParkingReference is a visual alignment check; the authoritative driving pose belongs to city data. Colliders must be simple convex/box proxies and separate from final render meshes. No collision raycast against every architectural triangle.

Optional contact interiors are shallow sets, not independently explorable worlds. Final content is DOM-based. If a destination later gets a full interior, commission and budget it separately.

## 5. Car manifest and animation contract

| ID / class | Proposed file | Complexity / transfer | Requirements | Fallback |
| --- | --- | --- | --- | --- |
| car.exterior / A | assets/models/city/car/envision-field-car-lod0.glb | ≤45k triangles; ≤6 materials; ≤1.2 MB geometry | Original hatchback, separate wheels, light meshes, proper wheel/steering pivots | LOD1/2 with same pivots; illustrated arrival + Quick Browse if all car assets fail |
| car.cockpit / A | assets/models/city/car/envision-field-car-cockpit-lod0.glb | ≤30k triangles; ≤5 materials; ≤0.9 MB geometry | Dashboard, steering wheel, windscreen frame, seat edge and eye anchor; no unnecessary rear cabin detail | Reduced authored cockpit included in startup set; bounded first-person exterior-only view if cockpit fails, labelled in quality status |
| car.livery / G | assets/textures/city/car/field-car-livery-2k.ktx2 | One 2048 colour atlas; ≤0.7 MB target | Original V/route art; paper/red/charcoal, no manufacturer marks | assets/textures/city/car/field-car-livery-1k.webp; plain paper/red material if image fails |
| car.materials / G | assets/textures/city/car/field-car-normal-2k.ktx2 and field-car-orm-2k.ktx2 | ≤1 MB combined target | Glass/metal/rubber distinction; avoid unique maps for every small component | 1k maps or scalar roughness/material values |
| car.anchors / P | assets/models/city/car/field-car-anchors.json | <10 KB | Metres, vehicle bounds, axle locations, eye, chase target, wheel radius and forward axis | Validated development configuration; never guess scale from bounding box alone |

Required node names: Wheel_FL, Wheel_FR, Wheel_RL and Wheel_RR for roll nodes; Steer_FL and Steer_FR as front-wheel steering parents; SteeringWheel; BrakeLamp_L and BrakeLamp_R; ReverseLamp_L and ReverseLamp_R; Eye; ChaseTarget. Pivot rotation axes are recorded in field-car-anchors.json and verified in browser.

Wheel roll and steering, steering-wheel turn, body pitch/roll and lamp intensity are runtime-driven. No physics animation baked into an always-running clip. Optional intro clips: ignition-detail and door-detail, each <2 s, stationary car. The final car requires an authored cockpit; development proxy geometry cannot pass final-art acceptance.

## 6. Streets, props and vegetation

| Asset family / class | Proposed deliverable | Complexity budget | Source / fallback |
| --- | --- | --- | --- |
| Roads + pavement / P | src/city geometry driven by future data/city.config.json; optional source assets/source/city/street-profiles.blend | Full generated road/pavement mesh ≤35k triangles; ≤4 materials | Art-approved cross sections; scalar asphalt/concrete if texture fails |
| Kerbs, ramps, crossings / P | assets/graphics/city/road-markings.svg and generated approved profiles | Instanced segments; ≤15k visible triangles | Original markings, left-hand traffic; no decorative conflicting arrows |
| Street kit / A or approved P | assets/models/city/props/street-kit.glb | ≤25k triangles total unique kit; ≤5 materials | Bench, bollard, lamp, bin, planter, drain; original or licensed compatible kit; omit optional pieces if unavailable |
| Entrance story kit / A | assets/models/city/props/workshop-story-kit.glb | ≤35k unique triangles; ≤6 materials | Cases, racks, graphic boards, cabinet shells; no implied college equipment claims; omit secondary pieces |
| Plaza folded V / A | assets/models/city/props/plaza-folded-v.glb | ≤12k triangles; ≤2 materials; ≤0.3 MB | Original sculpture; approved simple authored folded profile as low LOD |
| Boundary kit / P + A | assets/models/city/props/boundary-kit.glb | ≤15k unique triangles | Walls, screens and gates; scene-data placement; simple approved boundary profiles are acceptable final fallback |
| Tree kit / A | assets/models/city/vegetation/district-trees-lod0.glb | 3 tree variants, ≤8k each LOD0 / ≤2k mobile; ≤2 shared materials | Licensed/original plausible species mix, consistent scale; low LOD then omit distant specimens |
| Planting / P + G | assets/textures/city/vegetation/planting-atlas-1k.ktx2 | Instanced simple approved meshes; avoid heavy alpha overdraw | Original/licensed atlas; opaque sage planting forms at low preset |
| Pedestrians / A, optional | assets/models/city/people/ambient-students.glb | ≤12k per character LOD0; ≤4k mobile; 3 shared variants | Licensed/original walk + idle; 12 desktop / 4 mobile maximum active initially; omit entirely on low preset |

Generated final content is appropriate for road ribbon meshes, curb/profile extrusion, marking placement, collision proxies, map lines and controlled instancing. Authored source shapes and art-reviewed placement remain required. Random cube buildings, improvised procedural car bodies and generated fake campus interiors are not final art.

## 7. Shared material and lighting manifest

| Family / class G | Proposed path pattern | Resolution / complexity | Rights and fallback |
| --- | --- | --- | --- |
| Architecture trim | assets/textures/city/shared/architecture-trim-{basecolor,normal,orm}-2k.ktx2 | One 2k set; ≤1.5 MB combined target | Original/licensed PBR; 1k reduced set, then scalar surfaces |
| Pavement/road | assets/textures/city/shared/street-{basecolor,normal,orm}-2k.ktx2 | One 2k set + tiling rules; ≤1.4 MB target | Verify metre-scale tiling; 1k then flat approved tones |
| Plaster/brick | assets/textures/city/shared/walls-{basecolor,normal,orm}-2k.ktx2 | One atlas/trim set; ≤1.5 MB target | Original/licensed; preserve consistent brick scale in reduced set |
| Metal/roof | assets/textures/city/shared/roof-metal-{basecolor,normal,orm}-1k.ktx2 | Shared 1k set; ≤0.7 MB target | Scalar metal/roughness fallback |
| Glass | Runtime material + shared reflection environment | No unique refraction texture; ≤2 glass variants | Simple tinted opaque/alpha material on mobile |
| Daylight environment | assets/lighting/envision-afternoon-1k.hdr | ≤0.8 MB target, loaded once | Original/rights-cleared HDRI; neutral hemisphere + directional light if missing |
| Startup environment | assets/lighting/envision-afternoon-preview-256.hdr | ≤0.25 MB | Derived from licensed environment with permitted redistribution; analytic sky if missing |
| Optional baked light detail | assets/textures/city/lightmaps/district-{sector}-1k.ktx2 | Maximum four 1k atlases initially; ≤1 MB combined target | Own baked output; omit on low preset if necessary |

Use explicit channel documentation for ORM (occlusion R, roughness G, metallic B). Do not load colour textures as data or apply colour transforms to normal/ORM maps. Shared textures should not be duplicated inside every GLB. For KTX2, configure supported decoder/transcoder paths and tested browser fallback during implementation; the present loader does not yet supply that pipeline.

Use deterministic sun/fill values after the vertical-slice review. Save a neutral material/chart capture alongside approved day-lighting references. No paid/postprocess effects are assumed by this specification.

## 8. Graphic, typography and fallback assets

| ID / class | Proposed runtime/source files | Budget / requirement | Source/licensing / fallback |
| --- | --- | --- | --- |
| Identity / G | assets/graphics/brand/envision-mark.svg; assets/source/graphics/envision-identity.svg | SVG with outlined mark; accessible text label separate | Original identity; text ENVISION fallback |
| Landmark signs / G | assets/graphics/city/signs/{hq,events,registration,campus,schedule,media,arcade,tsdc}.svg | 8 signs; each <50 KB SVG; ≤2 shared 2k raster atlases at runtime if needed | Original; clean DOM label fallback |
| Poster set / G | assets/graphics/city/posters/envision-{01..06}.svg; poster-atlas-2k.ktx2 | 6 compositions, one 2k atlas ≤0.6 MB target | Original identity artwork; no fictional event claims; omit posters if missing |
| Wayfinding / G | assets/graphics/city/wayfinding.svg; hud-icons.svg | Shared icon sheet <80 KB | Original map/arrow/camera icons with text labels |
| Arrival fallback / G | assets/graphics/city/arrival-district.svg | Authored overhead/oblique illustrated city; ≤150 KB | Original, matches actual district plan; simple DOM destination list if unavailable |
| Landmark fallback panels / G | assets/graphics/city/fallback/{hq,events,registration,campus,schedule,media,arcade,tsdc}.svg | 8 illustrated elevations, ≤60 KB each | Original approved elevation art; usable content titles if unavailable |
| Fonts / G | assets/fonts/anton-latin-400.woff2; archivo-latin-variable.woff2; jetbrains-mono-latin-400-600.woff2 | Combined initial subset target ≤180 KB; reserve layout dimensions | Obtain from official licensed distributions; keep OFL/license notices with fonts; system sans/mono fallback |

Brace/range patterns enumerate proposed filenames, not literal filenames containing braces. Store editable vector sources, palettes and export instructions in assets/source/graphics/. A texture with readable text must have sufficient resolution at the specified viewing distance; use projected DOM labels for essential selected-destination information, not as an excuse for unreadable art.

The final-art degraded mode may show illustrated destination panels and accessible content. A failure must not silently claim full 3D operation. Development graybox volumes are never the final published visual fallback.

## 9. Audio manifest

Keep uncompressed WAV masters outside the initial web payload; ship tested Opus/WebM with AAC/M4A alternative for browser compatibility. Load only after an audio gesture or explicit preference. All files below are planned class G assets.

| ID | Proposed runtime file(s), assets/audio/ | Length / target payload | Source / fallback |
| --- | --- | --- | --- |
| vehicle.idle | vehicle/field-car-idle.webm + .m4a | Seamless 3–5 s mono, ≤100 KB each | Own recording or redistributable vehicle library; soft generated engine cue |
| vehicle.load | vehicle/field-car-load.webm + .m4a | Seamless 4–6 s mono, ≤160 KB each | Clean load loop without recognisable commercial music; generated cue |
| vehicle.release | vehicle/field-car-release.webm + .m4a | 1–2 s, ≤60 KB each | Licensed/original; omit if missing |
| vehicle.surface | vehicle/tyre-asphalt.webm + .m4a | Seamless 3–5 s mono, ≤100 KB each | Own/library field recording; silence fallback |
| ambience.day | environment/district-afternoon.webm + .m4a | 20–30 s seamless stereo, ≤600 KB each | Original/licensed; no identifiable private conversations; silence |
| ui.motif | ui/envision-three-beat.webm + .m4a | <1.5 s, ≤50 KB each | Original composition/synthesis; existing generated short cue |
| ui.entry | ui/threshold-entry.webm + .m4a | <1 s, ≤30 KB each | Original latch/paper/fabric sound; generated click |
| music.optional | music/take-your-route-loop.webm + .m4a | 45–60 s seamless stereo, ≤1.5 MB each | Original commission or explicit web-interactive redistribution rights; music remains off if missing |

Select one supported codec per sound, not both. Keep audio optional in every acceptance test. UI feedback must also appear visually; no missing-audio state may block content or driving. Deliver loop points, gain recommendations, master credits and rights records.

## 10. College-supplied and verified assets

No item in this table is available locally yet. Filenames use verified IDs assigned after the college data review; do not copy prototype building IDs into a verified namespace without a confirmed mapping.

| Required input / class C | Proposed runtime path | Budget / preparation | Provenance / fallback |
| --- | --- | --- | --- |
| College identity | assets/graphics/tsdc/tsdc-approved-logo.svg | Prefer supplied vector + approved brand colours | College approval and usage permission; college name in plain text |
| Exterior photography | assets/photos/tsdc/{verified-photo-id}-1600.webp and -800.webp | ~180–350 KB large, ≤140 KB mobile; alt text/caption | Real supplied image, photographer rights and publishing permission; honest empty gallery |
| Festival memories | assets/photos/envision/{verified-photo-id}-1600.webp and -800.webp | Same responsive budgets; no initial autoplay video | Confirm event context/date, credit and usage permission; empty state |
| Video | assets/video/envision/{verified-video-id}-720.mp4 + poster.webp | Lazy load; disclose size for long videos; no initial payload | Supplied/licensed footage and music rights; poster/caption or omit |
| Floor images | assets/floorplans/tsdc/{building-id}/{floor-id}-plan.webp | Target 2048–4096 px long edge, ≤1 MB initial floor; tile only if necessary for legibility | College-approved plan image; remove nonpublic/security-sensitive annotations in approved export; labelled demo fixture until supplied |
| Room polygons | data/tsdc/floors/{floor-id}.json | Normalised image coordinates, room IDs, labels, source/version and verified status | Traced against supplied plan and validated; no guessed geometry |
| Indoor routing | data/tsdc/indoor-graph.json | Doors, corridor junctions, stairs/lifts, floor links, accessible edges and closures | College-validated connectivity; room search/hotspots without route claims if absent |
| Shell scan | assets/models/tsdc/{verified-building-id}/shell-lod{0,1,2}.glb | Initial sector target ≤150k triangles / ≤4 MB incl sector textures; mobile ≤50k | Authorised capture, cleaned/calibrated; plan view or explicitly identified prototype alternative |
| Floor scan | assets/models/tsdc/{verified-building-id}/{floor-id}/envelope-lod{0,1}.glb | Target ≤100k / ≤35k mobile; ≤3 MB selected sector | Floor-separated source, aligned origins and elevation; plan view |
| Room scan | assets/models/tsdc/{verified-building-id}/{floor-id}/{room-id}-interior-lod{0,1}.glb | Target ≤100k / ≤30k mobile; ≤3 MB selected room incl textures | Permission, cleaned privacy details, calibrated to plan; room information + real photo |
| Alignment | data/tsdc/scan-alignment.json | Units, axis, scale, origin, rotation, elevations, version and residual error notes | Survey/known control points approved by college; disable misleading overlays if calibration fails |
| College content | data/tsdc/college.json | Institution introduction, approved facts, sources and update date | College content owner validation; omit unsupported statistics |
| Events / schedule / registration | Future data/events.json + existing data/schedule.json | Confirmed IDs, categories, dates, time zone, venue IDs, rules, organiser/contact and endpoint | Organising-team source; pending states, never fake success |

Scan originals may be large and are authoring inputs, not runtime downloads. Clean faces, personal details, whiteboards and incidental private information before public export where necessary. Capture requires college permission. Do not infer inaccessible routes or floor accessibility from an image alone. An accurate exploded view requires separately aligned floor assets; one unsplit exterior mesh is insufficient.

## 11. Source, licensing and handoff requirements

Every external or commissioned asset must have a rights record before entering the runtime manifest:

- Asset ID, source author/vendor, source URL or commission reference, acquisition date and original archive filename.
- Exact licence text/version and proof of purchase/permission where applicable; original file retained unchanged.
- Permission for commercial/public web display, modification and delivery as downloadable browser assets. An editorial-only or no-redistribution licence is not sufficient for an embedded GLB without further permission.
- Attribution text/location and any trademark/model/property restrictions.
- College approval for institutional materials and permission to publish supplied images/plans/scans.
- Derivative export versions, responsible editor, geometry/texture byte counts and browser review status.

Proposed records: assets/licenses/{asset-id}/LICENSE.txt and SOURCE.md; compiled data/assets.manifest.json entries with id, status, class, provenance, source, licence, variants, transferBytes, triangles, materials, textureAllocationEstimate, bounds, anchors, loadPriority and fallbackId.

No purchases, downloads or licences have been represented as complete. Prefer original landmark/car commissions or original in-house modelling to avoid a visibly mismatched marketplace collection. Commodity material/vegetation/prop libraries may be licensed after visual and redistribution review.

## 12. Export and validation pipeline

1. Approve silhouette/elevation and physical envelope before detailed modelling.
2. Author at metre scale, Y-up, ground-contact origin; apply transforms and document the asset's local forward axis.
3. Model convincing close edges, UVs, materials and only the visible threshold set. Keep lighting baked detail separate from base colour where practical.
4. Add explicit anchors, named animation pivots and collision proxies; keep scan visuals distinct from interaction metadata.
5. Produce LODs, shared texture atlases, mipmaps and mobile variants. Preserve silhouette, signage and entry clearance.
6. Export GLB; evaluate Meshopt geometry and KTX2 texture delivery with the current Three.js loader during implementation. Vendor/version any required decoder files with their licences. Neither compression support nor decoder assets are presently implemented.
7. Validate mesh bounds, node names, materials, texture references, units and animation axes in the existing room/model tooling or a dedicated inspection route.
8. Test asset failures, slow load and disposal. Cache resources by ownership; instantiate/clone models intentionally instead of reparenting one cached object into several slots.
9. Record actual transfer totals, renderer statistics and frame-time traces from named desktop/mobile devices. Adjust art/LOD budgets before approving the next batch.
10. Mark browser-reviewed/approved only after visual and functional acceptance. Maintain a contact sheet with chase, cockpit and doorway views.

Blender, image tools and optional compression utilities are production tools; their use does not create a mandatory Node/build step for running the website. Do not ship .blend, source WAV, full-resolution scans or licence receipts in the initial runtime asset payload.

## 13. Production sequencing and fallback policy

### A — Graybox approval

Procedural road, simple vehicle proxy, collision proxies and two destination test volumes. Exercise both cameras, actual Auto Drive, parking and content return. Any placeholder visual is conspicuously labelled as development-only. No external art prerequisite for proving mechanics.

### B — Final-art vertical slice

Produce car exterior + cockpit; HQ; Registration; shared street/material kit; original identity/signs; arrival illustration; one approved daylight setup; three-beat sound motif. This slice proves eye-level quality and startup budgets. Do not commission/detail all eight landmarks before approving it.

### C — Functional and artistic expansion

Add remaining six landmark assets and content surfaces. Integrate existing games with scoped input. Deliver signage/posters before optional clutter. Ingest real college information and photography when available. Build plan-view functionality against a labelled fixture, then replace it with validated college data.

### D — Polish and verification

Final intro, audio mix, mobile LODs, graphics presets, transitions and optional people. Run route/failure/accessibility/performance acceptance in both camera modes. Quality is accepted through CREATIVE_DIRECTION.md criteria and CITY_LAYOUT.md route tests, not through file presence alone.

### E — Future scans

Authorised capture → cleanup → segmentation → calibration → compressed sector exports → college validation. This can follow city launch; never label a procedural replacement as an accurate twin to fill the gap.

Fallback hierarchy: approved lower LOD → reduced textures/scalar materials → illustrated district + destination panels + fully usable DOM content. Campus fallback: verified plan → supplied room information/photo → explicitly labelled demonstration. Audio fallback: generated cue or silence. Missing registration endpoint: pending state. Do not publish primitive architecture as the fallback for missing final art.

Release blockers: no usable car/camera navigation, unreliable Auto Drive, missing Quick Browse, unreadable essential signs/HUD, misleading campus accuracy, fake registration success, unlicensed final assets or sustained failure of agreed device budgets. Optional NPCs, extra interiors, music and decorative detail are deferrable. Missing real plans blocks claims of accurate TSDC navigation, not the separate fictional district or honest college-information content.
