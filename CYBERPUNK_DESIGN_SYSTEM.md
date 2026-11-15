# ENVISION: Neon Rebellion — design system

Production specification for C–H. Approved Phase 12 direction replaces the older daylight palette while retaining readable, original ENVISION identity. The latest C correction implements **all eight destinations and surrounding city architecture**, with central image/video screen configuration. Content/HUD composition and D–I remain outside this update. See CITYWIDE_VISUAL_REVIEW.md for current captures; the following HQ benchmark notes are historical.

## Implemented C benchmark / review limits

Current city-wide correction: night sky `#111E32`, fog `#182E44`, readable structural metal `#465D6D` and raised ink `#263D50` lift the facade detail. Cyan/magenta/amber accents remain shared. All eight upper displays use the central billboard manager; image emission stays legible under facade spots. The three local light pools follow the nearest landmark. Imported surroundings share model LOD/culling with their original facade/roof details. See CITYWIDE_IMPLEMENTATION_REPORT.md for measured limits; the HQ-only paragraphs below describe the earlier checkpoint.

HQ now uses the verified Small/Mid-size MegaKit shells, an original split-E crown, oversized ENVISION broadcast graphic with TSDC/Mumbai identity, recessed cyan-framed entry, amber path and magenta/cyan facade light. Original furniture/planters/service equipment, raised cables and a three-building rear layer add local density. The actual footprint stays within the registry while the new crown reaches ~26.9 m. See [C visual review](MILESTONE_C_VISUAL_REVIEW.md) for actual screenshots and rejected first-pass details.

Implemented: blue fog/hemisphere, directional key plus three local HQ pools, High-only .19-strength / 1.25-threshold bloom, 8 Hz maximum billboard canvas updates, reduced-motion/store-page suspension, shared imported atlases, preset-aware shadows and frustum/instance reuse. Road roughness uses soft damp patches; selective reflected-light streaks are authored approximations, not live scene mirrors. No SSR, per-frame cube cameras, added particle spray, NPCs or traffic. Existing intro, HUD and content pages retain their prior composition; later G/H design below remains a specification.

The first HQ benchmark supports the visual language, but does not certify AAA quality, three-observer sign recognition, a complete metropolis or physical-device performance. The arrival plaza and seven other facades remain visibly less developed. Desktop P95 exceeds the strict 20 ms gate; short measured Medium/Low desktop runs include two >100 ms stalls each. High is close to its draw budget. Preserve these review limits when planning the next stage.

## Identity: a city transmitting an event

Treat the district as a civic broadcast network temporarily taken over by student creativity. Three recurring original motifs establish ENVISION: a split red E-shaped signal bracket, numbered destination bands 01–08 and interrupted horizontal transmission lines. These are designed as original ENVISION graphics; no borrowed game brands, district maps, HUD assets or pseudo-Japanese slogans. Architecture retains believable door heights, kerbs and masonry before electronic additions. The city has infrastructure and places people use, not a random collection of emissive towers.

Compose three layers: dark but visible structure; a few cyan/magenta/amber pools; bright, exceptionally readable entrances/signs. Night does not mean content panels become transparent. A single source of animated typography per street view is enough. Use quieter areas between landmarks; food/bench pockets sit outside travel/entry paths. Damp asphalt carries broad broken specular highlights, not a mirror of every sign.

## Colour tokens and use

| Token | Value | Intended role |
| --- | --- | --- |
| Atmosphere | `#081525` | Far blue fog / skyline separation |
| Structural ink | `#111C28` | Building shadow and page surface |
| Raised surface | `#1B2A38` | Opaque information panels / asphalt lift |
| Text | `#F3F0E7` | Main readable text |
| Secondary text | `#C3CFD3` | Metadata; test contrast on actual surface |
| Electric cyan | `#39D9EF` | Navigation, map focus, interaction affordance |
| Signal magenta | `#F16AAF` | Event/media emphasis and limited emissive signs |
| Rebellion red | `#FF655C` | ENVISION identity, explicit stop/error emphasis |
| Street amber | `#FFC66D` | Street pools, schedule/time, registration guidance |
| Confirmation | `#8EE2BE` | Actual verified success only |

