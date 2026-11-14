# Selected validation assets — not production city assets

Prepared 14 November 2026 from the user's existing local downloads. No substitute model was downloaded. Exact original/snapshot paths, SHA-256, texture conversions, source clips and output hashes are recorded in `artifacts/phase12/asset-build.json`.

## Architecture

Quaternius, **Downtown City MegaKit, Standard**. Included `License_Standard.txt`: CC0 1.0 Universal. The three supplied glTF documents and BIN files match the local downloaded exports exactly (JSON compared structurally; BIN by SHA-256). Nineteen missing image dependencies were resolved from that same export folder.

Validation derivatives: Meshopt geometry; colour images resized to 512px and encoded WebP quality .86; normal and ORM data resized to 512px, lossless PNG encoding. These are not KTX2 textures. Original images are preserved under `assets-source/neon-rebellion/`. Standard glTF does not include the source-engine fake-interior/window/wear shaders.

## Characters

Quaternius [Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html) and [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html). Official pages inspected 14 November 2026 both declare [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Supplied FBX files contain the expected four-part modular wardrobe structure, CharacterArmature/62-joint skin and 24 clips; this corroborates the user's identification. The author provides no published checksum here, so this is not a cryptographic comparison to an upstream archive.

Only each pack's four `Punk_*` parts and Walk, Idle, Idle_Neutral, Interact and Wave are exported. Source untextured material colours are baked into vertex colours; mesh material changes to rough PBR. Shared animated parent bones replace loader-inserted identity copies; four skins reference the same 62 joints. Skin weights are normalized. The imported FBX warning about more than four influences is recorded, not suppressed from the audit. Original sources remain untouched.

## Sports car — attribution required

**“Cyberpunk car” by 4d_Bob** ([author](https://sketchfab.com/3d_Bob)), [original model](https://sketchfab.com/3d-models/cyberpunk-car-b4301ff99d214d16a7a43708a5866bf0), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The local GLB's embedded author, title, exact source URL and CC-BY-4.0 metadata match the supplied candidate page; its 11,424 triangles also agree with the page's rounded 11.4k count. The source page confirms Creative Commons Attribution. Direct page retrieval returned 403; the search-indexed author page supplied the licence corroboration. No byte-identical upstream comparison is claimed.

Changes: Meshopt geometry compression/quantization and deduplication; no rigging, geometry redesign or texture repainting. The validation workbench displays this attribution. Before any production use, retain attribution in accessible production credits and disclose further changes. No endorsement is implied. The author describes the model as retrofuturistic game-inspired work; ENVISION's district/graphics must remain original.

Current car has one mesh/material, four embedded 1024px textures and no wheel/cockpit rig. It remains outside the production build for this milestone.
