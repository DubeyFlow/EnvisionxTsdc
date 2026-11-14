# Neon Rebellion — verified local asset inventory

Audit date: 14 November 2026. Distinguish **found**, **converted**, **browser-validated**, and **production-integrated**. None of these new assets is production-integrated in A/B.

## Found sources

| Asset | Actual local path | Bytes | Evidence / licence |
| --- | --- | ---: | --- |
| Downtown Standard source pack | `C:/Users/Chetan Dubey/Downloads/Downtown City MegaKit[Standard]/` | Full pack not copied | 153 glTF exports available; included `License_Standard.txt` confirms CC0 1.0. |
| Small shell | `assets/cyberpunk/buildings/Building_Small_1.gltf` + `.bin` | 27,435 + 1,556,100 | Matches downloaded JSON and BIN. |
| Medium shell | `assets/cyberpunk/buildings/Building_Medium_2_001.gltf` + `.bin` | 25,244 + 2,443,288 | Matches downloaded JSON and BIN. |
| Large shell | `assets/cyberpunk/buildings/Building_Large_2.gltf` + `.bin` | 22,880 + 3,345,228 | Matches downloaded JSON and BIN. |
| Modular men master | `assets/characters/Humans_Master.fbx` | 12,748,668 | 48 meshes incl. wardrobe/accessories, 24 clips, 62-joint skins. Official pack page CC0. |
| Modular women master | `assets/characters/modular-women.fbx` | 11,859,772 | 42 meshes incl. wardrobe/accessories, 24 clips, 62-joint skins. Official pack page CC0. |
| Sports car | `assets/vehicles/cyberpunk_car.glb` | 2,491,076 | Embedded author/title/exact URL/CC BY 4.0 match supplied Sketchfab source; 11,424 triangles, one mesh, one material, four embedded 1024px images. |

The project building exports initially lacked all required image files. Nineteen unique image dependencies were found beside the downloaded glTF exports; all corresponding BIN files already existed. No remote dependency fetching or substitute asset downloads were performed. FBX character materials have no external image maps.

## Selected browser candidates

Stored in `assets/models/neon-validation/`, referenced only by `data/neon-assets.json` and the validation workbench:

| Filename | Bytes | Triangles | Clip / rig budget | Status |
| --- | ---: | ---: | --- | --- |
| `Building_Small_1.glb` | 4,018,684 | 18,344 | Static; 13 source material slots | Selected architecture validation derivative |
| `Building_Medium_2_001.glb` | 3,442,648 | 25,612 | Static; 12 source slots | Selected architecture validation derivative |
| `Building_Large_2.glb` | 4,409,284 | 45,122 | Static; 12 source slots | Selected background/large-shell candidate |
| `man-punk.glb` | 417,484 | 5,500 | Four modular meshes, shared 62 joint objects; five clips | Selected animated civilian |
| `woman-punk.glb` | 427,900 | 5,956 | Four modular meshes, shared 62 joint objects; five clips | Selected animated civilian |
| `cyberpunk-car.glb` | 2,072,628 | 11,424 | Static combined mesh; no clips/skins | Visual candidate, wheel/cockpit work outstanding |

All are self-contained Meshopt GLBs. Buildings use 512px validation images: colour/WebP q86 and normal/ORM PNG. Unique processed images total about 3.42 MiB before embedding; embedding repeats shared image payloads across building files. This is acceptable for one-at-a-time validation, but production should share texture objects/atlases across shells and supply close-view/low-tier variants. They are not final 1K facade or GPU-compressed texture deliveries.

Exact hashes, source snapshots and all 48 clip entries/durations are in `artifacts/phase12/asset-build.json`. Twenty-eight original model/BIN/image files plus the MegaKit licence are preserved under `assets-source/neon-rebellion/` (about 73.27 MiB). Originals in their supplied locations remain untouched. The local server denies `assets-source`, backup and hidden URLs. Future deployment packaging must use an allow-list; do not publish the entire working folder, including sources, tools, reports or validation candidates.

## Identity and licence verification

- Men: [Quaternius Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html). Women: [Quaternius Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html). Both official pages explicitly list CC0, four swappable parts and 24 animations. The local content/rig/clip structure corroborates the user's identified packs; no author-published checksum was available for byte-identical verification.
- Car: [Cyberpunk car by 4d_Bob](https://sketchfab.com/3d-models/cyberpunk-car-b4301ff99d214d16a7a43708a5866bf0), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Embedded exact URL is especially strong correspondence evidence. Direct fetch returned 403; the indexed original model page confirmed title/author/rounded triangle count and Attribution licence. Required credit and changes are documented in `assets/models/neon-validation/SOURCE.md` and visible in the lab. This is not CC0 and must not lose attribution in production.

## Already working / retained

Original ENVISION Field Car source GLB and 158,344-byte optimized runtime GLB; Anton font/OFL; pinned Meshopt MIT and Basis Apache codecs; original generated road/PBR/sign textures and landmark development meshes. The existing car remains the city vehicle. No new candidate is preloaded or requested by the city.

## Still required for later quality

| Need | Origin / delivery | Fallback and gate |
| --- | --- | --- |
| Eight original facade compositions, neon signs, posters, billboards | Author ENVISION SVG/canvas graphics and selected MegaKit modules; per-landmark placement config | Existing temporary art until a facade passes road/entry and visual review. No primitive box passed off as final art. |
| Food stalls, vending machines, benches, vents/cables, signals, drones | Select compatible existing modules if present; otherwise author simple designed props or request a licensed source | Not found in the inspected standard export filenames; do not claim present/downloaded. Restrict to essential street details first. |
| Car separated wheels/pivots, lamp masks and cockpit solution | Edit supplied mesh in Blender when available; retain original atlas/UVs and attribution | Existing Field Car remains until adapter validated. Safe clear first-person view if no interior, explicitly disclosed. |
| Talk, sit, phone and vehicle-reaction animations | College/project original or approved licensed compatible clips, verified retarget | Unavailable; do not advertise those activities. Idle/Walk/Wave/Interact only as appropriate. |
| Original/licensed engine, ambience, music | Source record with author/licence/hash and optional playback | Existing optional synthesized sound remains, no autoplay or fake audio asset claim. |
| Actual TSDC exterior, floors, rooms, plans and current event/media/backend data | College-provided verified originals/permissions/configuration | Keep clearly labelled campus demo and truthful pending content. Fictional city never becomes a claimed campus map. |

No KTX2 encoder or Blender executable was found in PATH/standard installation folders. Local decoder support already exists. This pass uses the installed Three.js FBX loader/exporter and browser image encoder; it does not claim Blender conversion or KTX2 encoding.
