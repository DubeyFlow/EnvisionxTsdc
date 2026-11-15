# Curated city architecture

Derived only from the user's existing verified **Quaternius Downtown City MegaKit Standard**, CC0 1.0 Universal. Original source page: [Downtown City MegaKit](https://quaternius.com/packs/downtowncitymegakit.html). Included licence: [`../License_Standard.txt`](../License_Standard.txt). No models were downloaded for this city-wide update. Original source snapshots under `assets-source/neon-rebellion/` remain unchanged and are not runtime assets.

| Runtime file | Supplied model | Bytes | Full / Low full triangles | Podium / Low podium triangles |
| --- | --- | ---: | ---: | ---: |
| `small.glb` | Building_Small_1 | 4,562,376 | 18,344 / 10,664 | 10,811 / 6,565 |
| `medium.glb` | Building_Medium_2_001 | 4,405,892 | 25,612 / 20,822 | 16,351 / 13,143 |
| `large.glb` | Building_Large_2 | 5,476,988 | 45,122 / 26,106 | 25,145 / 15,745 |

Reproduce with `node scripts/prepare-city-assets.mjs`. The pipeline bakes source transforms, normalizes the base/origin, clips source-derived lower-rise podiums at 10.5/14/15.3 m while preserving original floors/materials/UVs, creates independent meshoptimizer LODs, and writes self-contained Meshopt-compressed GLBs. Original ENVISION facade roof caps close the clipped surfaces at runtime. `build.json` records actual hashes, texture/dependency inspection and geometry counts. LOD ratios vary because source seams and borders are retained; they are not advertised as a uniform 65% reduction.

The three files share their matching source atlas textures/materials at runtime. No source character, FBX pack, sports car or entire MegaKit inventory loads into the city. Fake-interior textures have an authored warm emissive approximation; the source engine's interior shader has not been ported. These fictional city compositions do not depict measured TSDC architecture.
