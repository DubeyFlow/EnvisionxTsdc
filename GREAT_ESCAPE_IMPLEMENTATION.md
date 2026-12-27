# ENVISION — The Great Escape

Implemented 2026-11-17 as an opening layer over the existing ENVISION 2.0 website. No deployment was performed.

## Integration and files

The existing homepage composition, `Motion.js`, event data, registration service, page routes, driving World and campus code are retained. This task changes the homepage bootstrap in `index.html` and the startup orchestration in `src/festival/site.js`. Other main-site edits visible in Git status belong to the preceding ENVISION 2.0 work.

New runtime files in `src/festival/intro/`:

| File | Purpose |
| --- | --- |
| `IntroGate.js` | Native modal, session gate, skip/replay, recovery, page interruption, live DOM handoff |
| `EscapeScene.js` | Two real asset loads, one controlled render loop, lighting, mist and resource disposal |
| `Alley.js` | Authored procedural alley, instanced facade details, pavement, props, mural shader and flashlight |
| `Character.js` | Source normalization, bounded mesh acting, hand-relative prop and deterministic can drop |
| `CameraDirector.js` | Coordinated camera/target paths and portrait framing |
| `Sound.js` | Optional original synthesized effects; context created/resumed only by user gesture |
| `config.js` | Exact asset URLs, timings, timeout and session key |
| `intro.css` | Full-viewport cinematic shell, minimal controls, loading/static fallback and footer links |

`intro-credits.html` gives public attribution, source and licence links and modification disclosures. Homepage footer controls provide Replay opening and Cinematic credits.

Development scripts: `audit-escape-assets.mjs`, `inspect-escape.mjs`, `verify-escape.mjs`, `capture-escape.mjs`. The existing Frame 2 QA/capture scripts now mark the cinematic session completed before testing the preserved website; cinematic coverage is separate.

## Actual source assets

The directory is actually named `assets/intro models/` on disk. No source assets were moved, renamed or overwritten. URL paths explicitly encode the space and match the actual case.

| Asset | Actual file | Inspection |
| --- | --- | --- |
| Boy | `adorable_cartoon-like_boy_with_blue_hair_and_ex.glb` | 1,160,064 bytes; one mesh; 1,472 triangles; embedded 1024×1024 PNG; **no skin, bones or animation clips** |
| Spray can | `spray-paint-can-6e5292.glb` | 65,016 bytes; two meshes; 548 triangles; vertex-colour material; separate `can-body` and `cap-shell` under `cap`; no clips or external textures |

The boy's baked world bounds are approximately 0.424 × 1.007 × 0.373 source units. Its import hierarchy contains axis rotations/scales, which are baked into a cloned geometry before normalizing its height to 2.5 scene units with feet at ground level. Its front orientation was inspected in the browser. Original UVs and material/texture are preserved. The can remains the downloaded model; its real removable cap is placed on the pavement and its exposed top supplies the nozzle-relative emitter.

The source byte hashes, metadata, nodes, texture dimensions and external-dependency checks are saved in `artifacts/escape/asset-audit.json`. Both GLBs are self-contained. The boy hash remains `07b4ced23a1d68092ae2d9dd96bf051b1270bcffe30bd357befb68188165444d`; the can hash remains `443e27150cfe80e458a0d76f5322f10e6dce09dd4d5e876f20a426f1aec1d4ab`.

### Attribution basis

The boy's embedded metadata identifies **klrxyz**, its original Sketchfab model URL and **CC BY 4.0**. The can's metadata identifies **Polyfork**, its exact asset URL and the CC BY 4.0 option. The Polyfork source page resolved during inspection; the boy's Sketchfab page was not retrievable by the web tool, so its licensing record is based on the explicit notice embedded in the user-supplied GLB. Both notices are retained and credited. No replacement character, can or city was downloaded.

