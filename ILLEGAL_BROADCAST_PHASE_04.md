# ENVISION · The Signal Consumes Him

After **SYSTEM HIJACKED**, the surrounding CRTs cut out and Signal 06 becomes the main light. A pressure wave distorts the tube. The fingertips break the surface before the palm and forearm enter the chamber. The Stranger backs up, the hand closes around his shoulders, and the camera cuts close enough to see the grip. His limbs react independently as the hand pulls him back across the glass. The final camera push arrives directly in front of the portal.

## Preview

Run the existing local server with `node scripts/serve.mjs`.

- [Grab at normal speed](http://127.0.0.1:8000/?intro=preview&from=grab)
- [Grab at one-third speed](http://127.0.0.1:8000/?intro=preview&from=grab&speed=slow)
- [Fingertips](http://127.0.0.1:8000/?intro=preview&shot=fingertips), [contact](http://127.0.0.1:8000/?intro=preview&shot=contact), [crossing](http://127.0.0.1:8000/?intro=preview&shot=crossing) and [portal push](http://127.0.0.1:8000/?intro=preview&shot=portal) still views

Sound is off by default. The optional pulse, contact and suction cues use Web Audio and require a visitor gesture. The slow-speed option is specific to the preview URL.

## Rig and integration

- No separate supplied hand or forearm file was available for inspection in the project or Downloads. `SignalHand.js` provides one replaceable procedural rig with a wrist, a palm, and three articulated joints per digit. The palm and phalanges are skinned. A continuous lofted forearm joins the wrist to the CRT. The charcoal material adds subdued moving bands and specular reflections.
- `GrabSequenceController.js` computes the aperture from the central display's world-space bounds. It constrains the actor's upper torso to a palm anchor, preserving the contact transform at the bind frame. The same pose is reconstructed on a normal or slow seek. The actor retains unit scale throughout.
- `Stranger.js` layers independent arm, elbow, thigh, and knee movement onto the existing character animation. Both models use the same clipping plane at the CRT glass. The film cuts on the pull before the forward rush to the portal.
- `ScreenGraphics.js` adds the opening ripple and crossing distortion. `BroadcastScene.js` drives the hand, actor, screen, practical light, and camera from the same time input. `SignalSound.js` uses that time input to place its cues. The grab is timed over 2.61 seconds.

The previous phase's rig limits still apply to the Stranger. The supernatural hand has its own digit rig. The grip is staged around the character's jacket and shoulders. It does not simulate cloth deformation.

Captures and the recorded browser report are in `artifacts/illegal-broadcast-phase-04/`. The current `scripts/verify-broadcast.mjs` also exercises the grab as part of the full cinematic.

The recorded Phase 04 run passed all 163 project tests and nine browser check groups. Browser playback verified the grip at normal and one-third speeds. The sampled contact frame preserved the actor's transform and aligned the torso and palm anchors within floating-point precision. Both meshes cleared the clipping plane before their visibility was disabled.
