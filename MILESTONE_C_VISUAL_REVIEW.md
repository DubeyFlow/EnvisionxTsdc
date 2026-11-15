# Milestone C — rendered visual review

Historical HQ-only review. See [CITYWIDE_VISUAL_REVIEW.md](CITYWIDE_VISUAL_REVIEW.md) for the approved city-wide expansion and current screenshots.

14 November 2026. Reviewed actual localhost browser renders, not only tests. This is an engineering/art review by the implementing agent; the masterplan's independent three-observer recognition test is **not** claimed complete. No physical mobile display review is claimed.

## Iteration before expansion

1. `artifacts/milestone-c/c1/`: actual Small shell towers, portal, crown and night lights rendered. Problems: road too black; main billboard copy occupied too little of its panel. C2 was held until these were addressed.
2. `c1-refined/`: asphalt's accidental second dark albedo multiplier removed; original broadcast graphic replaces the generic centred sign. Imported brick/window detail and entrance frame read clearly enough to continue.
3. `c2-c3/`: benches/vending/roof/cables and reflected-light/bloom pass rendered. Problems: backdrop showed blank backs; damp map produced obvious hard-edged blotches; cable crossed the portal header. Backdrop orientation/model variety, softer roughness and higher cable route corrected before final captures.
4. `final/`: corrected first hero district. No claim that the entire city now has this facade quality.

## Evidence index and camera honesty

| Capture | Purpose / actual setup |
| --- | --- |
| [Main arrival](artifacts/milestone-c/final/arrival.png) | Existing intro establishing camera, original spawn pose. Shows current arrival/night road readability. HQ is behind/left of this orientation; the arrival plaza remains a visible weakness. |
| [Third-person driving view](artifacts/milestone-c/final/third-person.png) | Existing chase rig at a valid stationary HQ bay pose facing the entrance. Standard gameplay HUD/Enter prompt remains visible. Auto Drive's unchanged parallel parking yaw differs from this pose. |
| [HQ entrance](artifacts/milestone-c/final/hq-entrance.png) | Explicit QA camera near the registered entrance; verifies recess, threshold, sign and unobstructed approach. |
| [Wide city/HQ district](artifacts/milestone-c/final/wide-city.png) | Explicit elevated QA camera, including real imported rear street layer. |
| [Night lighting close-up](artifacts/milestone-c/final/night-closeup.png) | Explicit QA facade camera; shows actual brick/window texture, controlled colour pools, billboard/support detail. |
| [Hero facade](artifacts/milestone-c/final/hero-facade.png) | Lower three-quarter QA view to assess the complete flagship silhouette with gameplay HUD. |
| [Clean art inspection](artifacts/milestone-c/final/hero-clean.png) | Same actual renderer/scene; HUD temporarily hidden for composition review. No paint-over, generated mockup or deployed alternate homepage. |
| [Touch Medium](artifacts/milestone-c/mobile-medium.png) / [Low](artifacts/milestone-c/mobile-low.png) | 390×844 touch emulation on the same desktop GPU. These are not physical-device captures. |

`scripts/capture-hq.mjs` records the shot method, model URLs, shared-texture result, scene stats, console and cleanup in `final/capture.json`. Staged folders are retained to make the visual corrections reviewable. Fixed art cameras are QA-only assignments; gameplay camera logic and intro choreography were not redesigned in this milestone.

## Against CYBERPUNK_DESIGN_SYSTEM.md

| Requirement | Review finding |
| --- | --- |
| Original ENVISION identity | Split-E crown/bracket, numbered HQ, large ENVISION wordmark and slow transmission detail establish the broadcast-house concept. Copy contains identity/wayfinding, no invented programme. |
| Real architecture / silhouette | Two asymmetrical textured masonry towers, recessed portal, projecting bridge and offset fin have recognisable structure. Three imported backdrop placements add depth. Seven other destinations remain earlier art. |
| Night atmosphere | Blue ambient/fog, cool key, opposing cyan/magenta facade pools and amber entry are clearly night-facing. Nearby road edges and bay paint remain visible. |
| Density with clear paths | Forecourt/roof/service detail increases local density. Centre approach and car bays remain clear; tested against the real road/zone data. Whole-city density, especially the arrival plaza, is incomplete. |
| Controlled bloom | High-only, low-strength HDR threshold; text is readable without bloom on Medium/Low. Local emissive strips show halos rather than a full-screen neon blur. |
| Materials / reflections | Actual mapped brick/window/trim detail, soft road roughness and restrained light streaks improve grounding. Reflections are environment plus authored approximations, not scene-accurate mirrors. Close inspection reveals that limitation. |
| Legibility / accessibility | Essential labels/HUD/sections remain DOM-accessible. HQ name/portal are readable in the capture set. Formal 20/35 m recognition by three independent observers remains pending. Small environmental subcopy is secondary, not the sole source of instructions. |
| Motion | Slow billboard segment and subtle light variation, no added particle spray, strobing, traffic or NPCs. Reduced motion and store-page suspension verified. |
| Preserved playable website | Existing vehicle, cameras, A* navigation, store entry and return remain. Content pages retain their existing design/function rather than start G. |

## Visual acceptance status

Local HQ captures show a recognisable cyberpunk retrofit built on real imported architecture with an explicit, accessible entrance. That supports using it as the next reviewable benchmark; it does not establish AAA final-art quality or a completed metropolis. Gameplay acceptance is supported separately by automated/browser evidence, not inferred from a good-looking screenshot.

Remaining visual weaknesses:

- Arrival/plaza and the wider district remain sparse and visibly less detailed than HQ; HQ is not the centre of the original spawn camera framing.
- The seven remaining store silhouettes need their own asset/facade passes. Repeating HQ's billboard/crown everywhere would weaken the identity and is not proposed.
- The Field Car is intentionally still the existing model. No sports-car cockpit/wheel rig was secretly substituted.
- Windows have texture/emission depth cues, not real interiors or the source-engine fake-window shader. Asphalt light streaks do not reflect moving cars/objects.
- Small prop typography, roof shapes and facade material resolution can improve in a close-view art pass; wide background variation is still limited to two source shell types.
- No population, traffic or audio expansion yet. Their absence is a staged limitation, not an unfinished system presented as active.

Performance limits are in the implementation report: High is close to the draw budget, desktop P95 is above its strict target and physical-device qualification remains open. User visual review is the next acceptance step before D or wider art expansion. No deployment.
