# ENVISION · The Stranger

The supplied streetwear character appears in the existing Signal 06 intro. He walks down the service aisle, stops about 1.7 metres from the CRT glass, looks up at the incoming transmission, and backs away by half a metre when it is hijacked. The cinematic still ends at the existing ENVISION homepage.

## Cut list

| Shot | Time | Action and composition |
| --- | ---: | --- |
| A | 0.00 s | Slow room pan across independent CRT feeds |
| B | 4.90 s | Low side view as the Stranger enters from the dark end of the aisle |
| C | 8.03 s | Follow from behind and to the side, across foreground equipment into the aisle |
| D | 12.30 s | Closer profile as he settles into idle and looks at the receiver |
| E | 14.25 s | Over the shoulder as Signal 06 starts the Phase 02 sequence |
| F | 22.14 s | Cut wide enough for the recoil and retreat while the other receivers lose signal |

[Looping preview](http://127.0.0.1:8000/?intro=preview) · [Tracking still](http://127.0.0.1:8000/?intro=preview&shot=tracking) · [Broadcast still](http://127.0.0.1:8000/?intro=preview&shot=rules) · [Reaction still](http://127.0.0.1:8000/?intro=preview&shot=reaction)

## Rig and motion

`assets/characters/teen-in-streetwear-base.glb` is a 1.76-metre-scale, +Z-facing humanoid in a T-style bind pose. The GLB contains 4,998 triangles and ten skinned parts sharing the same 22 joints. Its material is vertex-colored, with 0.85 roughness and no embedded maps. The source has a 2.50-second Idle, 1.33-second Walk, and 0.93-second Run. The runtime applies muted charcoal and slate tints to clothing and hides the bundled phone accessory. The source GLB is unchanged. Its metadata contains no verified licence or attribution, so publication rights remain unverified.

`Stranger.js` drives the native Walk and Idle tracks through Three.js `AnimationMixer`. No external animation or retargeting is used. Root distance uses the measured 1.16-metre source stride and an eased speed curve. Contact-phase toe anchors correct the thigh and knee to hold the planted foot. A restrained head turn and chest recoil layer onto the native tracks. The retreat uses a short reverse sample of Walk with the same foot anchoring, blended into Idle.

The rig has one joint per hand and no finger articulation, dedicated facial controls, or native stop, recoil, and backward-step clips. A future grabbing shot would benefit from a dedicated backstep or stumble clip on this rig, plus a more articulated hand setup if finger posing is required. Phase 03 ends with the actor facing the display, on clear ground, ready for that later work.

## Integration

`Camera.js` and `CameraTiming.js` own the six shots and the broadcast cue. `BroadcastScene.js` loads the asset, updates the actor and practical lights, and disposes the mixer with the existing renderer lifecycle. `Chamber.js` closes the rear of the set where the entrance camera can see it. `scripts/verify-broadcast.mjs` captures desktop and portrait views and measures the rig and renderer. No actor movement controls or new visitor HUD were added.

Run the existing local server with `node scripts/serve.mjs`. Captures and measurements are in `artifacts/illegal-broadcast-phase-03/`.

## Verification

All 163 project tests and seven browser check groups passed. The browser verified the six shot indices, discovery hold, 0.51-metre retreat, broadcast order, blackout, preview pause, Escape, replay, fallback, and homepage handoff. The check sampled 328 adjacent near-ground toe positions at 72 Hz. The largest adjacent displacement was 8.9 mm, including frames near stance transitions. The lowest sampled shoe vertex was 0.22 mm below the floor. All 141 protected files matched the earlier checkpoint.

The tracking shot had a 7.0 ms median frame interval over 48 headless Brave samples at both 1440 × 900 and emulated 390 × 844. The 95th percentile was 7.3 ms on desktop and 7.4 ms in portrait emulation. Physical device performance remains unverified.
