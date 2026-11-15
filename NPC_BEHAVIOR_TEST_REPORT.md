# NPC behavior and animation verification — D1/D2

15 November 2026. Evidence comes from the actual existing ENVISION website in isolated headless Brave with pinned local dependencies. The in-app browser connection was unavailable. Screenshots are actual renders; recordings capture the real city canvas, not generated or pre-rendered animation. No deployment.

## D1 gate — completed before D2

Two genuine source-derived characters were placed temporarily on the existing plaza for inspection. Both models use one skin and 62 independently cloned joints. Walk, Idle, Idle_Neutral, Interact and Wave each produced measured deformed-surface motion on both rigs: **10/10 model/clip checks passed**, with no console errors or warnings. Complete renderer/palette/audio/canvas/loop cleanup passed. The offline asset checks preserve sampled source deformation within 0.023 mm after merging/compression, below the 2 mm gate.

![Actual male/female Wave playback](artifacts/milestone-d/d1/wave.png)

[Actual D1 animation recording](artifacts/milestone-d/d1/actual-animation.webm) · [Raw D1 results](artifacts/milestone-d/d1/results.json)

This D1 recording demonstrates real clip deformation in place. The D2 recording below separately demonstrates actual world translation along pedestrian routes. No talking/lip-sync or automatic social behavior is inferred from Interact/Wave inspection.

## D2 route and lifecycle checks

The final actual-browser run pinned High so that all **16** people remained enabled throughout its two-minute observation. Invisible people deliberately removed by automatic density scaling are not counted as physical overlap. Both source models and every destination were represented; all sixteen reached at least one destination. Minimum measured center separation was approximately **0.72 m**, and maximum observed between-sample movement was **0.075 m**. Full-scene legality checks found no road, parking, entrance-passage or building intrusion. No teleporting or unexpected console warnings/errors were observed.

Nine browser checks cover population/rig loading, actual recorded movement, two-minute legality/separation observation, an occupied-path wait/resume, store freeze/return with identical actor identities, hidden-document suspension, 16/12/8 density and reduced motion, shared requests/full disposal, and honest missing-character fallback. The deliberate missing-men test made one failed request, omitted those actors and retained eight real women plus working driving; no capsule replacement was made.

[Actual D2 sidewalk-walking recording](artifacts/milestone-d/d2/actual-sidewalk-walking.webm) · [Raw D2 results](artifacts/milestone-d/d2/results.json)

The occupied-path case temporarily places a car in a pedestrian path through the private QA handle to exercise collision waiting. It is not a production teleport control or a claim that D4 anticipatory vehicle avoidance has been implemented.

## Actual destination views

| HQ | Registration |
| --- | --- |
| ![HQ pedestrian](artifacts/milestone-d/d2/hq.png) | ![Registration pedestrian](artifacts/milestone-d/d2/registration.png) |

| Event Arena | Game Arcade |
| --- | --- |
| ![Arena pedestrian](artifacts/milestone-d/d2/events.png) | ![Arcade pedestrian](artifacts/milestone-d/d2/arcade.png) |

| Schedule Station | Campus Navigation Center |
| --- | --- |
| ![Schedule pedestrian](artifacts/milestone-d/d2/schedule.png) | ![Campus pedestrian](artifacts/milestone-d/d2/campus.png) |

| Media Garage | TSDC Building |
| --- | --- |
| ![Media pedestrian](artifacts/milestone-d/d2/media.png) | ![TSDC pedestrian](artifacts/milestone-d/d2/tsdc.png) |

Explicit QA cameras show each actual actor near its home destination. Some screenshots capture an authentic Idle interval; movement is established by the recording and route observations, not by screenshots alone. The camera positioning is a test observer, not Auto Drive.

## Automated and existing-website regression tests

**126/126 automated tests pass.** Six NPC tests cover actual GLB hashes/skins/clips/source-pose fidelity, independent skeletons/shared geometry, sixteen unique definitions/eight store coverage, legal graph and pavement winding, three minutes of fixed-step movement/separation/arrival, occupied-path wait/resume, cached animations, density/pause/reduced motion and repeated actor replacement/disposal.

The existing **14 browser regressions pass** with the NPC system enabled: Free Drive/brake/reverse, both cameras, actual Auto Drive parking without auto-entry, keyboard Quick Browse, all eight store returns with saved car/camera, touch steering/brake/reset, mobile navigator cancellation/layout, campus floor/pinch/zoom tools, page audio, reduced motion, KTX2 decoding/fallback, WebGL failure/context-loss fallback and repeated resource checks. Ten WCAG A/AA axe audits report **zero violations**. Registration configuration/backend and content remain unchanged.

