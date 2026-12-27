# ENVISION · The Illegal Broadcast

## Phase 02 · Live CRT feeds

The camera pans across the existing chamber as the 28 receivers acquire their signals independently. The preview then cuts closer and cues Signal 06 at 8.85 seconds. The full sequence is 23.7 seconds.

**SIGNAL FOUND. → FOLLOW THE RULES. → STAY WITHIN THE LIMITS. → DO NOT QUESTION. → UNAUTHORIZED TRANSMISSION DETECTED. → SYSTEM HIJACKED.**

The surrounding sets lose power in a staggered fade after the hijack. The practicals dim as the central receiver becomes the dominant light. Its screen draws an animated aperture before revealing ENVISION. The surrounding receivers recover to a subdued no-signal state.

The portal is an animated screen treatment for this phase. The timing trigger stands in for a future character arrival.

## Run locally

Use `node scripts/serve.mjs` and open the [looping cinematic preview](http://127.0.0.1:8000/?intro=preview). The [opening pan](http://127.0.0.1:8000/?intro=preview&shot=entrance), [authority message](http://127.0.0.1:8000/?intro=preview&shot=rules), [blackout](http://127.0.0.1:8000/?intro=preview&shot=hijack), [aperture](http://127.0.0.1:8000/?intro=preview&shot=portal), and [ENVISION reveal](http://127.0.0.1:8000/?intro=preview&shot=reveal) can also be viewed as stills.

## Timeline integration

- `BroadcastProgram.js` defines 12 feed states and the ordered central sequence. `BroadcastController.js` evaluates the sequence and updates material uniforms, local spill colors, and the blackout envelope.
- For character-driven playback, create the scene with `previewSequence: false` and call `scene.broadcast.beginSequence(timelineSeconds)` on arrival. The controller and `scene.frame(timelineSeconds)` use the same time base.
- `setScreen(id, Feed.BUFFERING, {time: timelineSeconds})` overrides one receiver. `releaseScreen(id)` returns it to the active program. The central receiver is `signal-06`. Surrounding IDs run from `receiver-01` to `receiver-27`.
- `ScreenGraphics.js` builds one shared type atlas with the existing Anton font. Each curved display has its own shader material and uniforms. The shader animates static, tracking drift, phosphor response, test bars, buffering and search bars, color separation, and the aperture. The atlas stays on the GPU while the uniforms change. The cabinets still use instancing.
- `IntroGate.js` keeps Skip, replay and still fallback. The central messages are also available to screen readers as a live transcript.

Screenshots and browser measurements are in `artifacts/illegal-broadcast-phase-02/`. Run `node scripts/verify-broadcast.mjs` to repeat the browser checks. Use `--refresh-fallback` to regenerate the runtime still from the Signal Found shot.

## Verification

All 163 project tests and six browser check groups passed. The browser verified 28 distinct screen materials, individual overrides, ordered central messages, complete loss of signal across the surrounding sets, and their recovery. It also exercised pause, skip, replay, homepage handoff, renderer cleanup, reduced motion and WebGL context loss. All 141 protected files matched the checkpoint.

| Local headless Brave sample | Median frame interval | 95th percentile | Sampled draw calls |
| --- | ---: | ---: | ---: |
| 1440 × 900 at DPR 1 | 6.9 ms | 7.5 ms | 47 |
| Emulated 390 × 844 portrait at DPR 1.25 | 6.9 ms | 7.2 ms | 19 |

Each sample uses 48 animation-frame intervals during the close-up. Portrait emulation measures the same desktop host. Physical-device performance remains unverified.
