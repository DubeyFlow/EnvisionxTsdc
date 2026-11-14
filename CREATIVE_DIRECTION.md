# ENVISION — Creative Direction & Production Specification

Version: 1.0 · 12 November 2026  
Status: DESIGN SPECIFICATION — awaiting approval for implementation  
Companion specifications: [City layout](CITY_LAYOUT.md) · [Asset manifest](ASSET_MANIFEST.md)

## 1. The experience

**ENVISION — Take Your Own Route.**

A warm, busy-looking festival district built around a customised hatchback and eight recognisable destinations. Visitors drive through a place with a coherent scale, street system and material language. They park at a landmark and enter the corresponding part of the website. Real Auto Drive and Quick Browse provide equally complete alternatives to manual driving.

The signature image is a cream car with an offset red graphic, parked beside a painted district diagram, framed by a red printworks canopy, yellow ticket pavilion and distant folded-roof map studio. The same environment continues from the introduction into play. There is no separate decorative hero scene.

This is a website whose primary navigation is spatial. Speed, racing, damage, police, combat and competitive driving progression are outside scope. Critical event and registration information never depends on driving skill.

### Identity principles

1. **A district that makes things.** Printworks, workshop, ticket hall, depot and survey studio references give the architecture a shared civic and creative purpose.
2. **Rebellion through composition.** Offset typography, oversized paint, repair seams and deliberate overprinting create punk character; the interface remains legible.
3. **Believable at eye level.** Pavement edges, door frames, glazing thickness, roof edges and material scale withstand cockpit viewing.
4. **Every landmark does a job.** Its silhouette, signage, parking and content communicate the same destination.
5. **One persistent visit.** Car pose, selected destination, camera preference, audio setting and discovery progress survive content entry and return.

ENVISION must have its own car livery, signs, façades, road graphics, sound motif and intro storyboard. Do not reproduce the interface, map composition, vehicle, camera sequence or architectural icons of GTA, cyberpunk games, Yuusuke, Zero University or another reference experience.

## 2. Scope, truth and approval

The city is a fictional ENVISION district. All dimensions and locations in CITY_LAYOUT.md are design coordinates, not a reconstruction of Mumbai or TSDC.

The city TSDC Building is an exhibition pavilion representing college information and digital-twin access. Its exterior must not be described as the real college. The real campus module is distinct and uses college-approved plans, room data and eventual scans. Until these arrive, show an explicitly labelled demonstration with the existing unverified metadata kept separate.

The present project has no authored GLBs, photographs, floor-plan images, scans or audio files in assets/. Existing assets/models/ and assets/photos/ contain only .gitkeep. The code does contain procedural geometry, canvas graphics and generated audio. All new artwork in this specification is **planned**, not downloaded or commissioned.

Creating these three specification files does not authorise application implementation, asset purchase, public deployment or campus capture. Implementation begins only after design approval.

## 3. Environmental visual hierarchy

Read the environment in this order:

| Priority | What the visitor sees | Composition rule |
| --- | --- | --- |
| 1 | Road ahead, car and next navigational decision | Keep the central 50% of the driving view clear of fixed UI |
| 2 | Destination silhouette and principal sign | One dominant sign per façade; no competing animated billboard |
| 3 | Entrance, parking bay and active route | Yellow route emphasis, charcoal text, repeated location icon |
| 4 | Material detail and environmental story | Concentrate detail at doors, corners and the first 2.5 m of façade |
| 5 | Optional discoveries | Small stickers and signals reward looking without resembling mandatory navigation |

At the arrival view, HQ and Registration are the near anchors; the Campus Center roof is the distant orientation cue. The Arena provides the largest building mass. Schedule has the only narrow vertical sign mast. Arcade uses the sawtooth roof. No building is identifiable solely by colour.

The city fills the viewport. Branding occupies a compact corner once driving starts; no persistent giant ENVISION title covers roads or buildings. A brief intro title is permitted only while the car is stationary.

