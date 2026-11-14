# HQ district architectural assets

Quaternius — [Downtown City MegaKit](https://quaternius.com/packs/downtowncitymegakit.html), Standard version; **CC0 1.0 Universal**, see included `License_Standard.txt`.

Promoted from the user's verified local `assets-source/neon-rebellion/` snapshots, not downloaded by this milestone. `hq-shell.glb` uses Building_Small_1; `hq-context.glb` uses Building_Medium_2_001. Original models and images remain untouched. Exact source paths, texture hashes, output hashes/bytes and geometry counts are in `hq-shell.json`.

Changes: Meshopt compression/quantization; three facade colour images resized to 1024px/WebP q88, remaining colour images 512px/WebP q88; normal and packed ORM maps 512px/lossless PNG. Runtime materials adapt to night lighting; emissive-map window treatment is an authored approximation, not the pack's source-engine window shader. The two models share matching texture objects at runtime. Clone/instance transforms assemble HQ and its backdrop; no real TSDC architecture is claimed.

Original ENVISION crown, portal, graphics, furniture, rooftop equipment, cables, roughness and reflected-light artwork are native project-authored geometry/canvas code in `src/city/neon/`. No car or NPC asset was promoted in Milestone C. No new audio was downloaded.
