# ENVISION pedestrian runtime assets

Prepared 15 November 2026 from the user's already validated local Quaternius characters. No character, animation, texture or wardrobe was downloaded for D1/D2. Original FBX and validation GLBs remain unchanged.

- [Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html), CC0 1.0, verified in the preceding asset audit.
- [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html), CC0 1.0, verified in the preceding asset audit.

The source files' four-part Punk wardrobe, armature, 62 joints and source clip inventory match those packs structurally. This is not a byte-identical comparison with an upstream archive; the author did not provide a published checksum in that audit. The exact local input/output hashes and conversion checks are in `build.json`. The MegaKit building licence is not presented as the character licence.

`man-punk.glb` derives from `assets/models/neon-validation/man-punk.glb`, `woman-punk.glb` from the corresponding women file. Only verified `Punk_Head`, `Punk_Body`, `Punk_Legs`, `Punk_Feet` and the actual Walk, Idle, Idle_Neutral, Interact and Wave clips are retained. There are no new clothing/accessory models, invented talk/dodge clips, textures or lip-sync.

The production conversion rebases each part's geometry into a common inverse-bind basis, verifies that the same affine transform is valid for all 62 joints, and merges the four parts into **one skinned mesh / one material / 62 joints** per character. Original clip tracks, skin weights and source vertex colours are preserved. Meshopt compression and quantization retain sampled deformed surfaces within 0.023 mm of the validated inputs (the enforced tolerance is 2 mm). Four garment recolours are authored at runtime through a verified-clothing-only vertex mask; skin and hair colours are unchanged. Heights vary through the outer actor transform.

Reproduce with `node scripts/prepare-npc-assets.mjs`. It also samples foot-ground offsets and stance travel for Walk (about 1.342 m/s at source scale) to calibrate locomotion playback. `manifest.json` is the small runtime metadata file; `build.json` is the full offline evidence record. Runtime only loads these two GLBs and the manifest; FBX master packs, unused wardrobes, combat clips and the sports car are excluded.