## 4. Eight landmark briefs

Dimensions are maximum working envelopes, including permanent projecting canopies. Exact transforms, parking and thresholds are in CITY_LAYOUT.md. Final geometry must be authored from elevations and sections; a bevelled cube with a sign is not acceptable.

### 01 — ENVISION HQ / The Printworks

- Envelope: 30 × 22 m; 10 m main roof, 13 m maximum signage height.
- Silhouette: two unequal workshop bays, north-facing clerestory, offset folded red entrance canopy.
- Materials: warm plaster, cream corrugated roof, charcoal steel frames, pale concrete plinth, selective red-painted metal.
- Graphic: ENVISION HQ in large paper letters on a charcoal fascia; one overscaled red V wraps the entrance corner.
- Entry story: a modest poster assembly bench behind glazing, drying racks and a pinned district diagram. These are authored set dressing, not fabricated college history.
- Motion: slow roof-vent rotation and one restrained fabric pennant; no constant flashing.
- Website: festival introduction, purpose and confirmed organiser information.
- Required art: exterior, north entrance threshold and one shallow visible workshop set. No fully navigable interior required.

### 02 — Event Arena / The Assembly Hall

- Envelope: 32 × 34 m; 13 m roof, 16 m truss peak.
- Silhouette: long-span asymmetric roof with exposed end truss and a recessed loading-door entrance facing west.
- Materials: oxidised red brick, cream acoustic panels, painted steel, ribbed roof and deep door recesses.
- Graphic: EVENTS on the end truss; replaceable poster rails carry confirmed categories only. Unpublished panels use ENVISION artwork, not fictional event bills.
- Entry story: equipment cases, folded barriers and a view of a stage platform through the entrance.
- Motion: one slow banner response to wind; screen content changes only on interaction.
- Website: categories, individual events, rules and verified venue links.
- Distinction: the largest mass in the district; no giant neon stadium ring.

### 03 — Registration Hub / The Ticket House

- Envelope: 26 × 20 m; 7 m roof, 9 m sign.
- Silhouette: low curved-end pavilion, scalloped yellow queue canopy, one circular service window.
- Materials: cream ceramic tile, red powder-coated posts, yellow fabric, dark rubber floor strips.
- Graphic: REGISTRATION in charcoal on paper; a clear status panel says when the official link is unavailable.
- Entry story: an accessible-height counter and a tidy covered forecourt; no invented queues or participant counts.
- Motion: canopy edge movement and a mechanical status flap on state changes.
- Website: genuine registration URL or configured form. No simulated submission success or pretend backend.
- Distinction: most immediately actionable façade; closest visual partner to HQ.

### 04 — Campus Navigation Center / The Survey Studio

- Envelope: 30 × 22 m; folded roof peak 12 m.
- Silhouette: two broad folded roof planes over a glazed front, deep sage fins and a triangular roof opening.
- Materials: pale precast concrete, sage metal, paper-white roof, lightly tinted glazing.
- Graphic: CAMPUS MAP plus a folded-map icon. Do not put schematic prototype rooms on the façade as though they were accurate plans.
- Entry story: a large horizontal map table leads into the actual floor-plan interface.
- Motion: selection-based map projection reveal; no holographic portal.
- Website: floor selection, pan/zoom/fit, room search, hotspots, room details and verified venue navigation.
- Distinction: district navigation landmark. The real campus scene loads here using the shared application renderer.

### 05 — Schedule Station / The Timetable Hall

- Envelope: 28 × 20 m; 8 m roof, 17 m narrow sign mast.
- Silhouette: thin cantilevered station canopy, stepped ticket-hall roof and vertical timetable mast.
- Materials: cream enamel, brushed aluminium, charcoal ribs, limited yellow edge striping.
- Graphic: SCHEDULE on the mast, legible from both approaches. Timetable panels show published data or a calm announcement-pending state.
- Entry story: a large departure-board composition becomes the DOM schedule; avoid decorative fake departures.
- Motion: a short split-flap-style transition when a day/filter changes; instant update under reduced motion.
- Website: confirmed days, times, venue filters and links to the same event records used by the Arena.

