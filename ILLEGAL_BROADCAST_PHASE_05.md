# ENVISION · Broadcast Takeover

The existing grab ends at the CRT. The camera accelerates through the measured plane of its glass, while a stepped aperture brings in the signal tunnel. The tunnel advances in perspective through red and monochrome fragments, scanlines, tracking drift and sampled strips of the official logo. It cues **SIGNAL LOST.**, **SYSTEM OVERRIDDEN.**, and **TRANSMISSION LIBERATED.** in order.

The final card reconstructs the original `/logo.png` from five masked strips above **BREAK THE FRAME**. The assembled mark holds on paper. Two diagonal plates then expose the live homepage as the mark moves into its hero position. The intro calls its existing completion callback and removes its dialog and renderer.

## Preview

Start the local server with `node scripts/serve.mjs`.

- [Play the finale from the CRT rush](http://127.0.0.1:8000/?intro=preview&from=finale)
- [Play the same section at one-third speed](http://127.0.0.1:8000/?intro=preview&from=finale&speed=slow)
- [Tunnel](http://127.0.0.1:8000/?intro=preview&shot=tunnel), [logo assembly](http://127.0.0.1:8000/?intro=preview&shot=assembly), [final card](http://127.0.0.1:8000/?intro=preview&shot=reveal), and [homepage handoff](http://127.0.0.1:8000/?intro=preview&shot=handoff)

Sound is opt-in. The shared cue clock triggers the glass crossing, each title, a two-tone logo hit and the final wipe. The visible title cards are also announced through the existing live transcript.

## Implementation

`CameraTiming.js` defines the screen-crossing time and the five-second finale. `GrabSequenceController.js` accelerates through the actual CRT plane. `BroadcastFinale.js` and `SignalTunnel.js` handle the graphic transition and responsive title compositions. They use the existing intro frame loop. The physical renderer stops drawing once the camera crosses, and the tunnel canvas stops drawing when the logo settles. `IntroGate.js` coordinates cleanup, Skip, replay and homepage completion. `broadcast.css` scopes the graphic styling to the cinematic.

The official logo asset and homepage markup are unchanged. The existing still fallback remains available. Browser captures and verification results are in `artifacts/illegal-broadcast-phase-05/`.

## Verification

All 163 project tests and nine browser check groups passed with no browser errors. The desktop and emulated portrait tests measured the camera on both sides of the CRT plane and verified the ordered title cards, original logo source, homepage handoff, completion callback, audio controls, renderer cleanup, and reduced-motion fallback. The grab also passed at normal and one-third speed. All 141 protected files matched the checkpoint. Physical phones and Safari were outside the browser run.
