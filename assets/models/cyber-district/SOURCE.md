# Cyberpunk City playable district derivative

Cyberpunk City by golukumar / mortalityrexotable, CC BY 4.0.

- Source: https://sketchfab.com/3d-models/cyberpunk-city-3f24e5c5bf924f46b30d9a392afa9624
- Author: https://sketchfab.com/mortalityrexotable
- Licence: https://creativecommons.org/licenses/by/4.0/
- Untouched supplied master: `assets/cyberpunk/buildings/cyberpunk_city.glb`.
- Source correspondence and licence evidence: `NEW_CITY_ASSET_AUDIT.md`, `artifacts/new-city/licence-evidence.json`.

Reproduce with `node scripts/prepare-cyber-district.mjs`. All remaining architectural components stay in original relative positions, including large connected walls. The source road/pavement ground is retained. Low components with maximum height below .5 native units are omitted (except ground). Normals/world transforms are baked, vertices welded, geometry quantized and Meshopt-compressed. Original texture bytes/UV semantics are retained for used materials. Main runtime applies one uniform ×8 parent transform centred on native X=2.2048442219626736, Z=-0.175; source street positions define the playable road network; All quality presets retain every architectural material surface. No endorsement implied.

Full source/output hashes, geometry counts and modifications: `build.json`. Live attribution: `city-credits.html` and the Controls/HUD links. No source licence is changed and no model was downloaded by this integration.
