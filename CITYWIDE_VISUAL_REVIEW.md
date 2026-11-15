# City-wide rendered review

These are actual localhost Three.js renders from `scripts/capture-citywide.mjs`, not concepts or generated mockups. Each destination has a stationary valid parking pose; explicit QA cameras show its imported architecture and billboard. `*-clean.png` hides only the DOM HUD for an unobstructed screenshot. Normal `*.png` captures retain the real HUD/Enter prompt. This camera positioning is a capture tool, not Auto Drive or a runtime teleport feature.

## All eight destinations

| ENVISION HQ — broadcast towers and crown | Event Arena — truss complex |
| --- | --- |
| ![HQ](artifacts/citywide/hq-clean.png) | ![Arena](artifacts/citywide/events-clean.png) |

| Registration Hub — access pavilion | Campus Navigation Center — folded command canopy |
| --- | --- |
| ![Registration](artifacts/citywide/registration-clean.png) | ![Campus](artifacts/citywide/campus-clean.png) |

| Schedule Station — transit mast | Media Garage — shuttered depot |
| --- | --- |
| ![Schedule](artifacts/citywide/schedule-clean.png) | ![Media](artifacts/citywide/media-clean.png) |

| Game Arcade — red sawtooth roof | TSDC Building — fictional civic pavilion |
| --- | --- |
| ![Arcade](artifacts/citywide/arcade-clean.png) | ![TSDC](artifacts/citywide/tsdc-clean.png) |

## Streets and surrounding city

![District overview](artifacts/citywide/city-wide-clean.png)

![Connected street and imported roadside buildings](artifacts/citywide/street-intersection-clean.png)

![Arrival plaza](artifacts/citywide/arrival-clean.png)

The loop, cross street, driveways and marked bays retain their existing positions. Model detail/roof/neon treatment extends to the surrounding blocks. High-view gaps and repeated source building forms remain visible; this is a defined event district rather than an unlimited metropolis. No population/traffic is implied.

## Video and touch evidence

![Actual original test clip on Event Arena](artifacts/citywide/video-billboard.png)

![Touch controls and actual city, Low](artifacts/citywide/mobile-low.png)

The video fixture is an original silent WebM/VP8 animation. Its currentTime advanced, VideoTexture rendered, and offscreen/page/hidden/reduced-motion/Low/failure paths were checked; final college clips and Safari/H.264 still need qualification. The touch screenshot uses browser emulation, not a physical phone.

## Visual acceptance and remaining weaknesses

- Eight different roof/portal/silhouette compositions, all with actual validated architecture and separate configured screen images.
- Readable primary titles and contextual Enter prompt; no invented dates, sponsors or live event announcements in the temporary artwork.
- Source-derived lower-rise floors preserve plausible proportions; exact registry entrance anchors, bays and protected road clearance pass automated checks.
- Facades and road remain visible under lifted blue night fill. Cyan/magenta/amber is controlled; High bloom is restrained and Low retains readable architecture without bloom or shadows.
- Missing video retains a poster; missing image retains a store-name screen. Official college media is still required.
- Repetition among three source types, sparse distant density, limited close-up material resolution and the relatively simple native facade modules remain visual weaknesses. Floor maps and TSDC architecture are explicitly demonstrations/fictional landmarks, not verified campus replicas.

Raw source/asset audit: `artifacts/citywide/visual-audit.json`. Gameplay/layout/accessibility: `artifacts/citywide/regression/functional-results.json`. Media/intro/fallback lifecycle: `artifacts/citywide/billboard-results.json`. Measured profiles: `artifacts/citywide/performance-results.json`. Historical HQ-only captures remain in their original folder and do not represent this city-wide delivery.