Sources: [boy source](https://sketchfab.com/3d-models/adorable-cartoon-like-boy-with-blue-hair-and-ex-440ae59f0a9c4eb6b8a4ed937c57ade2), [can source](https://polyfork.dev/asset/spray-paint-can-6e5292), [CC BY 4.0 terms](https://creativecommons.org/licenses/by/4.0/). Attribution includes modifications and does not imply endorsement.

## Directed sequence

The scene plays for 10.8 seconds, followed by an approximately 1.05-second DOM handoff (loading time is additional):

1. **0–3.1:** Over-the-shoulder painting shot, small arm/body/head movement, real hand-relative can, 72 bounded mist points emitted from the nozzle, and progressive banded/overspray-edged reveal of the actual `logo.png`.
2. **3.1–4.5:** Moving spotlight/visible beam, original synthesized whistle if sound is enabled, head turn, upper-body recoil and brief pause.
3. **4.5–7:** Acceleration into a short directed escape, alternating foot/arm deformation, body lean/bob, real can release with falling/bounce/roll and lateral tracking/parallax.
4. **7–8.5:** Camera decelerates and turns away from the escaping character, returning to the mural.
5. **8.5–9.1:** Quiet frontal identity composition.
6. **9.1–10.8:** Direct push into the painted ENVISION logo.

The compact procedural set includes brick/plaster textures, pavement seams, curb/drains, road paint, framed and divided windows, rooflines, studio doorway, posters, utility louvres, pipes, air-conditioning units, bin/cap/bollards, cables, small moving pennants and background silhouettes. Textures and objects use shared geometries/materials and instancing where useful. There is no new open-world city dependency, bloom pass or particle cloud.

### Character limitation — explicit

This is **not a skeletal animation**. There is no usable rig or embedded painting/run clip in the supplied asset, and no AnimationMixer clip is claimed. The character uses bounded, continuous spatial deformation of the real fused mesh, small head/torso turns, root acceleration and cinematic framing. The can follows a stable corresponding hand-relative transform and is detached into world space at release.

Large limb rotations were tested and rejected because the source's long fused triangles visibly stretched. The final acting deliberately limits their amplitude. The run therefore has a stylized scamper/scramble quality; it does not have a rigged character's articulated elbows/knees, facial animation or locked-foot gait. This is the main unavoidable visual limitation of this supplied mesh. No manual rigging tool is required to run the result.

## Camera → real homepage handoff

The existing homepage begins its own opening choreography underneath the modal during the mural payoff. At the end of the push-in, the mural's actual projected bounds initialize an image of the same logo in an intermediate DOM layer. GSAP moves/scales/rotates it onto the real hero logo's measured bounds and orientation while a paper-coloured aperture uncovers the live page. The coincident image is removed only after the transition finishes.

There is no hard reload, black frame, replacement screenshot or second homepage. The existing hero, scroll timeline, links, filters and forms remain live. Skip immediately removes the cinematic and lets the existing homepage opening proceed normally. Scrollbar compensation, scroll unlock and focus return are part of teardown.

## Lifecycle and fallback

- First-entry session key: `envision.great-escape.v1`. Internal page navigation does not start another cinematic or initialize the World.
- Skip works during loading and playback, with a native button or Escape. Early bootstrap also has an independent Skip and a 15-second release safeguard.
- Asset loading has a 12-second timeout. Failed imports/models, context loss and slow-device detection use the static identity alternative and release the page. Reduced motion/save-data/low-memory devices avoid Three.js and model downloads entirely.
- Sound starts off. Optional spray, whistle, steps, impact and reveal cues are synthesized in code; there is no licensed-game soundtrack or unapproved audio download.
- Hidden tabs suspend animation/audio; page interruption closes/disposes the cinematic. Resize updates renderer and camera aspect. Portrait reveal framing fits the entire mural.
- Pixel ratio is capped at 1.5 desktop / 1.15 narrow mobile; one shadow-casting daylight source uses 1024/512 maps. Slow-device detection reduces quality before falling back. The mural texture is capped at 2048 pixels wide; the boy's source texture is 1024.
- One intro RAF is owned at a time. Exit cancels it, aborts local listeners/fetches, kills the handoff timeline, closes audio, disposes shared scene resources/render lists/renderer, releases context and removes canvas/modal. Late asset results are disposed rather than reviving the scene.

## Local preview and debugging

The existing server is running at `http://127.0.0.1:8000/`. To start it later, run `node scripts/serve.mjs` from the project root; this is a development convenience, not a production build requirement.

- Force replay: `http://127.0.0.1:8000/?intro=1`
- View the website directly: `http://127.0.0.1:8000/?intro=0`
- Inspect a still: `/?intro=1&introTime=1.5` (or `3.7`, `5.7`, `8.7`, `10.7`). Inspection deliberately holds until Skip.
- Normal visitors use the unmodified root URL; footer Replay opening also works.

## Checks actually run

- `npm test`: **144 passed, 0 failed**, including existing vehicle, 120 km/h, Auto Drive, campus, store, registration and media tests.
- `node scripts/verify-escape.mjs`: **11 browser check groups passed**. Actual source meshes/textures load; sound is silent until a gesture; the can detaches; normal completion/handoff cleans up; exactly two intro GLBs and no World bootstrap load; original Events/details/Registration and homepage scroll still work; session replay, Replay/Skip/Escape, context loss, portrait framing/resize, reduced motion, failed-model recovery and timeout all exercised. Normal-path uncaught exceptions and missing-asset responses: **zero**. Fault cases use explicit test-only failure injection.
- Completion disposal recorded 20 geometries, 30 materials and 11 textures released; running false, pending RAF 0, remaining canvases 0.
- `node scripts/verify-frame2.mjs`: **14 website regression groups passed**, with the cinematic marked completed. Eight page axe scans had **zero automated WCAG A/AA/2.1 AA violations**. This is not full accessibility certification. The existing World also loaded its actual car/city and disposed cleanly in the smoke test.
- Actual browser phase screenshots and frontal model inspection are in `artifacts/escape/`. A real browser recording, `the-great-escape.webm`, includes the story and the real homepage after the overlay is removed.
- The in-app native browser bridge was unavailable; verification used the project's isolated Brave/Playwright harness. Matching installed Three.js r170 / GSAP 3.12.5 modules replaced CDN responses in those tests. Live CDN delivery and physical Safari/iOS/Android performance have not been certified.
- Sampled inspection frames used 20–83 draw calls and at most 5,884 visible triangles. These are scene diagnostics, **not measured real-device FPS targets**.
- Read-only comparison confirms the driving World, vehicle/collision/NPC/store logic, actual campus code, event/registration/media data and existing model assets were not edited by this task. Existing uncommitted ENVISION 2.0 work was preserved. Nothing was deployed.
