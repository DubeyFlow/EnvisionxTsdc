# ENVISION — Device and performance guide

The city remains the homepage. Open **? → Graphics & accessibility** for saved device preferences. Automatic is the default. Sound is off until explicitly enabled; the store header also has a mute button.

| Preset | Maximum pixel ratio | Shadows | Distant window detail | Sign texture |
| --- | --- | --- | --- | --- |
| Low | 1 | Off | 70 m | 512 × 128 |
| Medium | 1.25 | 1024px, at most 20 updates/s | 125 m | 512 × 128 |
| High | 1.75 | 2048px, at most 30 updates/s | 190 m | 1024 × 256 |
| Automatic | Starts Medium for a coarse pointer, High otherwise | Follows current level | Follows current level | Follows current level |

Pixel ratio is also capped by the device's reported ratio. Automatic samples raw visible driving-frame intervals in two-second windows. Sustained pressure lowers resolution in 0.125 steps; recovery is deliberately slower. Persistent pressure at the resolution floor can lower the scene level. Explicit preset selection resets quality. No preset guarantees a device frame rate.

The existing city callback owns input, fixed 60 Hz vehicle simulation, intro and rendering. Drawing is capped at 60/s on a fine-pointer device and 30/s on a coarse-pointer device; simulation/input keep their original cadence. The camera receives elapsed time between actual renders. These are **rendering ceilings**, not measured achievements. Raw visible stalls remain in measurements even though gameplay catch-up is clamped.

Utility dialogs pause the city callback and clear driving input. Store pages stop it entirely; entry/return resumes the same callback, renderer and saved session. Campus pan/zoom uses its existing on-demand animation, and active arcade games retain their scoped canvas loop. Blur, hiding and page teardown stop city work and audio. Context loss disposes graphics and exposes the same DOM content via Quick Browse.

## Assets and ownership

- Runtime car: `assets/models/envision/field-car-optimized.glb`, 158,344 bytes, versus the retained 1,241,800-byte authored export. Meshopt reduces transfer by 87.25%. The same original geometry/rig is retained; the CPU test checks precise bounds after quantized attributes are expanded for batching. A missing optimized GLB leaves the authored fallback driveable.
- Self-hosted Meshopt decoder and Basis Universal transcoder retain their licences under `assets/vendor/`. KTX2Loader detects supported GPU formats; its transcoder/worker is fetched only when an actual compressed texture is requested. The forced RGBA fallback is tested separately.
- Current surface tiles and live canvas labels remain uncompressed. They are small/generated or dynamic; this phase reduces label resolution rather than claiming a nonexistent compressed art library. Final normal/ORM/KTX2 artwork still requires production.
- Tree crowns and repeated background windows use shared instanced geometry. Twelve independent background detail LODs retain the building masses while dropping distant windows. Static batching preserves instance buffers, LOD boundaries and animated car/door nodes.
- Glazing/trim receive lighting without unnecessary shadow-caster passes. Roads receive shadows without casting them. Shared resources and instance buffers dispose once; swapped fallback geometry is released.
- Dedicated page modules load only when their store opens. Game modules/media retain their existing lazy behaviour.

`AssetRegistry.interiorScope(signal)` supplies an abortable owner for future interiors. `scope.load(descriptor)` accepts only a supplied `.glb` with `status: 'verified'` and `alignment: 'verified'`; null/demo slots do not load. Models share the city loader/codecs, while their roots/resources/cache belong to the scope and release on abort. This is a tested loading contract, not a claim that real TSDC interiors or a finished 3D room viewer exist. The current campus interface remains 2D and works without models.

## Reproduce verification

The deployed website remains buildless HTML/CSS/JavaScript. Node and these packages are optional development tools.

```powershell
npm ci --ignore-scripts
npm test
npm run test:geometry
node scripts/serve.mjs
```

In a second terminal:

```powershell
npm run test:browser
```

The browser harness defaults to the installed Windows Brave executable. Set `ENVISION_BROWSER_PATH` to another installed compatible Chromium executable if required. It uses a temporary isolated profile, only localhost plus locally fulfilled pinned dependencies, and no personal accounts. `--functional-only` on `scripts/verify-phase11.mjs` skips timed profiles. Results/screenshots are written to `artifacts/phase11/`.

The full pass repeats the same Auto Drive route start for High/Medium/Low at 1440×900, and High/Low/Automatic at 390×844, DPR2, with a deliberate 4× CPU slowdown. Each profile warms for 1.5 s then samples 15 s. It records actual render intervals, render-submit CPU wall time, shadow-inclusive draw calls, geometry bytes, a texture-allocation estimate and renderer resource counts. V8 heap snapshots use garbage collection between store visits. No heavy regression suite should run alongside these timed profiles.

The KTX2 fixture under `tests/fixtures/ktx2/` is an attributed Three r170 test sample. It is not production material artwork and is never loaded by the normal city. Capability masking in the fallback test is explicit emulation.

To regenerate the car, run `scripts/build-field-car.mjs`, then `scripts/optimize-field-car.mjs`. `scripts/prepare-codecs.mjs` copies the pinned runtime decoders/licences. These asset-production steps are not required to serve the committed website.

## Release qualification still required

Use named physical desktop, tablet, iOS Safari and Android Chrome devices. Run warm/cold three-minute tours with Free Drive, both cameras, Auto Drive, every approach and repeated store returns. Record frame-time P95/stalls, thermal behaviour, touch latency, browser safe areas, real memory pressure and asset failures. Check screen readers, zoom/reflow and keyboard focus manually. Current headless measurements and axe audits are useful evidence, not a physical-device FPS or full WCAG certification.

Reprofile after final architecture, real gallery assets or approved campus scans replace the development art. Actual TSDC plans/scans and current programme/registration information remain pending.
