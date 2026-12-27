# ENVISION · Into the Signalverse · Checkpoint B

The active cinematic uses the approved illustrated treatment across the broadcast chamber. The existing timing, camera framing, actor animation, CRT layout, grab interaction and homepage handoff carry through.

## Environment and character

The chamber uses the site's navy, ice blue, chalk and amber, with oxide red reserved for warning hardware. Folded steel relay banks frame the central CRT. The reverse angles now show a service airlock, a patch room wall and power distribution cabinets. Insulated conduits, recessed floor hatches, painted aisle lines and layered ceiling trunks connect the room visually. The rack trim and illuminated mounting rails sit below the original screens. Low equipment and receiver stands frame the walk-in and give the foreground depth.

The materials use four lighting bands, surface-space halftone shadows, selective crosshatching, scuffing and distance-weighted silhouette ink. Blue shadow fill and a warmer edge light follow the existing broadcast and blackout cues. The Stranger's jacket paneling, cuff tape, relay insignia, pocket detail and hat seam are printed in the mesh's rest space, so they follow the existing skin. The original model, proportions, skeleton and animation clips are reused. All new geometry and graphics are authored in code. This checkpoint introduces no external model or texture downloads.

## Shot review

| Beat | Desktop capture |
| --- | --- |
| Opening chamber and receiver racks | [Entrance](artifacts/signalverse-b/01-entrance.png) |
| Entrance, tracking and discovery | [Stranger](artifacts/signalverse-b/02-stranger.png) · [Tracking](artifacts/signalverse-b/03-tracking.png) · [Discovery](artifacts/signalverse-b/04-discovery.png) |
| Broadcast and blackout | [Rules](artifacts/signalverse-b/05-broadcast.png) · [Hijack](artifacts/signalverse-b/06-hijack.png) |
| Emergence, contact and crossing | [Emergence](artifacts/signalverse-b/07-emergence.png) · [Contact](artifacts/signalverse-b/08-contact.png) · [Crossing](artifacts/signalverse-b/09-crossing.png) |
| Portal through homepage | [Portal](artifacts/signalverse-b/10-portal.png) · [Tunnel](artifacts/signalverse-b/tunnel.png) · [Logo](artifacts/signalverse-b/reveal.png) · [Handoff](artifacts/signalverse-b/handoff.png) |

[Desktop shot sheet](artifacts/signalverse-b/desktop-shot-sheet.jpg) · [Portrait shot sheet](artifacts/signalverse-b/portrait-shot-sheet.jpg)

The portrait tracking composition crops a portion of the main CRT while retaining the walking figure. This follows the existing portrait camera. The existing hand and portal render alongside the upgraded chamber and Stranger.

## Verification

- Headless Brave rendered all eight physical camera angles at 1440 × 900 and 390 × 844. The 21 captures include changes in the broadcast, the portal and the existing graphic handoff. The browser run recorded zero console or page errors.
- The original and Checkpoint B scene matched exactly at the sampled beats for CRT positions, actor root and torso, palm attachment, finger positions, attachment state, camera shot IDs and broadcast cues at both viewport sizes.
- Desktop automatic playback completed, released its canvas and returned to the homepage. Portrait Skip removed the intro. SHA-256 verification matched 184 protected files, including the homepage, city, campus and registration sources.
- The desktop tracking still recorded 99 draw calls and 222,677 triangles, up from 81 and 209,148 in the original. These are still-frame renderer counts. Physical phone performance and FPS were not measured.
- All 163 project tests passed with `node --test tests/*.test.mjs`. Run `node scripts/verify-signalverse.mjs` to repeat the browser checks. [Browser report](artifacts/signalverse-b/browser-report.json)

## Changed files

- `src/festival/intro/broadcast/BroadcastScene.js` enables the chamber art on the active renderer.
- `signalverse/RelayArchitecture.js`, `InkMaterials.js` and `ArtDirection.js` define the geometry, surface materials and lighting.
- `signalverse/preview.js` retains the standalone Checkpoint A framing and its original comparison.
- `scripts/verify-signalverse.mjs` captures the shot set and verifies scene and site behavior.

The pre-change Git checkpoint is `78d43c2` in `backups/signalverse-checkpoint-b-2026-12-17/`. Work stopped at Checkpoint B. Nothing was deployed.
