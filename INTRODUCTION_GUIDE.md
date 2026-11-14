# District in Motion — introduction production guide

An original opening for the existing ENVISION city. The introduction is a temporary foreground experience over the same Three.js scene that the visitor will drive through. It does not load a legacy homepage or a second city.

## Experience and timing

The first screen is a warm-paper typographic ENVISION identity with a red V, yellow editorial stamp and the invitation **Ideas have an address**. Skip Intro and Quick Browse are available immediately, including while the engine loads. When the district's first frame is ready, **Enter the district** begins the optional nine-second sequence, shortened in Phase 10 to match the creative target.

| Time | Shot and graphic treatment |
| --- | --- |
| 0–1.1 s | Large clipped ENVISION letter reveal, paper/charcoal/red identity and yellow stamp |
| 1.1–1.8 s | GET / CURIOUS kinetic typography, red print block |
| 1.8–2.8 s | Event Arena frontage glimpse with a slow lateral camera move and editorial location caption |
| 2.8–3.5 s | ENVISION HQ / Printworks frontage glimpse |
| 3.5–6.6 s | Smoothed dolly over the final local road stretch, limited to 33 m |
| 6.6–8.3 s | Rear-quarter car approach; YOUR / NEXT MOVE typography |
| 8.3–9 s | Exact settled driving view and control handoff |

Brief paper wipes conceal the planned shot changes at 2.8, 3.5 and 6.6 seconds. These are deliberate montage cuts. Daylight, original street details/signs and the approved bright palette remain.

The first handoff is the default third-person chase view. Explicit replay keeps the car's position/orientation/wheel state, parks it and cancels Auto Drive, then returns to the visitor's existing chase/cockpit preference. The final target is the settled driving pose, so replay during a camera-mode transition cannot snap from a stale intermediate camera position.

## Controls and access

- **Skip Intro / Escape:** immediately leave the cinematic and enable driving when the engine is ready. Skipping during loading does not falsely mark graphics as loaded; the real loading notice and Quick Browse remain available.
- **Replay city introduction:** in the Controls / Field Guide dialog. It is explicit, requires the city to be available, and cannot run while reading a store page.
- **Sound off / Sound enabled:** intro button and persistent city sound control. Default is off. The browser audio context is created/resumed only through the explicit sound-button handler. A pending sound request can also be cancelled.
- **Quick Browse:** interrupts the sequence and opens the existing accessible navigator. Store deep links bypass the introduction. Content opened before the graphics engine finishes is adopted into StoreFlow without another page mount.
- **Reduced motion:** static identity plus direct entry, with no moving city tour or kinetic timeline. Skip remains available.
- **Tutorial:** a nonblocking, dismissible panel after handoff: drive controls, M/Find a store, stop and E/Enter, plus camera/reset/cancel shortcuts. It offers Choose Destination and expires after 12 seconds of available gameplay.

Completed/skipped intros are remembered per browser tab using optional session storage. If storage is blocked, navigation still works. Ordinary store entry/exit never invokes intro playback. Explicit replay remains available in the current session.

## Engineering

`IntroDirector` owns loading/ready/playing/complete/failed/disposed states, UI, focus, session memory, skip/replay, tutorial and sound controls. It is constructed before importing the Three.js city engine.

`CityApp` remains the only Three.js render-loop owner. It advances the intro clock, drives the camera sample and renders the actual scene. While StoreFlow is INTRO, vehicle input/simulation are locked. Playback pauses on visibility/focus loss rather than jumping forward on return. BFCache restores reuse the same session. Page teardown kills graphics timelines, input/listeners and audio resources.

`IntroGraphics` builds a **paused GSAP 3.12.5 timeline** and seeks it from the city frame clock. It does not start another city animation/render loop. Generation checks prevent late animation imports from reviving skipped/disposed playback. GSAP is optional and shared with store-page reveals through `AnimationEngine.js`; if unavailable, the camera sequence and readable phase graphics still work.

`CityIntroTour` uses the current destination registry, connected road graph, collision-checked route smoothing and camera obstruction helper. The street segment follows road geometry. On replay it uses a local final stretch instead of traversing the entire district at excessive speed. Storefront shots derive from actual entrance camera metadata. The camera moves; the car is never animated/teleported to imply travel.

`DrivingCamera` supports an externally scripted view, a settled driving-view calculation and normal release back to the same rig. Store camera transitions clear any scripted override. Car visibility respects the cinematic camera's actual distance, including replays from cockpit mode.

`IntroAudio` creates an original restrained synth pattern with bounded voices. Its intro bus and CityAudio's engine/ambience/interaction layers share one user-unlocked master/context. Ending the ident stops its voices without muting enabled city audio. Content ducks the city bus by approximately 8 dB; mute/blur/hidden/disposal stop city sources. No downloaded music, recordings or continuous gameplay soundtrack is claimed.

## Loading contract

The initial HTML identity is visible before Three.js. Actual status messages mark engine availability, daylight/camera setup, streets/landmarks/car preparation and readiness after the first scene render. The progress bar represents **intro playback time**, never an invented asset percentage. A slow-engine notice appears after 12 seconds with Skip/Quick Browse choices.

Critical street, authored car and replaceable landmarks remain available without external models. After handoff, the actual local Field Car GLB is loaded once; non-null optional landmark URLs follow sequentially. Null/planned URLs never trigger speculative requests. Failures preserve the authored fallback. AssetRegistry owns disposal and late-load protection.

## Art and verification limits

This phase does not supply final architectural GLBs, real campus scans, photographs or music files. The cinematic uses the existing declared replaceable city geometry. Final release art quality depends on replacing those assets through the established registry, then adjusting shot metadata if needed.

Automated checks establish controls, state consistency, geometry safety, exact camera handoff, real GSAP DOM timeline execution, audio API lifecycle with a test context, progressive access and cleanup. They do not establish rendered pixel quality, audible mix or device frame rate.

The in-app browser bridge remains unavailable. Phase 10 uses an isolated headless Brave localhost fallback for actual rendered checks at 1440×900, 390×844 and 844×390, including skip/replay/handoff and store returns. See PHASE10_REPORT.md for exact results. Actual-phone performance, perceived audio mix, motion comfort, sign-distance measurements and final-art approval remain manual release gates.
