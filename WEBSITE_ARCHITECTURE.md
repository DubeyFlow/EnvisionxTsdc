# Website architecture — BREAK THE FRAME

## Product boundary

The festival website is now /. The preserved driving experience is optional at /world/. No React, bundler migration or mandatory Node production runtime was introduced.

## Static routes

Each route has its own index.html: /, /about/, /events/, /register/, /schedule/, /gallery/, /experiences/, /campus-map/, /world/. Directory URLs work directly and on refresh using ordinary static hosting. No SPA catch-all or deployment configuration is required. The repository had no netlify.toml; nothing was deployed.

## Shared website layer

- src/festival/components.js: shared header, full-screen menu and footer; static page markup remains a fallback when scripting is unavailable.
- src/festival/festival.css: shared tokens, typography, art direction, layouts, content adapter styles and responsive rules.
- src/festival/site.js: menu/focus, optional motion, legacy section redirects and lazy content adapters.
- assets/site/world-preview.webp: compressed local screenshot derivative; the homepage never imports Three.js or vehicle/physics/NPC modules.

Registration reuses mountRegistration and RegistrationService without modifying them. Events/Schedule reuse mountProgramme and verified-event filtering; Gallery reuses mountGallery and its publication gate. Data files and endpoint configuration are unchanged. Form submissions are enabled only by the existing verified configuration and event requirements; no local success is invented. This is preservation, not new Part 2 feature development.

## World preservation

The previous city document was copied to world/index.html before replacing the root. Its root base URL preserves all asset/data/module paths. DestinationManager's three history writes now explicitly retain location.pathname + location.search, keeping store and campus fragments under /world/ despite the asset base. A separate world-return.css styles the new Return to Website link. Vehicle, road graph, colliders, car tuning, renderer, camera, NPC, billboard and store-content implementation files are unchanged in this part.

city.html redirects to /world/ with query/hash retained. Root #store/ links and supported legacy city aliases redirect to /world/. The new homepage #manifesto remains the new editorial manifesto. Original development previews remain available.

/world/#store/hq and other section URLs refresh into the existing full-screen store content and exit to /world/#city. The original demonstration floor-map viewer remains in that preserved world only. /campus-map/ is a static coming-soon page with no map renderer, floor navigation or pathfinding.

## Development and validation

Run node scripts/serve.mjs and open http://127.0.0.1:8000/. Node is optional development tooling. scripts/verify-rebirth.mjs checks direct URLs, refresh, links, mobile menu, lightweight requests and actual world driving/entry/return. Existing world unit fixtures now read world/index.html; browser-harness defaults to /world/. No world is embedded in a festival page.
