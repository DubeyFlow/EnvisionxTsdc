# ENVISION — Codex Project Instructions

## Project identity and goal
ENVISION is a college event website for Thakur Shyamnarayan Degree College (TSDC), Mumbai. Transform the EXISTING website into a playable, explorable stylized-realistic 3D city that is also a fully usable event website. Visitors drive a car between distinct themed buildings representing About, Events, Registration, Campus Map, Schedule, Gallery, Arcade, and TSDC. This is not a racing game or a standalone tech demo.

## User's design history and non-negotiables
- Original vision: interactive 3D campus map, playful characters, event information and an unforgettable cinematic introduction.
- Subsequent punk redesign was criticized as too dark, confusing, and visually unappealing. Correct this with a bright, coherent, legible punk design, not generic cyberpunk.
- Final locked direction: stylized realistic 3D city; switchable first-person cockpit and third-person chase cameras (third-person default); BOTH free driving and automatic navigation.
- The city is the PRIMARY navigation system, not an isolated section. Each store/building represents a functioning website destination.
- Include Quick Browse for people who don't want to drive; registration and event information must never require driving.
- Preserve the existing codebase and working features; audit before changes. No blind full rebuild.
- Browser-native HTML/CSS/JavaScript with Three.js and GSAP. No mandatory Node.js, React, Next.js, or bundler migration. Respect the project's actual dependencies.
- The real TSDC building and all room/floor models are NOT available yet. Use clearly identified temporary architecture that can be swapped for accurate models later.
- The actual floor plan images and interaction reference have NOT been supplied yet. Do not fabricate the actual campus layout.
- No fabricated event names, dates, rooms, organizers, registration URLs or claims of implemented backend features.

## Experience sequence
1. Original cinematic intro, kinetic typography, music only with user gesture, skip/mute/replay.
2. Seamless reveal of a bright stylized-realistic city and the parked player's car.
3. Clear onboarding: Drive / Choose Destination (Auto Drive) / Quick Browse.
4. Driving exploration with readable storefront signs and landmarks.
5. Proximity trigger highlights building; park and press E/tap Enter.
6. Camera transition into functional content, without reloading entire app.
7. Return to the same car position and session.

## Art direction
- Warm paper/off-white #F2EBDD, ink/charcoal #242729, red #E83F36, yellow #F2D44B, sage #8DAE9B.
- Daytime or warm afternoon; readable street, sidewalks, landmarks, coherent architecture, PBR materials, posters, stickers, bold editorial typography, restrained graffiti and environmental animation.
- Stylized realism, not low-poly toy town or hyper-realistic asset dump.
- Avoid all-black palettes, neon/cyberpunk clichés, generic glassmorphism, random particles, endless tunnels/portals, generic cards, illegible distressed typography, overlong forced intro, and fake interactions.
- Intro can be cinematic and energetic but must be original, not a copy of any reference site.

## Destination buildings
Each must have unique visual identity, clear signage, trigger collider, safe parking node, navigation graph destination, actual functional content, and easy return:
- ENVISION HQ: about, vision, organizers.
- Event Arena: event categories, rules and details.
- Registration Hub: actual registration flow once real endpoint is configured; never pretend success.
- Campus Navigation Center: real floor-plan-based navigation once images arrive.
- Schedule Station: event times and venues from verified data.
- Media Garage: photos/videos/gallery.
- Game Arcade: optional real mini-games (not fake buttons).
- TSDC Building: college information, future digital twin entry.
Allow future destination expansion through data configuration, not hardcoded rewrites.

## Car simulation and cameras
- Third-person spring-smoothed chase camera default, cockpit first-person switchable with C or UI button. Switch without losing simulation state.
- Smooth acceleration, brake, reverse, speed-dependent steering, damping, wheel rotation, brake lights, collisions with simple proxies, safe reset.
- Suggested initial tuning (not fixed requirements): 35 km/h forward and 10 km/h reverse max; refine after playtests.
- Desktop: WASD/arrows drive, C camera, E enter, M map, R reset, Esc cancel auto navigation.
- Mobile: accessible steering, accelerator, brake, camera and enter controls.
- Fixed timestep for movement/collisions, interpolated render; avoid expensive full mesh collision.
- City navigation, not racing; forgiving controls, no damage/failure requirement.

## Auto Drive: actual navigation, not cinematic trick
- Connected road graph with nodes, edges, intersections, parking/approach points.
- A* pathfinding, smooth waypoint following, steering, braking, safe stop and enter prompt.
- Mini-map route display; cancellation/manual override; invalid/blocked route handling.
- Do not teleport or animate only the camera to simulate travel.

## UI and accessibility
- HUD: destination navigator, mini-map, navigation mode, camera toggle, enter prompt, controls, mute, graphics quality, Quick Browse.
- Readable labels at driving distance, keyboard focus, reduced-motion preference, accessible DOM versions of all critical content, WebGL failure fallback.
- Mobile-first interaction checks; never hide critical registration/info behind 3D.

## TSDC campus floor plan module
- Distinct from the fictional city. Actual floor plan image(s) are source of truth, supplied later.
- Floor switcher, zoom/pan/fit, clickable room polygons/hotspots, room details, event venue markers, search and deep links.
- Data-driven floors/rooms/markers; show clearly labeled placeholder demo until real images are supplied.
- Future digital twin: iPhone Pro LiDAR/photogrammetry, Blender cleanup, GLB export, separated building/floor/room IDs, lazy-loaded room models and optimized assets. Actual room layouts and dimensions must be verified; campus scanning requires permission.

## Technical design
- One primary Three.js renderer, single controlled render loop, scene/state lifecycle, asset loading and disposal, input manager, car controller, camera controller, collision system, road graph, auto-navigation, destination manager, HUD, mini-map, page router, campus viewer, performance manager.
- Separate config/data from 3D geometry: destinations, events, floor plans, parking nodes and GLB asset paths.
- Avoid duplicate listeners, stale animation frames, memory leaks and page reloads on section entry.
- Lazy load noncritical models, instancing, LOD, optimized GLB/textures, dynamic pixel ratio and quality presets.
- Target 60 FPS on suitable desktop and 30 FPS on midrange mobile; measure, don't assume.
- Preserve current project organization where sensible; don't force an arbitrary folder structure.

## Delivery process
1. Inspect repository files, identify stack, current state, working features and risks. DO NOT edit until you understand them.
2. Explain proposed architecture and a concise file-change plan.
3. Build and test a playable graybox: street, car, both cameras, collisions, at least two enterable destinations, actual content, return-to-car, working A* Auto Drive.
4. Expand destinations and connect existing verified event content.
5. Build floor plan viewer with clearly labeled placeholder until real plans are provided.
6. Polish art, intro, audio, HUD, transitions and mobile.
7. Profile, test and fix browser console errors, keyboard/touch controls, routes, registration behavior, accessibility and resource disposal.

At each milestone report files changed, what works, what was actually tested, issues and next actions. Do not falsely claim tests or features are complete.

## Definition of done
Visitor can load/skip intro, drive car, toggle cameras, select destination, auto-navigate, park, enter actual content, return to car, use campus map, and access all important information via Quick Browse, on desktop and mobile.