Hex values are design starting tokens, not automatically contrast-certified for every pairing. Use white/secondary on opaque structural ink. Dark text goes on cyan/amber/red solid action fills; do not place white small text on bright cyan. Focus uses a 3px cyan outline plus 2px dark separation. Errors include text/icon and field association; route, venue and success never depend on colour alone. Avoid pure-black voids and saturated blue body copy.

## Type, grids and graphics

Retain the existing licensed Anton for compact primary headlines and system UI sans for body/forms until a separately licensed text font is supplied. Headline size clamp 40–104px on major page openings; section heading 26–44px; body 16–18px, line height 1.5–1.65, reading measure 60–72 characters. HUD/forms never use distressed, italic or condensed small text. Metadata can use system monospace, ≥12px. Headlines have actual semantic DOM text; no text raster as the only content.

Desktop composition uses a 12-column rhythm, 24–40px gutters, 72–96px section spacing. Phone uses four columns, 16–20px gutters, 32–48px spacing. Labels use simple rules, corner brackets and indices rather than repeating translucent rounded glass cards. Environmental posters use 70% headline/shape, 20% event/identity detail, 10% metadata; no fabricated event/date in a prop. Show ENVISION identity or clearly fictional city-wayfinding text while programme is pending.

Road hierarchy: matte lane/kerb cues first, interrupted cyan approach strips only at decision points, amber crossings, red restricted/service accents. Integrated storefront signs use lit but bounded type, with physical backing and a non-emissive readability fallback. Advertising motion stays behind navigation signs in contrast and size. Safe stopping bays remain obvious from both cameras and on Low.

## Lighting and materials

Use ACES/sRGB pipeline already present. Establish a low blue ambient/hemisphere base that reveals pavement/building faces. Add one broad moon/city key and local amber street pools; selected cyan/magenta facade light sells the electronic layer. Start without bloom, calibrate signs/exposure, then add selective emissive bloom as a quality option. Low uses no bloom/shadowed local lights; semantic signage must remain legible.

Asphalt: dark grey roughness around .25–.5 with uneven roughness/dry patches and restrained normal scale; never flat chrome. Sidewalk .65–.9; masonry .75–.95; paint .2–.4; exposed metal .35–.65 with physically coherent metalness. Windows use a controlled atlas/interior illusion and framing, not dozens of transparent layers. Puddles occupy a minority of visible road area; rain particles and SSR are not required. Shared reflection environment first; at most one carefully budgeted reflected surface on High if measured. Fog gives depth without hiding nearby intersections/people.

MegaKit's conventional masonry is the base. Add authored corner fins, cable routes, rooftop service silhouettes, recessed doors and original graphic structures that follow each building's shape. Do not tint eight shells identically and call them distinct cyberpunk landmarks. Preserve proportions and make the source's missing engine-specific fake-window shader an explicit task.

## Eight page compositions

