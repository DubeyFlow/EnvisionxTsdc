# ENVISION — The Next Experience: delivered

13 December 2026 · local implementation · not deployed

The post-intro homepage is now a continuous, reversible six-chapter spatial composition. A custom cobalt/yellow frame separates and reassembles around ENVISION's idea, confirmed event choices, original graphic study, actual World image and draft-pass invitation. Pointer perspective, a break/reassemble button, keyboard/touch chapter jumps and direct content links make the scene functional. There is no second timed opening, new homepage loader or city download on Home.

Reference observations and the pre-change audit are in [NEXT_EXPERIENCE_AUDIT.md](NEXT_EXPERIENCE_AUDIT.md). The original implementation uses ENVISION's own artwork and frame narrative; no ZERO code or production assets were copied.

## Changed and added files

| File | Responsibility |
|---|---|
| `index.html` | Six semantic chapters, chapter navigation and persistent Quick Browse; adds scoped stylesheet |
| `src/festival/site.js` | Homepage content/start branch; early essential-module preload; menu returns focus to its actual invoker without scrolling away from the chapter |
| `src/festival/experience/score.js` | Six shared composition states and reversible interpolation |
| `src/festival/experience/Experience.js` | Coordinated GSAP/DOM/render score, input, native scroll, history, adaptive quality and lifecycle |
| `src/festival/experience/FrameScene.js` | Original bevelled frame, instanced fasteners, studio lighting, shader-treated aspect-correct city image, GPU disposal |
| `src/festival/experience/experience.css` | Scoped desktop, tablet, touch, compact-height and static compositions |
| `scripts/verify-next-experience.mjs` | Intro → homepage → World → eight stores → homepage, mobile, accessibility and preservation checks |
| `scripts/verify-next-lifecycle.mjs` | Skip/audio/replay, history, preference/context changes, content-route and registration regression checks |
| `scripts/verify-next-layout.mjs` | Measured overflow/control-overlap checks at extra viewport sizes |
| `scripts/profile-next-experience.mjs` | Isolated native-scroll rendering measurements |

No production dependency, framework or build step was added. Other page layouts, event data, registration service contract, World HTML/runtime/assets and the entire intro remain unchanged by this task.

## Intro integration and preservation

The existing `prepareHome` hook prepares the new composition behind the intro. The unchanged IntroGate handoff still animates the real logo to `.wall-logo img`; `escape:finished` wakes the new renderer after the intro is removed. Skip and Replay use the same existing lifecycle. No new timed reveal runs afterward.

Three/GSAP modules, fonts and the small World preview start loading while Rosie plays. The homepage does not run a persistent render loop underneath the cinematic. It renders the prepared composition for handoff and waits for the completion event before responding to input.

`artifacts/next/preservation.json` confirms:

- 103 protected SHA-256 records match; changed files: **none**.
- Existing import map, boot/session/Skip scripts and module entry tags are byte-identical.
- Existing intro boot markup is byte-identical.

Backup: `backups/next-experience-2026-12-13/`. It contains the original two edited files, protected manifest and pre-task Git status. Previous uncommitted work was preserved.

## Interaction and rendering architecture

- Native document scrolling controls one sticky stage. There is no wheel interception or smooth-scroll replacement. A shared score holds each composition, then transforms DOM and WebGL together; reverse scrolling reverses the same score.
- GSAP supplies the paused composition timeline. One owned, demand-driven RAF interpolates scroll/pointer state and renders the object. It settles to zero pending RAF instead of drawing continuously.
- One active semantic panel is keyboard accessible; inactive panels are inert. Chapter links focus their headings, have durable hashes and support browser back/forward.
- Quick Browse uses the existing native dialog and all original page URLs. Closing it returns focus without jumping to the top of the homepage.
- Original frame geometry uses bevels and instanced repeated fasteners. No homepage GLB, fake portal journey, particle system or city simulation is loaded.
- The World preview is an actual existing local image, aspect-cropped in the shader. Pointer/scroll displacement is slight. Entering `/world/` uses the existing direct-entry behavior.
- Renderer work pauses for hidden documents, the intro, menu and offscreen stage. Leaving disposes geometries, materials, instance resources, image/environment textures, render lists, context and canvas. BFCache pagehide pauses; pageshow resumes the existing instance.
- Desktop DPR cap: 1.65; narrow-device cap: 1.15. Small viewports omit antialiasing and reduce bevel detail. A measured slow-frame window can reduce DPR to 1.
- Reduced motion/save-data use a complete document without importing the WebGL scene. Compact landscape uses the same readable alternative. Unsupported WebGL retains the animated HTML narrative, image and links. Live context loss exposes the full static document. Motion can be turned off/on without accumulating canvases.

