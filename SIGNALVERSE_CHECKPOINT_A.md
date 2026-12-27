# ENVISION · Signalverse art proof

Checkpoint A is a single static frame from the existing Stranger tracking shot. It uses the original camera, actor pose, receiver positions, CRT model and broadcast content. The treatment runs in its own local preview. The active intro and homepage continue to use the approved Illegal Broadcast.

## Review

| Frame | Purpose |
| --- | --- |
| [Signalverse tracking shot](artifacts/signalverse-a/tracking-signalverse.png) | Desktop art proof |
| [Original tracking shot](artifacts/signalverse-a/tracking-original.png) | Same pose and camera before the treatment |
| [Portrait tracking shot](artifacts/signalverse-a/tracking-portrait.png) | Existing portrait blocking with the treatment applied |

Start `node scripts/serve.mjs`. Open [the art proof](http://127.0.0.1:8000/signalverse/) or [the original shot](http://127.0.0.1:8000/signalverse/?look=original). Run `node scripts/capture-signalverse.mjs` to reproduce the captures and verify the protected files.

The stage pairs navy, chalk, amber, and ice from the site's palette with vermilion hardware accents. A folded duct crowns the enlarged receiver. Server cabinets and an optical relay cradle wrap around the existing vintage sets. The server bank sits outside the marked aisle. Warm floor plates and chassis break up the cooler wall, while the readable CRT and the Stranger retain the shot's visual hierarchy.

`signalverse/InkMaterials.js` applies four lighting bands, halftone dots that grow into shadow, crosshatching in deeper shadow, and surface grain. The print pattern uses rest-space coordinates and fades out below pixel resolution. Selective backface outlines add weight to the Stranger and the central receiver. Cyan and amber define the character rim. `RelayArchitecture.js` batches the new angular panels, vents, and server details by material. `ArtDirection.js` applies the look only to the scene created by the standalone preview.

## Verification and limits

Headless Brave rendered the desktop and portrait proofs with no browser errors. All 28 receivers remained in the scene. The hash comparison matched all 185 protected files, including the active cinematic source, homepage, city, campus, registration, and official logo. The isolated desktop still recorded 99 draw calls compared with 81 in the original still. Portrait recorded 62. These are single-frame counts. Live playback performance was outside Checkpoint A.

The portrait tracking camera keeps the full actor in view and crops the right of the CRT. The desktop frame is the primary composition review. The change in draw calls and the stability of the print pattern under motion should be assessed before this treatment is applied to the full sequence.

The pre-change Git checkpoint is `71d82fc` in `backups/signalverse-checkpoint-a-2026-12-17/`. Work stops at the static proof. Nothing was deployed.
