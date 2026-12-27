# District Zero optimization report

The five installed models use self-contained GLB, Meshopt compression and resized material maps. Triangle counts describe the geometries before instancing. The validator reopened every packed GLB and checked triangle, skin and animation inventories against its source. All five retain UV0. They are static props and have no skin or animation clips. Model and texture details are in the [GLB report](models.json) and the [texture report](textures.json).

| Installed model | Source glTF and dependencies | Optimized GLB | Triangles |
| --- | ---: | ---: | ---: |
| Curved support | 14,427,178 B | 328,160 B | 1,432 |
| Access terminal | 5,093,781 B | 222,080 B | 738 |
| Heat exchanger | 10,811,553 B | 297,136 B | 208 |
| Control console | 5,082,660 B | 218,860 B | 519 |
| Survey dish | 15,081,784 B | 241,992 B | 3,302 |

The source totals count shared textures once per source model. The five optimized binaries total **1,308,228 B**. The complete new optimized asset directory is **3,629,428 B**, including nine surface maps and the High-only 1K HDRI. The previously shipped car and pedestrian models are separate.

- Source packages contain normal, base-colour and material-channel textures. The model pipeline resolves the publisher’s shared texture folder, preserves packed data channels and keeps the approved opaque maps at 384 to 768 px. Standalone asphalt, pavement and other world maps use 512 to 1,024 px. Geometry Meshopt is decoded by the existing browser loader.
- Repeated fittings, skyline silhouettes, lit windows and aircraft use instancing. Near façade geometry is batched by material in spatially separate groups for frustum culling. Thin transparent or emissive effects are limited to selected architecture. Road and camera collision continue to use the existing tested proxies.
- Performance disables shadows and reduces secondary skyline windows and aircraft. Balanced uses moderate shadow resolution and the generated reflection environment. High adds HDRI reflection and low-intensity bloom using the same renderer. Adaptive resolution, pose LOD on pedestrians and visibility suspension remain active.
- Mobile memory, Safari and long-session GPU stability require device testing. Surface textures use JPEG and Meshopt geometry rather than introducing a new mandatory transcoding dependency. The existing KTX2 loader remains available for future content.
