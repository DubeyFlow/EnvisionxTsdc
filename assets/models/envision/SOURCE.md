# ENVISION Field Car

Original project-authored geometry created for ENVISION on 13 November 2026.
No manufacturer model, third-party vehicle, textures or scan was downloaded.
Project ownership/licensing governs this asset; it is not represented as CC0.

- Authored/reference export: `field-car.glb`, 1,241,800 bytes, 12,692 triangles including cockpit.
- Phase 11 runtime: `field-car-optimized.glb`, 158,344 bytes using EXT_meshopt_compression. Transfer is 87.25% smaller. `optimization.json` records the pinned tools and sizes. The original export is retained; run `scripts/optimize-field-car.mjs` after regenerating it.
- Editable source: `src/city/FieldCar.js` and `src/city/MeshPrimitives.js`.
- Reproduce: `node scripts/build-field-car.mjs` with the pinned development dependencies.
- Metres, Y up, local forward −Z; wheel radius 0.34 m, axles at Z ±1.25 m.
- Body/Cockpit visibility groups; Pivot_FL/FR/RL/RR steering parents; Wheel_FL/FR/RL/RR roll nodes; SteeringWheel; Instrument; BrakeLightMaterial; ReverseLightMaterial.
- Scalar PBR surfaces, runtime original ENVISION labels and live instruments. Materials rebind by exported names to the shared palette. Static surfaces batch inside the rig without merging animated pivots.
- After handoff, AssetRegistry loads the optimized GLB once using the local decoder. A load/rig failure retains the authored source mesh with the same controller and cameras.

Status: locally rendered development art, awaiting final art approval. Still requires a production UV/trim atlas, material consolidation, explicit LOD variants, model-format validation and artist review of body/door contours. This file does not claim final automotive surface quality or a commissioned Blender asset.
