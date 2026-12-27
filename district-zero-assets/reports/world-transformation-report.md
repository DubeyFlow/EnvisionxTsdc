# ENVISION — District Zero transformation

District Zero rebuilds the playable world around Zero Avenue. A short interruptible camera settle frames the avenue on entry. The existing car, six cross streets, side road, parked entrance zones, Auto Drive graph, cameras, destinations and store routes remain connected. The former city GLB is retained as a local asset and the District Zero route does not request it. The original road and sidewalk envelopes still supply collision and pedestrian data.

## Architectural destinations

| Place | What visitors see and do |
| --- | --- |
| The Frame | An illuminated public plaza with the official ENVISION logo, offset structural ribs, raised arrival gantry and paved observation-lift bay. |
| Event Arena | A stadium canopy on seven tapered supports with live programme graphics and a deliberate entrance to Events. |
| Access Control | Slotted checkpoint towers, a luminous threshold and the current registration-service status. It opens the existing festival-pass page. |
| Memory Vault | Four stepped, glazed exhibition bays and an archive board that uses verified photographs when configured. The existing Gallery opens from its entrance. |
| Time Tower | A visible mechanical dial, stepped crown and live listings with dates or times when supplied. Its Schedule entry uses the existing route. |
| Campus Command | A wide terraced command centre with roof dishes, Level 06 graphics and previews of the actual completed campus model. The real map runs on its own page. |
| ENVISION HQ | A cantilevered structure with the official mark, angular structural banners and the About entrance. |
| Arcade and TSDC | Two additional retained destinations with District Zero façades and preserved access to their existing content. The TSDC street frontage is fictional. |

Awning structures, façades, side routes, transit bridges, pavements, road arrows, crossing marks, streetlights, benches, drainage details, signage and source-licensed fittings establish the streetscape. Midground structures use geometric silhouettes, metallic panels, grating, windows and cooler reflected light. Instanced towers and windows sit behind atmospheric distance falloff. The street art uses the existing site and logo blues `#0866f5` and `#046af8` against slate, ice and dark navy.

## Interactions and presentation

- The **Signal Guardian** is an original projected mechanical figure above the avenue. Directional highlights, halftone and scan patterns live in its materials. It moves subtly and reacts during Reality Breaks.
- **Reality Breaks** separate fixed-location illustrated plates for a few seconds and reconstruct them around the avenue. The event relay can trigger one, and nearby exploration can reveal one periodically. Collision shapes stay stable. Reduced motion removes the moving effect.
- **Living billboards** share central programme, schedule, registration and media data. Event posters reuse the existing artwork. Nearby entrances brighten their signage, and physical entry uses a short transition before the corresponding site page. Quick Browse remains available without driving.
- **Transportation** uses instanced flying hulls on bounded routes and an elevated railcar. The existing animated pedestrians keep their routes, skeletons and density controls. Foot travel is absent from the existing World’s car-based movement model.
- The **observation deck** opens from a marked parking bay and provides elevated framing over The Frame and the avenue. Its lift interaction changes viewpoint while the actual car waits at street level. Photo mode preserves the gameplay camera, supports bounded panning and field of view, and saves a PNG.
- Optional **secret transmissions** retain local discovery state and work independently of registration and the event programme. The World’s audio uses original synthesis and starts after the visitor enables sound.

## Changed files

- `world/index.html` contains the District Zero shell and the new camera controls.
- `src/city/CityScene.js`, `CityApp.js`, `WorldExperience.js`, `CityAudio.js`, `CityHUD.js`, `PerformanceManager.js` and `main.js` connect the new district to its existing lifecycle, graphics, driving, site routes and audio controls.
- `src/city/district/` contains the scene architecture, shared materials, lighting, atmosphere, mounted kit details, billboards, observation and photo controls, and the HUD stylesheet.
- `district-zero-assets/` contains the authorized sources, runtime assets, developer previews, generation scripts, credits, inventory and reports.
- `.gitignore` excludes source archives from ordinary Git publishing, and `scripts/serve.mjs` blocks local HTTP requests for them. `scripts/verify-district-zero.mjs` exercises the real route in Chromium. `tests/dense-layout.test.mjs` verifies that District Zero uses the calibrated source surface while leaving the previous environment file intact.

## Visual review and limits

The plaza, competition venue, access-control gates, stepped exhibition bays, clock face and command centre have distinct silhouettes at street level. The strongest composed views are from the plaza corner, the side of the Guardian and the elevated deck. The main avenue has a single connected corridor structure, so it retains the original city’s road rhythm. Some distant towers deliberately have simplified geometry, and the car-based experience keeps the deck viewpoint stationary. Hoverboard exploration and new player locomotion are outside this implementation. Gallery and event displays follow the current approved data, with media, dates and registration availability pending where applicable.

[Desktop and mobile shots](../../artifacts/district-zero/) · [Asset inventory](../asset-manifest.json) · [Technical and content guide](../README.md) · [Source credits](../ATTRIBUTIONS.md)