### 06 — Media Garage / The Contact Workshop

- Envelope: 30 × 24 m; 9 m roof, 11 m parapet.
- Silhouette: three unequal garage bays, offset upper edit room and a broad pivoting shade panel.
- Materials: sage shutters, charcoal window frames, off-white render, brushed metal work surfaces.
- Graphic: MEDIA / GALLERY in a contact-sheet frame. Windows use original ENVISION graphic panels until genuine photography is supplied.
- Entry story: the selected garage aperture frames the gallery; captions and credits stay in readable DOM text.
- Motion: one shade-panel/door reveal per entry; lazy image transitions only after decoding.
- Website: real photographs and video, accessible lightbox, captions, credits and image load/error states.

### 07 — Game Arcade / The Play Shed

- Envelope: 28 × 24 m; sawtooth roof 11 m, 12 m sign.
- Silhouette: three sawtooth roof sections, chamfered corner entrance, small red blade sign.
- Materials: painted brick, enamel panels, patterned concrete entrance, dark aluminium glazing.
- Graphic: ARCADE, oversized checker motif restricted to the forecourt and shutters. Avoid covering the whole building with chequers.
- Entry story: three authored cabinet silhouettes introduce the existing games; signal hunt has its own small notice panel.
- Motion: restrained attract-loop graphics when nearby; stop when offscreen or in another destination.
- Website: Reflex Riot, Keyboard Chaos, Campus Run and Find the Signal; retain honest local scores.
- Distinction: playful roof rhythm, never a glowing casino façade.

### 08 — TSDC Building / The College Pavilion

- Envelope: 30 × 28 m; stepped roof 12 m, 14 m sign limit.
- Silhouette: terraced exhibition volumes around a shaded loggia; broad entry steps paired with a visible accessible route.
- Materials: warm pale stone, sage screens, paper-white walls, restrained red wayfinding.
- Graphic: TSDC / COLLEGE INFO. Actual college logo and institutional copy require approved source assets.
- Entry story: a calm exhibition wall of verified college material, followed by future scan entry when available.
- Motion: slow fabric shading response; scan transitions occur only after selection.
- Website: verified college information and available digital twin views.
- Mandatory caption: Fictional ENVISION pavilion · real TSDC information inside. The final city pavilion is intentional fiction, not an accuracy placeholder for the college exterior.

## 5. Player car — The Field Car

An original compact five-door hatchback: approximately 4.1 m long, 1.75 m wide and 1.5 m high. Rounded practical body, short bonnet, slightly squared wheel arches, real tyre sidewalls and a usable cockpit. No recognisable manufacturer badge or copied production-car body kit.

Livery: warm paper body, charcoal roof and bumpers, one offset red band that changes width at door seams, small yellow route arrow on the bonnet, restrained sage seat fabric. ENVISION on the rear quarter and a small district-map sticker in the cockpit. No racing numbers, sponsor decals or weapon/damage styling. Plate text: ENVISION, without a fabricated real registration number.

Required animated transforms: independently rolling wheels, front-wheel steering pivots, steering wheel, mild suspension/body pitch and roll, brake lights and reverse lights. Door opening and ignition detail are intro-only embellishments; building entry does not require a player-avatar exit animation. Maximum visual body roll 2 degrees and pitch 1.5 degrees under normal manoeuvres. First-person view excludes exterior pieces that obstruct visibility.

Default controls: WASD/arrows drive; C camera; E enter; M map; R safe reset; Escape cancels Auto Drive or closes the topmost content context. Hold-to-reverse follows braking to a stop. Initial speed tuning is 35 km/h forward and 10 km/h reverse, subject to graybox approval. No drift, boost, damage or scoring system.