Evidence: `artifacts/milestone-d/unit-tests.txt`, `artifacts/milestone-d/regression/functional-results.json`. D1/D2 and regression teardown return owned renderer geometries/textures, city canvases, pending render callbacks and audio nodes to zero. Each live actor's skeleton palette is separately disposed before shared model buffers; this is not a claim of a sustained physical-device heap/thermal soak.

Final syntax check: **153/153 JavaScript files passed**, and `git diff --check` passed. An additional **15 existing media/intro lifecycle checks** passed with NPCs present, including a full nine-second intro replay, image/video fallbacks and missing-architecture recovery. Their current results are archived under `artifacts/milestone-d/existing-media-regression/`; the earlier C evidence remains intact. No billboard runtime code or configuration was changed.

## Performance and reproducibility

Measured NPC-enabled profiles and hardware/viewport details are in `artifacts/milestone-d/performance-results.json`. The profile uses actual Auto Drive plus a close camera tracking a real walking actor; the latter is a QA observation camera. It records visible-person count, complete frame intervals/draws and isolated NPC update CPU time. Future D3 dense social gatherings are not qualified by this workload. Touch/DPR/4× CPU emulation uses the same desktop GPU, not a physical phone.

Final measurement: NVIDIA RTX 3050 6 GB Laptop / ANGLE D3D11, desktop 1440×900 / DPR1, touch viewport 390×844 / device DPR2 with the existing preset DPR caps. Each sample follows warmup and records 10 seconds of actual driving or 8 seconds tracking a real walking actor. The population remains 16/12/8 according to preset; only 0–2 people are in the sampled view, so these figures do **not** qualify a tightly packed 16-person crowd.

| Device / preset | Workload | Mean render FPS | P95 interval ms | Peak draws incl. shadows | Max visible people | NPC update CPU P95 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop High | Driving | 57.0 | 21.0 | 250 | 2 | 0.50 |
| Desktop High | Walking close | 59.9 | 22.1 | 182 | 1 | 0.60 |
| Desktop Medium | Driving | 57.9 | 23.5 | 196 | 1 | 0.40 |
| Desktop Medium | Walking close | 60.0 | 22.3 | 115 | 1 | 0.40 |
| Desktop Low | Driving | 60.0 | 21.8 | 136 | 0 | 0.30 |
| Desktop Low | Walking close | 59.6 | 23.4 | 66 | 1 | 0.40 |
| Touch Medium, 4× CPU | Driving | 30.0 | 41.6 | 163 | 0 | 1.60 |
| Touch Medium, 4× CPU | Walking close | 30.0 | 41.6 | 117 | 1 | 1.90 |
| Touch Low, 4× CPU | Driving | 30.0 | 34.9 | 104 | 0 | 0.90 |
| Touch Low, 4× CPU | Walking close | 29.5 | 41.7 | 57 | 1 | 2.00 |

P95 is the complete measured render interval, not GPU execution time. The strict 20 ms desktop frame-interval target remains unmet; averages alone do not certify smooth sustained performance. Preset draw peaks fit the inherited 280/200/140 budgets for these workloads. The NPC CPU column measures manager updates, excluding later renderer matrix/skin submission; full frame measurements include the complete scene. Normal profiles reported no errors/warnings, and both desktop/touch teardown returned owned GPU counts/canvases/callbacks/audio to zero. Physical-device FPS, long thermal/heap stability, initial shader/asset stalls and future social-group density require further testing.

Run a local server, then run these browser scripts **one at a time** for reproducible performance:

```powershell
node scripts/serve.mjs
node scripts/verify-npc-d1.mjs
node scripts/verify-npc-d2.mjs
node scripts/verify-phase11.mjs --functional-only --out=artifacts/milestone-d/regression
node scripts/profile-npc-d2.mjs
```

The D2 observer deliberately runs for two minutes; the geometry/motion unit case simulates three minutes at a fixed step. Asset generation is `node scripts/prepare-npc-assets.mjs`; normal hosting requires no Node runtime, framework or build system.

## Remaining limitations and approval boundary

The original clips/wardrobes are stylized Punk sets rather than bespoke realistic college characters. Garment colours and heights vary; no unverified accessories/outfits are used. Ground offsets and source stance speed are calibrated, but sharp turns, acceleration and blend foot contact are approximations; dedicated turn/stop clips and a future foot-contact pass can improve them. Pedestrians stay in eight legal neighboring-destination components; uncontrolled road crossings are excluded.

D3 automatic conversation/greeting orchestration and D4 distance/direction awareness/evasive movement are **not implemented**. REACT remains a reserved state. The D2 occupied-space guard only waits; it does not step aside or invent a dodge animation. Physical mobile/Safari, extended thermal/heap stability and future dense-group performance remain untested. No Milestone E sports car, traffic, page redesign or deployment. Stop after D2 for approval.
