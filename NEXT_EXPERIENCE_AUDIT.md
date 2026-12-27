# ENVISION — The Next Experience

Audit and production direction · 13 December 2026 · local development only

## Existing project

The repository was inspected before implementation, including AGENTS.md, START_HERE.md, current integration/intro reports, homepage/shared page code, city entry/lifecycle/store views, content manifests, asset folders and test harness. The newest brief supersedes the historical city-as-root direction: `/` is the main festival website, `/world/` is the preserved playable city.

- Browser-native static HTML routes: Home, About, Events, Registration, Schedule, Gallery, Experiences and temporary Campus Map. Native links and cross-document View Transitions remain.
- `src/festival/site.js` mounts shared chrome and page modules. `EventData.js` combines verified programme records with the owner-confirmed title supplement. Existing dependencies: Three.js r170 and GSAP 3.12.5. Node/Playwright are development tools, not a production requirement.
- `src/festival/intro/IntroGate.js` owns Rosie, Skip/Replay/Mute, session gating, fallback and disposal. At the scene's preparation cue it calls `prepareHome`; its unchanged handoff targets `.wall-logo img`. It emits `escape:finished` after removing the intro scene. These are the integration boundaries.
- The old homepage Motion.js had a short timed opening plus a two-state pinned wall, followed by separate poster/World/pass sections. Other pages also use Motion.js, so it is preserved and still used there.
- `/world/` boots `src/city/main.js`, with `IntroDirector({directEntry:true})`. CityApp owns its renderer, fixed-step simulation, two cameras, A* Auto Drive, store state machine, touch controls and NPCs. DestinationManager/StoreViews open eight existing full-screen content views and restore the same session. The new homepage does not import this runtime.
- Verified/current data limits: BGMI and VALORANT titles only; rules, times, dates, venues, fees, prizes and team sizes pending. Programme empty. Registration service unconfigured and guarded. Approved photo/video media absent. Actual campus plans absent; temporary main-site map retained.
- Reusable local assets: real ENVISION logo, licensed Anton and Space Grotesk fonts, actual World preview WebP, existing intro and city assets. No new external artwork is required or claimed downloaded.

## Recoverability and protected scope

`backups/next-experience-2026-12-13/` contains the exact pre-change homepage, startup file, Git status and 103 SHA-256 records covering the entire intro runtime, intro source/runtime GLBs, entire city runtime, World HTML, existing Motion.js and key data/service configuration. The repository already contained substantial uncommitted work; it was preserved. No Git reset, cleanup or asset deletion was used.

## Reference inspection

Reference: [ZERO University](https://why.zero.university/), inspected live on 13 December 2026 using isolated Brave/Playwright after the in-app browser connection failed. No reference source code, models, textures or shaders were copied.

Evidence: `artifacts/next/reference/` contains opening/drawn/scroll/pointer/stage/menu/mobile screenshots and accessibility-tree observations.

Actual interactions performed:

1. Loaded the full-screen opening and drew the requested zero using a held pointer gesture. The ocean/green hand composition changed into large dimensional typography on white; persistent controls appeared.
2. Scrolled the experience and inspected its stage ruler. A pointer click on a stage control was intercepted by its decorative ruler track, so the later stages were activated through keyboard focus + Enter.
3. Visited -75, -50, -25 and 0 BZ. Observed abrupt art-directed palette changes, close-up hand imagery, layered dimensional type, grain/atmospheric treatment and a final dense green architectural environment.
4. Moved the pointer, opened the menu and inspected a 390 × 844 presentation. Mobile had a distinct rounded viewport composition, compact controls and stage menu, rather than a scaled desktop layout.
5. Observed one canvas and a viewport-height document with overflow hidden in the inspected mobile state. Much of its content is rendered inside the visual scene, with a sparse DOM control layer.

Technique interpretation: coordinated scene/camera/material/type states, spatial occlusion, transformed typography and shader-like image treatment produce continuity. Exact proprietary shader, geometry, post-processing and easing implementations were not inspected or verified. The desktop pointer response was captured, but its internal deformation algorithm is unknown. Reference audio was not evaluated. These are observational limits, not claims of source equivalence.

## Original ENVISION adaptation

**One frame. Six changes of perspective.** A machined cobalt frame becomes the tangible boundary of ENVISION. Its four bevelled corners separate around the idea, frame the event choices, surround original graphic artwork, reassemble around the actual city image, and accompany a draft festival pass.

The composition uses ink, warm paper, cobalt, yellow and a muted sage World chapter. Anton supplies oversized editorial type; Space Grotesk supplies readable navigation/copy. Outlined type, negative space, precise rules and limited machining detail replace particle/noise clutter. The identity is ENVISION's own logo and “Break the Frame” story.

Six connected chapters:

1. Break the Frame — original logo handoff; pointer perspective and an explicit break/reassemble control.
2. The Idea — frame separates while the type and palette move together; About link.
3. The Challenges — data-driven confirmed event choices, direct details and Schedule links.
4. The Feeling — original typographic artwork; honest approved-media pending state; Gallery link.
5. The World — actual existing city screenshot inside the physical frame; direct `/world/` entry.
6. Your Move — bright final composition, explicitly invalid draft pass; existing Registration link.

## Implementation boundaries

Changed: `index.html` main composition and added homepage stylesheet; `src/festival/site.js` homepage content/start branch only.

Added: `src/festival/experience/score.js`, `Experience.js`, `FrameScene.js`, `experience.css`; isolated verification scripts, evidence and reports.

Protected: all intro files/assets/timing/audio/camera logic; all World runtime/assets/gameplay; all other page markup/modules, URLs and registration integration. Existing homepage boot/session/Skip script remains byte-identical. The intro's completion callback is not edited.

## Production acceptance

- Natural intro, Skip and Replay end at the new logo composition with no second timed opening or new loading screen.
- One homepage canvas maximum; no homepage city GLBs; render scheduling settles to zero pending RAF; hidden/menu/intro/offscreen states pause it.
- All six chapters scrub backward and forward; one active semantic panel and chapter indicator; keyboard chapter links move focus to the destination heading.
- Actual event links retain IDs/queries. Pending fields stay pending; submission remains disabled until service configuration is supplied.
- One persistent Quick Browse menu provides direct page access throughout the stage.
- Desktop/tablet/mobile layouts keep text and controls readable, with no horizontal document overflow. Reduced motion, no JavaScript and WebGL failure retain content and links.
- Homepage geometry/material/texture/environment resources are disposed when leaving. World opens directly; returning does not replay Rosie or create duplicate homepage instances.
- No production FPS claim without hardware measurement. Headless timing is diagnostic only.

This is implemented as the complete homepage sequence, not a separate demo route. Further media enrichment depends on actual approved college/festival material; no fictional content is substituted.