## 6. Camera and cinematic specification

### Introduction: 9 seconds maximum before control

| Time | Shot | Production constraint |
| --- | --- | --- |
| 0–1.5 s | Close view of route sticker, instrument wake and ignition detail | Car stationary; original ENVISION three-beat sound motif only after audio gesture |
| 1.5–3.5 s | Wheel-height move along cream body, red stripe and painted kerb | 35–45 mm equivalent framing; no wheel spin suggesting travel |
| 3.5–6.5 s | Camera rises to reveal HQ, Registration and the Campus Center roof | Brand type briefly appears in clear sky space; no full-screen strobe |
| 6.5–9 s | Descend into the default chase pose behind the parked car | End on the exact live camera/car state; enable driving and dismiss titles |

Play, Quiet, Skip and Quick Browse are available from the first usable DOM frame. Quiet and Skip resolve to the same parked city state. Audio never starts without a gesture. Replay is explicit; returning visits can bypass the sequence. The city preloads during the opening; if assets are late, show the arrival illustration and usable navigation without extending a forced cinematic wait.

### Driving cameras

- Third person is default. Initial boom: 6.5 m behind, 2.8 m above the car; speed look-ahead 2–4 m; vertical FOV 48–55 degrees. Spring settling should take roughly 0.25–0.45 s without oscillation.
- First person uses the authored eye anchor at seated height, vertical FOV 58–66 degrees and a visible steering wheel/dashboard. Optional bounded drag-to-look recentres gently. No required pointer lock, head bob, horizon roll or motion blur.
- Camera collision retracts the chase boom before walls, then restores it smoothly. Normal driving must not put the lens through façades, ground or the car.
- C switches in 250–400 ms via a collision-safe path. Use a short cut if a safe path cannot be guaranteed; do not interpolate through the dashboard. Reduced motion uses an instant switch.
- Auto Drive uses the selected driving camera; no compulsory aerial camera or moving-car orbit.

### Destination entry and return

At rest in the entry zone, highlight the threshold and offer Enter. In 0.8–1.2 s, frame the entrance and resolve into a readable content surface visually aligned with that landmark. Save car transform, camera mode and navigation state before the move. Cancel/close restores the saved state; no page reload or hidden car relocation.

Quick Browse opens the same content directly and leaves the car untouched. Entering Campus switches scene/controller ownership through the same renderer. The floor-plan interface can remain DOM/SVG based. Unavailable interior artwork never delays the actual content.

## 7. Daylight, materials and environmental detail

### Lighting target

Warm afternoon, approximately 15:30 in visual character, not a claimed real-world solar simulation. Sun from the south-west; medium-length shadows; soft blue sky fill; neutral readable whites. Use one key directional shadow source, environment fill and baked local detail. No day/night cycle in the first release.

The main road, parked car and all entry signs must remain legible without artificial emissive boosts. Glass should show plausible restrained reflections, not mirrors everywhere. Increase indirect fill on north/east façades rather than adding coloured point lights to every building. Use exposure and a colour chart to approve lighting before full dressing.

Atmospheric depth: subtle desaturation and contrast reduction beyond roughly 110 m, with the far boundary softened around 180–230 m. No fog wall inside drivable streets. Sky stays pale blue/warm neutral; no orange apocalypse or black horizon.

### Material target

- PBR metal/roughness workflow; consistent UV scale; correct colour-space handling and non-colour data maps.
- Shared trim sheets for frames/kerbs/metal; unique hero maps only where a camera gets close.
- Broad surface variation first, fine detail second. Asphalt grain must not read as gravel; brick size remains consistent across buildings.
- Authored bevels: typically 10–30 mm on close architectural edges, proportional smaller detail for the car. Inspect under grazing light.
- Paint is mostly intact; wear occurs at contact points, shutter bases and kerbs. Limit decorative grime to approximately 15% of visible façade area.
- Avoid stacked transparent layers, expensive transmission and real-time mirrors on the baseline mobile preset.