| Destination | Signature composition | Functional detail retained |
| --- | --- | --- |
| HQ / digital archive | Large editorial title beside a narrow accession index; chapter sections with original transmission diagrams; timeline only from verified dates | About, purpose, verified college facts and explicit organiser availability. No invented history to fill timeline. |
| Events / selection arena | Large focused event presentation with categorical rail and animated content swap; rules/eligibility as clear document sheets | Pending programme when empty; verified detail, schedule/venue, actual registration actions only. |
| Registration / access terminal | Participant access-pass preview plus restrained steps: selection → details → review → real confirmation | Real validation, accessible error summary and service feedback; unconfigured service prevents submission, no fake receipt. |
| Campus / command console | Full-width light-readable plan in a dark instrument frame; directory and room inspector as collapsible side regions | Demo disclaimer, floor/search/hotspot/zoom/pan/fit/pinch/deep links; real-plan upload/config and future GLB remain separate. Never darken the actual plan until labels become unreadable. |
| Schedule / signal board | Date lane and strong time axis with filter band; selected entry expands readable verified references | Real timestamps/timezone/venues only; empty programme is an honest pending state. |
| Media / image depot | Edge-to-edge selected media with horizontal contact strip and editorial captions | Supplied verified media only, lazy loading, accessible fullscreen controls and video lifecycle. No placeholder photos presented as event evidence. |
| Arcade / play foundry | Bold asymmetrical game title strips, original game previews and visible controls | Existing three genuinely playable games; keyboard scope/exit/disposal preserved. Future games marked unavailable. |
| TSDC / civic record | Typographic fact sheet, official-source references and map/digital-twin status | Verified college information, no fictitious architecture/rooms or claims that the city is the campus. |

Every page retains a visible sticky **Exit Store / Return to City**, mute and keyboard focus treatment. On phones the page owns vertical scroll; background gameplay is suspended. The car position/yaw/camera mode are restored through existing StoreFlow. Quick Browse remains a secondary accessible dialog, not a permanent navbar or replacement homepage.

## Motion and interaction

HUD changes use 120–180ms opacity/translation ≤8px. Page opening uses 250–450ms staged title/rule/image movement; never delay readable text or focus. Content category changes 180–250ms; entrance/return retain the existing ~850ms camera interval, with a short graphic signal cut synchronized to state. Intro remains about nine seconds; improved shots show arrival silhouette → street fronts → car → exact chase pose. The camera's collision/obstruction tests continue to govern shots.

Use GSAP for composed UI timelines, cancel via the existing page AbortSignal; use the city clock for environmental motion. No independent interval per billboard/NPC. Ads refresh at 10–15 Hz texture cadence or animate mesh UVs in a shared update; freeze under reduced motion/page pause. No strobing >3 Hz, relentless scan lines, distortion over text, automatic car-camera shake, chromatic blur or fullscreen colour flashing. Reduced motion keeps direct state handoffs, static ads and readable first frames. Mute and audio unlock remain explicit.

Store approach highlights the physical sign/threshold subtly. Driving by never opens or stops anything. Stopped in the registered zone: readable contextual panel and keyboard/touch Enter. Auto Drive arrives, parks and waits. All animations must respect mutual state ownership; a visual flourish cannot trigger page entry.

## Audio and mobile

Keep original synthesized engine/road cues until actual original/licensed recordings exist. Future stems: low engine load, soft tyre-on-wet-road, quiet city air/electrical hum, short entrance/confirmation cues and optional music. Sound design may suggest a populated district without intrusive synthetic conversations. One shared user-unlocked context; no autoplay, no forced soundtrack. Mix speech/info cues ahead of music; duck on pages and silence hidden tabs.

Desktop retains unobstructed chase/cockpit street view, compact speed/mode, mini-map and destination control. Phone retains separate steering/pedals, camera/reset/nav/cancel, and stopped-enter region; minimum 48px targets with safe areas. Hide subordinate map/speed detail while a prompt needs space. Portrait map/page interfaces stack; landscape does not overlay pedals on the Enter action. Test 320×568 through tablets and real devices/virtual keyboards. Quality reduction removes decorative layers, not destinations, driving or essential content.

## Review checklist for later delivery

Use matched chase/cockpit approaches, all eight pages, Low/bloom-off, reduced motion and phone screenshots. Verify text contrast, 20 m sign readability, distinct silhouettes with floating labels hidden, no protected-route obstruction and no clipping/target overlap. Use actual scene timing/memory/requests for budgets; screenshots alone do not prove performance. The A/B asset lab is a technical inspection tool and is not the final cyberpunk visual benchmark.
