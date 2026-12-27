# ENVISION · The Illegal Broadcast

## Final cut

The automatic cut is timed at **17.15 seconds once playback starts**. The edit uses a short ellipsis between the entrance and tracking shots. It keeps the original foot cadence, gives each broadcast card its own hold, and leaves the hand choreography at full length.

| Edit time | Picture and sound |
| --- | --- |
| 0.00–1.95 s | CRT pan with warmup, filtered static and electrical hum |
| 1.95–3.54 s | Stranger enters with individually timed footfalls |
| 3.54–5.29 s | Tracking shot follows the walk into the aisle |
| 5.29–6.12 s | Discovery close-up as the Stranger settles at the screen |
| 6.12–8.96 s | Signal Found, three restricted cards, then the intrusion warning |
| 8.96–9.90 s | System Hijacked, dropping room power and a near-silent hold |
| 9.90–12.51 s | Fingertips, reach, torso contact, and pull through the CRT |
| 12.51–13.11 s | Short camera push, then crossing the measured CRT plane |
| 13.11–17.15 s | Broadcast tunnel, title cards, official logo hit, and homepage wipe |

Sound starts off. The toggle unlocks the original synthesized score through a visitor gesture. The score uses a shared tone and filtered-noise graph, including the electrical bed, screen static, foot impacts, interference, bass tension, a hush before the reach, the grip hit, portal rush, and a layered logo chord.

Portrait uses dedicated entrance, tracking, discovery, over-the-shoulder, and grab camera positions. The renderer shares cabinet geometry, screen geometry, shader code, and atlases while retaining independent feeds. Portrait rasterizes a smaller broadcast atlas. Dark screens skip the signal shader work. The mobile preset reduces shadow-map size and omits bloom. Sustained slow frames reduce render resolution and disable the expensive passes. The two GLBs are requested in parallel, and the title font is shared with the homepage. A WebGL 2 test precedes model loading. Reduced motion uses the still and releases to the homepage.

## Open locally

Run `node scripts/serve.mjs`. Open [the automatic cinematic](http://127.0.0.1:8000/?intro=1), [the pauseable preview](http://127.0.0.1:8000/?intro=preview), or [the grab in slow motion](http://127.0.0.1:8000/?intro=preview&from=grab&speed=slow). Use the footer replay control to see it again after a normal visit. Returning to the website from the city and normal navigation in the same session bypass the intro.

## Modified files

| File | Change |
| --- | --- |
| `index.html` | Intro boot guard for city returns and browser history |
| `intro-credits.html` | Asset and score credits |
| `src/festival/intro/IntroGate.js` | Edit clock, fallback, session guard and adaptive quality window |
| `src/festival/intro/broadcast/CameraTiming.js` | 17.15-second cut, authored scene-time map and shot stills |
| `src/festival/intro/broadcast/Camera.js` | Dedicated portrait blocking |
| `src/festival/intro/broadcast/GrabSequenceController.js` | Dedicated portrait emerge and contact compositions |
| `src/festival/intro/broadcast/SignalSound.js` | Shared clock and original layered Web Audio score |
| `src/festival/intro/broadcast/BroadcastScene.js` | Parallel model preparation, WebGL fallback, scaled shadows, adaptive DPR and cleanup |
| `src/festival/intro/broadcast/Receivers.js`, `ScreenGraphics.js` | Shared reduced-size portrait atlas and cheaper dark-screen rendering |
| `src/festival/intro/broadcast/Stranger.js` | Skip skeletal evaluation outside the actor's visible range |
| `scripts/verify-broadcast.mjs` | Final captures, playback timing, audio, graphics fallback, route and city checks |
| `ILLEGAL_BROADCAST_FINAL.md` | Cut list, credits and verification report |

## Licensing and animation limits

- The CRT is adapted from meipal's **Retro Crt Tv**. The original is CC BY 4.0 and the credits list the changes. [Original model](https://sketchfab.com/3d-models/retro-crt-tv-d3025abdf2b64882bf60f207b2042a5c) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- The title uses the supplied official ENVISION logo and the existing Anton font. The font is under SIL OFL 1.1. The hand, raster graphics, and synthesized score were created for this cinematic. No downloaded audio is used.
- The supplied Stranger GLB has no embedded author or licence metadata. Local use is verified and publication rights remain unverified. The source has no dedicated retreat, recoil or facial performance clips. The retreat adapts the native walk and the reaction is procedural. The independently rigged signal hand is procedural and the grip does not simulate fabric.

Capture files and the structured browser report are in `artifacts/illegal-broadcast-final/`.

## Verification and performance

The final duration rerun measured **16.68 seconds** at 1440 × 900 and **16.67 seconds** in the emulated 390 × 844 portrait viewport, from observation of the ready canvas to the existing completion event. The desktop run first enabled sound through the visible control. The portrait run completed without creating audio nodes. Voice counts and context teardown were observed through the Web Audio API.

All 163 project tests and 12 browser check groups passed. The full browser run checked the 28 feeds, animation and clipping, normal and slow grab playback, Skip, replay, official logo, homepage handoff, context loss, missing WebGL 2, and reduced motion. It also opened all ten canonical content routes, exercised the event list, VALORANT registration draft and campus search, then loaded the city, moved the car and returned without replay. All 141 protected files matched the checkpoint. The registration endpoint remains unconfigured, so registration was verified through the form and disabled submission state.

| Headless Brave sample | Tracking median | 95th percentile | Draw calls in sampled frame |
| --- | ---: | ---: | ---: |
| Desktop 1440 × 900 at DPR 1 | 7.0 ms | 7.4 ms | 60 |
| Emulated portrait 390 × 844 at DPR 1.15 | 7.0 ms | 7.1 ms | 35 |

Frame intervals use 48 samples per viewport and measure the same desktop host. The two intro GLBs total 2,241,844 bytes on disk. The captures include every major shot plus eight portrait views. Physical phones, Safari and real speaker playback remain unverified. Nothing was deployed.