### Dressing density

One authored story cluster per entrance, one larger cluster per plaza half, and sparse functional street furniture. Up to three poster designs per entrance cluster, with most walls left calm. Keep 3 m clear pedestrian corridors and all vehicle sight triangles clear. No litter simulator, random particles, continuous confetti or dozens of animated screens.

Optional pedestrians are ambient and remain behind road-edge barriers or in plaza zones. They are never presented as real student scans or participant counts. Add them only after driving and performance gates pass.

## 8. Colour, typography and graphics

| Token | Hex | Primary use |
| --- | --- | --- |
| Paper | #F2EBDD | UI surfaces, car body, light façades |
| Charcoal | #242729 | Body copy, structural frames, asphalt family |
| Vivid red | #E83F36 | Identity, landmark architecture, selected actions |
| Acid yellow | #F2D44B | Routes, parking prompts, focused controls |
| Muted sage | #8DAE9B | Planting, secondary façades and quiet panels |

Acid yellow is a graphic yellow, not an emissive lime. At a typical street frame, target about 55% neutral/paper/stone, 25% charcoal/asphalt, 10% sage/planting and 10% red/yellow accents, excluding sky. This is an art-review guide, not a colour histogram requirement.

Use charcoal text on yellow and sage. Use paper/charcoal combinations for essential small text. Red on paper is reserved for large display graphics unless the actual rendered contrast passes the UI target. Colour is always paired with text, icon or shape.

Typography: Anton for short display signs; Archivo for body/UI; JetBrains Mono for distance, time and controls. Limit launch loading to required subsets/weights. Target body 16–18 px, secondary UI at least 14 px; 12 px may be used only for optional metadata. Storefront signs use clean letterforms. Distressing is limited to decorative posters and never removes essential letter strokes.

Graphic system: an offset V assembled from two unequal strips, paired with a continuous broken-corner route line. Repeat it in the car band, map legend, corner sign brackets and content transitions. Original artwork, not an imitation of a game logo.

Street signs carry destination icon + short name + arrow. No fabricated geographical coordinates. Road markings distinguish lanes, raised crossings and pull-ins; optional graphic paint never resembles a contradictory traffic instruction. Use left-hand traffic consistently.

Posters use a three-level hierarchy: headline, visual, short metadata. Real dates, names, sponsors and institutional logos appear only from supplied/approved data. Until then, use original identity artwork such as MAKE / MEET / PLAY without implying a confirmed event listing.

## 9. HUD and content surfaces

HUD is a compact paper-and-ink instrument layer with solid surfaces, crisp borders and limited hard-offset accents. It must look related to the city signs. No translucent glass-card stack.

### Desktop, baseline 1440 × 900

- Top-left: compact ENVISION mark and destination navigator.
- Top-right: Quick Browse, sound, graphics and help; camera toggle stays directly accessible.
- Bottom-left: 200 × 150 px mini-map, route legend and expandable district view.
- Bottom-centre: contextual Enter/arrival prompt only when relevant.
- Bottom-right: camera mode, Free Drive/Auto Drive state and small speed readout. Speed is subordinate to navigation.
- Driving tips collapse after first successful movement; help remains available.
- Content mode: paper surface aligned to the entrance composition, up to 960 px readable width; 65–75 character body measure; clear close/back action. The world may remain at the margins without competing for input.

Choose Destination explicitly offers Auto Drive and Open Now. Opening a destination directly does not move the car. Registration and schedule are reachable within two actions from Quick Browse. Distances are city navigation distances, not real-campus walking estimates.

### Mobile portrait, baseline 390 × 844