## Actual verification

| Command | Result |
|---|---|
| `node --test tests/*.test.mjs` | **145 passed**, zero failures; existing physics, 120 km/h cap, road graph/A*, store state machine, content, campus, asset and lifecycle regressions |
| `node scripts/verify-next-experience.mjs` | **12 groups passed**, errors `[]` |
| `node scripts/verify-next-lifecycle.mjs` | **11 groups passed**, errors `[]` |
| `node scripts/verify-next-layout.mjs` | **19 viewport/chapter cases passed**, no horizontal overflow or content links overlapping the bottom utilities |
| `node scripts/profile-next-experience.mjs` | Rendering workload and scheduling recorded; no physical-device FPS certification |

Browser: isolated headless Brave/Chromium on Windows. Local CDN imports were fulfilled from the project's installed Three/GSAP development modules by the existing harness. The reference itself was inspected live over the network. Production CDN availability was not certified.

End-to-end checks included:

- Natural Rosie completion, original sound toggle requiring a gesture, Escape, Skip and Replay.
- All six chapters forward/backward, keyboard event selection and exact BGMI/VALORANT URLs.
- Renderer settling, pointer response, frame control and Quick Browse focus return.
- Direct World entry without either intro; actual car movement and cockpit switching.
- All eight existing store views. Holding W while reading does not move the car. Every exit restores the exact checked car coordinates and camera mode in the same city session.
- Return from World leaves exactly one new homepage canvas and does not replay Rosie.
- Touch menu/registration route, pending submission disabled, form validation and draft updates; zero POST requests and no false confirmation.
- Existing Events search/reset, TBA Schedule filter, Gallery pending-media filter and seven content routes.
- Live reduced-motion changes, three motion off/on cycles, direct chapter URLs/history, WebGL failure/context loss and no-JavaScript links.
- **20 automated WCAG A/AA scans, zero violations:** six desktop chapters, six mobile chapters, reduced-motion document and seven existing content pages. These scans supplement screenshot/keyboard checks; they do not replace assistive-technology testing.

Viewport evidence: 1440×1000 desktop, 390×844 touch mobile, 360×740 narrow mobile, 768×1024 tablet, 1280×720 compact desktop and 844×390 static landscape.

## Measured rendering cost

Final headless profile at 1440×900, DPR 1, RTX 3050 / ANGLE D3D11:

- **13 draw calls**, **850 triangles**, **4 geometry resources**, **2 textures**.
- 179 sampled browser frame intervals during a scripted forward/backward native-scroll sweep: median **6.9 ms**, p95 **7.4 ms**; four intervals exceeded 33 ms.
- Idle pending RAF: **0**.
- Verified navigation disposal: **4 geometries, 8 materials, 2 textures**, canvas removed, pending RAF **0**.

These are actual headless diagnostic measurements, not a promise of 60 FPS on desktop or 30 FPS on mobile. Frame intervals include browser scheduling. No physical mobile memory/thermal/sustained-FPS claim is made.

## Evidence and content updates

`artifacts/next/` contains desktop/mobile screenshots for all six chapters, compact/tablet captures, WebGL/reduced-motion fallbacks, reference captures, browser/lifecycle/layout reports, performance measurements and preservation proof.

To update the story, edit the homepage's semantic chapters. To tune the spatial score, edit `score.js`. Event choices continue to come from `EventData.js` and the central verified programme/title supplement; no separate homepage event list is maintained. Registration continues using the existing configuration/service contract.

Remaining limitations and dependencies:

- Official rules, dates, times, fees, prizes, team sizes and venues remain pending. BGMI and VALORANT are the confirmed titles.
- Registration backend is not configured. The complete existing draft frontend works; actual submission remains disabled.
- Approved festival photography/video is absent. The atmosphere chapter uses explicitly original graphic artwork, and the gallery explains its pending media state.
- Main-site Campus Map remains temporary; no actual TSDC floor layout is invented.
- Physical iOS/Android, Safari/Firefox, assistive technologies and sustained mobile performance need device testing. This task's browser QA used Chromium and touch/viewport emulation.
- Historical `verify-frame2` / `verify-integration` scripts retain selectors for the previous homepage. Use the new `verify-next-*` scripts for the current composition. The existing 145-test core suite remains valid.

Nothing was deployed.
