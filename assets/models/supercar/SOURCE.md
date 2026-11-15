# Supplied supercar derivative

Cyberpunk car by **4d_Bob**, CC BY 4.0.
Source: https://sketchfab.com/3d-models/cyberpunk-car-b4301ff99d214d16a7a43708a5866bf0
Author: https://sketchfab.com/3d_Bob
Licence: https://creativecommons.org/licenses/by/4.0/

Source correspondence was corroborated in A/B against the downloaded model's embedded metadata, geometry and appearance. Untouched original: `assets/vehicles/cyberpunk_car.glb`. Validated intermediate: `assets/models/neon-validation/cyberpunk-car.glb`. Exact source inspection/hashes and output metrics: `rig.json`.

Reproduce with `node scripts/prepare-supercar.mjs`. The offline script bakes source world transforms, normalizes to metres, separates whole connected tyre/rim/disc islands into four wheel pivots, preserves all 11,424 triangles and original UVs/textures, and writes a Meshopt GLB. Brake calipers stay fixed. Runtime adapter adjusts emission and adds headlight spots, reverse LEDs and subtle underglow. No replacement car or duplicate wheels. No usable cockpit; hood view fallback.

Production attribution: `vehicle-credits.html`, linked from the city after this model loads. Modifications are identified; no endorsement is implied. No newly downloaded textures, audio or models.