- Top: 48 px minimum primary toolbar with destination picker, Quick Browse and overflow.
- Bottom-left: separate 56–64 px steering buttons. Bottom-right: independent 56–64 px accelerator and brake/reverse controls.
- Camera toggle and Enter sit above the thumb controls; no overlap with the browser home indicator.
- Mini-map collapses to a 96 × 96 px view or map button when controls need room. Full map is an intentional modal.
- Content and floor plans use a full-height DOM surface with their own scrolling; driving is paused.
- Landscape uses the same control sides with a smaller centre prompt. Do not require device rotation or tilt controls.
- Test simultaneous steering + acceleration, pointer cancellation, orientation change and interrupted gestures. Touch targets are at least 48 × 48 CSS px with 8 px separation where possible.

Keyboard focus is visible on every essential action. Focus moves into content on entry and returns to the invoking control on exit. Driving shortcuts are inactive in text fields, dialogs and games. Screen-reader/keyboard Quick Browse provides complete access. WebGL failure exposes the same content rather than an instruction to enable graphics as the only outcome.

## 10. Audio direction

Identity motif: three dry percussive notes with an upward final accent, designed from scratch. Optional instrumental music combines light breakbeat percussion, live-sounding bass and brief guitar/printshop percussion textures. Avoid recognisable melodies or commercial recordings without rights.

Separate buses: vehicle, ambience, interaction and music. Engine pitch follows vehicle load/speed; throttle release is audible but restrained. Tyre sound follows surface. Wind and distant workshop ambience are low level. Entry uses a short latch/paper/fabric accent, not a sci-fi portal boom. Arcade sound is local to active content.

Music defaults off until a gesture and remains optional. Master mute persists; content mode ducks ambience/music by about 6–9 dB. Essential cues have visual equivalents. No autoplay speech. Target mastered music around -18 to -16 LUFS integrated with true peak at or below -1 dBTP; verify perceived loudness across actual layers rather than mixing every source to the same number.

Generated audio may provide development cues. Final vehicle sound requires suitable recordings or licensed production; the currently generated score is not evidence that these recordings exist.

## 11. Runtime and content contracts

Native HTML/CSS/JavaScript, Three.js and GSAP remain the delivery stack; no framework or mandatory build migration. One renderer, controlled frame loop, input-context owner and asset registry serve city/campus modes. Animation must not create a second render loop per destination.

City state: INTRO → PARKED → FREE_DRIVE or AUTO_DRIVE → PARKED → CONTENT. Campus and Arcade activate scoped controllers under CONTENT. Pause on document hiding; clear held inputs and clamp simulation catch-up on return.

Auto Drive uses A* on directed lane/turn/parking edges and drives the same car controller. It brakes for curves and parking, stops safely on failure and yields to manual input. It never teleports the player. Route data, colliders and artistic geometry are separately versioned but validated together.

One event record connects Arena, Schedule, Registration and verified campus venue IDs. No event placement is inferred from the fictional destination architecture. The floor-plan module needs supplied images, room polygons, doors, corridors and vertical connectors; a polygon centre alone is not an indoor route.

Preserve existing deep links and games. Refactor renderer ownership, lifecycle and keyboard listeners before integrating them. Keep prototype campus IDs in their own namespace and map them to verified IDs only when a real correspondence is established.

## 12. Measurable acceptance gates

All measurements below are targets, not claims about the current implementation. Review at 1440 × 900 desktop and 390 × 844 mobile, with the specified quality presets.

