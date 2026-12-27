# District Zero download report

## Acquired and validated

| Source | Local original | Bytes | Initial validation |
| --- | --- | ---: | --- |
| [Quaternius Modular Sci-Fi MegaKit Standard](https://quaternius.itch.io/modular-sci-fi-megakit) | `originals/architecture/modular-scifi-standard.zip` | 48,559,316 | Opened ZIP, 1,195 directory entries, bundled CC0 license |
| [Quaternius Sci-Fi Essentials Standard](https://quaternius.itch.io/sci-fi-essentials-kit) | `originals/props/scifi-essentials-standard.zip` | 166,910,545 | Opened ZIP, 297 entries, bundled CC0 license |
| [Quaternius Universal Animation Library Standard](https://quaternius.itch.io/universal-animation-library) | `originals/animations/universal-animation-standard.zip` | 15,904,933 | Opened ZIP, 12 entries, bundled CC0 license |
| [ambientCG Metal 032](https://ambientcg.com/view?id=Metal032) | `originals/textures/Metal032_1K-JPG.zip` | 3,650,556 | Opened ZIP and matched publisher size, CC0 reference |
| [Poly Haven surface and lighting assets](https://polyhaven.com/) | `originals/textures/`, `originals/hdri/` | Per-file sizes and hashes in JSON | Actual publisher response sizes matched for all recorded downloads |

The Quaternius downloads used itch.io’s public free checkout. Models and texture resources were extracted as data. The validation reports include [pack hashes](quaternius-downloads.json), [original Poly Haven downloads](poly-haven-downloads.json), [supplemental pavement and evening lighting](poly-haven-supplement.json), [ambientCG archive contents](ambientcg-download.json) and [extraction results](extraction.json).

## Blocked downloads and replacements

The Sketchfab metadata endpoint returned records for all 13 models. A repeat check confirmed that the authorized download endpoint returned HTTP 401 for all 13 unauthenticated requests. See [model-by-model API results](sketchfab-status.json) and the [authorized download documentation](https://sketchfab.com/developers/download-api/downloading-models).

| Exact manual download page | District Zero replacement |
| --- | --- |
| [Futuristic City](https://sketchfab.com/3d-models/futuristic-city-6fdf07c39ac945b2a3835932e72c5234) | Original structural cores and street composition |
| [CyberCity 2099 V2](https://sketchfab.com/3d-models/cybercity-2099-v2-3b61335c2a004a9ea31c8dab59471222) | Original layered skyline |
| [Sci-Fi City Builder](https://sketchfab.com/3d-models/sci-fi-city-builder-modular-set-f69c7f91e32548c2bf46cd957a286865) | Original angular façades and verified Quaternius fittings |
| [Sci-Fi City Ring](https://sketchfab.com/3d-models/city-ring-sci-fi-91e77c9d2f8242309101714809e6c353) | The Frame plaza and logo installation |
| [Sci-Fi Hallway](https://sketchfab.com/3d-models/sci-fi-hallway-free-44fd25310d2240908027390a078368e1) | Original glazed bridges and lift |
| [Cyberpunk Hovercar](https://sketchfab.com/3d-models/free-cyberpunk-hovercar-3205b1075bb44ffc826bce0c2a04d74c) | Original flight hulls. The source record specifies CC BY-SA. |
| [Futuristic Sci-Fi Car](https://sketchfab.com/3d-models/futuristic-sci-fi-car-525bb5ad44d34ad1b74aca686ea836a4) | Existing licensed drivable supercar |
| [Game-Ready Hovercar](https://sketchfab.com/3d-models/hover-car-low-poly-sci-fi-game-ready-95fc47d2715247f89c8e359dc1838b14) | Original instanced flight hulls |
| [CAT-350 Civil Air Transport](https://sketchfab.com/3d-models/cat-350-civil-air-transport-ad3b03c1782940f0a9e5a2e192652dc9) | Original elevated railcar. The source record specifies CC BY-SA. |
| [PBR Street Props](https://sketchfab.com/3d-models/pbr-street-props-pack-game-ready-8013d8e6af4645d1a7c3d5b24054bfc8) | Quaternius fittings, surface maps and original street infrastructure |
| [Sci-Fi Mission Props](https://sketchfab.com/3d-models/low-poly-functional-props-sci-fi-mission-pack-a08155f445b64e4b8fd9ebbd60408bfd) | Original terminals, signal installations and Quaternius console |
| [Sci-Fi Humanoid Robot](https://sketchfab.com/3d-models/sci-fi-humanoid-robot-12ad786ecde246e5854a61fd4f67ed49) | Original sculpted Signal Guardian |
| [Sci-Fi Robot Character Pack](https://sketchfab.com/3d-models/sci-fi-robot-character-pack-9-unique-designs-aa5f8d7a53b847fa80f32f96a71160c7) | Existing optimized pedestrian rigs |

The [Cyberpunk Game Kit](https://quaternius.com/packs/cyberpunkgamekit.html) publisher links to a browsable Google Drive folder. The attempted direct file transfers returned HTML instead of the selected source data, so those payloads were excluded. [Per-file status](cyberpunk-download.json)

The [Kenney Space Kit](https://kenney.nl/assets/space-kit) was evaluated as a flight substitute. The publisher page presented its interactive free download action and no direct archive link in the response. District Zero uses the authored flight hulls and railcar. The unmatched pavement API name was replaced by [Brick Crosswalk](https://polyhaven.com/a/brick_crosswalk). The interrupted Industrial Sunset download was replaced by the fully verified [Modern Evening Street](https://polyhaven.com/a/modern_evening_street) HDRI. The independently verified [Urban Street 01](https://polyhaven.com/a/urban_street_01) download remains reference material.