| Gate | Pass criterion | Evidence |
| --- | --- | --- |
| Opening identity | HQ and Registration plus the distant Campus Center roof are visible in the final arrival shot; car and road remain unobscured | Annotated opening frame and continuous intro-to-drive recording |
| Landmark distinction | At least 4 of 5 unfamiliar reviewers match all eight silhouette thumbnails to labelled reference elevations after a short introduction | Recorded matching test; labels and colour removed from silhouettes |
| Driving-distance signs | Principal name readable at 25 m desktop and 15 m mobile; target capital height at least 20 px desktop / 18 px mobile in the capture | Fixed-distance cockpit/chase captures; DOM equivalent always available |
| UI readability | Essential normal text contrast at least 4.5:1; large text at least 3:1; body at least 16 px; 200% zoom keeps critical actions reachable | Contrast sheet, browser zoom screenshots, keyboard pass |
| Street coherence | No ambiguous route markings, visible road gaps, floating kerbs or entrance/collision overlap on any arrival path | Drive every approach in both camera modes |
| Material quality | No visible UV stretching, light leaks, missing textures or repeated close-range defects at 1–3 m; consistent brick/kerb scale | Contact sheet from all eight thresholds and cockpit |
| Authored final architecture | Eight approved elevations/silhouettes; no graybox mass used as final building art | Asset review against landmark briefs |
| Intro/transitions | Control by 9 s after Play; Skip/Quiet available immediately; entry/return 0.8–1.2 s; saved pose restored within 1 cm and 1 degree | Continuous recording plus state checks |
| Navigation | All eight destinations reachable through Free Drive, real Auto Drive and Quick Browse; no unannounced relocation | Route matrix and content-entry checks |
| Reduced motion | Intro bypass/quiet static reveal, instant camera switches, no body shake or forced decorative animation | Reduced-motion browser pass |
| Mobile | 48 px minimum essential targets; acceleration+steering works; no control clipping at safe areas or orientation change | Real-phone recordings in portrait and landscape |
| Performance | Desktop 60 FPS target, 95th-percentile frame time ≤20 ms; mobile 30 FPS target, 95th-percentile ≤40 ms on named test devices | Three-minute full-district trace, warm and cold runs |
| Content truth | No prototype room, unknown event date, fictitious contact or unconfigured registration result presented as confirmed | Content/data audit |

No performance pass may be inferred from desktop software WebGL alone. Freeze the actual desktop and midrange-phone test models at the graybox stage and include them in every report. Investigate stalls above 100 ms during driving; loading a remote destination must not block input.

## 13. Production plan and approval points

| Phase | Work and dependencies | Deliverable / exit gate |
| --- | --- | --- |
| 0 — Approve specification | Review these documents; confirm fictional district identity and college-content boundary | Explicit design approval; no implementation before this |
| 1 — Graybox mechanics | Route geometry, car proxy, fixed-step driving, both cameras, collision/reset, HQ + Campus content, actual A* Auto Drive, mobile controls and fallback | Playable navigation test; temporary geometry labelled; this gate does not approve final art |
| 2 — Complete functional district | All eight content destinations, shared data, Back/Forward, Quick Browse, integrated games, lifecycle cleanup | Repeated visits without duplicated input/render loops; all-destination route matrix |
| 3 — Floor-plan module | Build viewer against labelled demo fixture; ingest college images and connector data when supplied | Functional demo accepted separately from verified TSDC publishing; real routes require college validation |
| 4 — Final-art vertical slice | Car exterior/cockpit, HQ, Registration, one intersection, shared materials, lighting, graphic kit and intro | Approve chase, cockpit, doorway and mobile frames before producing remaining six façades |
| 5 — District artwork | Six remaining landmarks, plaza dressing, licensed audio, real gallery content when supplied | Eight approved silhouettes; consistent art; mobile budgets met |
| 6 — Release qualification | Real devices, WebGL loss/fallback, accessibility, asset failures, route failures, content audit, resource lifetime | Documented acceptance evidence; unresolved items explicitly listed |
| Later — Digital twin | Authorised capture, cleanup, calibration, floor/room segmentation | Verified scan sector aligned to plans; streamed without breaking existing links |

Asset artist/environment artist, interaction developer, graphic designer and college content owner are production roles; this document does not assert those people are assigned. Do not promise a final-art delivery date before asset availability and vertical-slice approval. Optional NPCs, extra interiors and decorative animation are cut first if they threaten navigation, readability or performance.

Each milestone reports exact files changed, assets actually present, tests performed, issues, measured performance and the next approval. Graybox approval authorises expansion of function; final appearance requires the separate vertical-slice review.
