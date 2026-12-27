# ENVISION — HACK THE SYSTEM

Implementation and verification · 13 December 2026

## Result

The website after the original Rosie intro now uses the logo-derived HACK THE SYSTEM identity: monumental editorial typography, angular paper/blue/yellow compositions, a localized interactive artwork shader, reusable BREAK THE FRAME motion, event posters, Memory Scanner, System Timeline and a festival-pass registration presentation. The existing browser-native architecture and routes remain in place. Nothing was deployed.

The Infinite Dimension tunnel, scroll-camera journey and floating event exhibition are disconnected from `site.js`. Their source remains recoverable; neither they nor the older `experience/` composition boot on the homepage. There is no replacement intro or extra loading sequence.

The official logo, original intro code/assets/audio and separate playable World were not edited. A SHA-256 comparison against the pre-change backup passes for all **94 protected files**. Root head scripts and intro boot markup also match the backup. Existing unrelated working-tree changes were preserved rather than reverted.

## Files and responsibilities

| Files | Change |
|---|---|
| `index.html` | New static homepage, manifesto, real-title event discovery, actual World invitation, archive and registration sections |
| `about/index.html`, `events/index.html`, `register/index.html`, `schedule/index.html`, `gallery/index.html`, `experiences/index.html`, `campus-map/index.html` | Shared brand stylesheet and destination-specific editorial labels; URLs retained |
| `src/festival/site.js` | Existing intro completion handoff, new network startup and central-data home posters; abandoned spatial startup removed |
| `src/festival/Events.js` | Category mask transition around the existing filter/detail/history behavior |
| `src/festival/Gallery.js` | Verified-image scanner layer, fullscreen touch swipe and abort-scoped cleanup |
| `src/festival/network/network.css` | Logo palette, desktop/mobile compositions, destination layouts, focus/contrast, masks and reduced-motion rules |
| `src/festival/network/Network.js` | Owned GSAP scores, fine-pointer effects, custom cursor, tag remix, preference/visibility/lifecycle handling |
| `src/festival/network/WarpSurface.js` | One demand-rendered Three.js canvas for selected artwork; localized displacement, quality scaling and GPU disposal |
| `src/festival/network/FilterMotion.js` | Native View Transition filter masks with immediate accessible fallback |
| `src/festival/network/InterfaceSound.js` | Original synthesized, optional gesture-enabled interface sound; mute closes its context |
| `HACK_THE_SYSTEM_DESIGN.md` | Audit, official-logo analysis, tokens, composition rules and static-first review |
| `scripts/verify-hack.mjs`, `scripts/verify-hack-lifecycle.mjs`, `scripts/profile-hack.mjs`, `scripts/capture-hack.mjs` | Repeatable local regression, lifecycle, measurement and screenshot checks |

`Registration.js`, `EventData.js`, the registration service, central event/media data, all city systems, World HTML and all intro source/assets remain unchanged by this task.

## Design and runtime behavior

The actual logo supplies chalk `#FBFCFD`, navy `#03275C`, electric blue `#046AF8`, paint yellow `#FBBC3C` and ice blue `#8CD4FC`. The image is reused unchanged. Existing licensed local fonts and an existing World screenshot are used; no new external art, photographs, audio or models were downloaded.

The complete static homepage was reviewed at desktop and mobile sizes before the motion modules were implemented. Subsequent review corrected action/badge spacing, an overlong archive word, mobile title/tag overlap and yellow-on-blue contrast. Mobile reflows artwork, posters, actions and navigation rather than shrinking the desktop composition.

Essential text and navigation remain DOM content. Four frame fragments separate and reconstruct through a scroll-scrubbed GSAP score without trapping scrolling. Event posters use small perspective changes and selected artwork displacement. Category filtering preserves keyboard input, data and browser history. Brief geometric page transitions use native View Transitions where available and normal navigation elsewhere.

The shader is lazy-created only over selected artwork on Home/Events with a fine pointer. Forms and gallery do not import the homepage Three.js effect. Touch/reduced-motion visitors receive the static design; live preference changes release and recreate owned effects safely. A disconnected poster texture cache is pruned. Hidden pages pause work; page exit releases textures, geometry, renderer, audio and listeners. The artwork returns to rest without an idle render loop. Context loss or unavailable WebGL leaves the original artwork and actions usable.

The custom cursor is disabled on touch and reduced motion and hidden during the original intro. Interface sound starts off and requires an explicit gesture. The optional reversible tag remix never gates content.

## Actual verification

| Check | Result |
|---|---|
| `node --test tests/*.test.mjs` | **148 passed**, zero failures; existing car, navigation, store, content and registration tests included |
| `node scripts/verify-hack.mjs` | **13 groups passed**, no captured console/page errors |
| `node scripts/verify-hack-lifecycle.mjs` | **5 groups passed**, no captured page errors |
| Automated WCAG A/AA scans | **14 scans, zero reported violations** across eight desktop routes and six mobile routes |
| Responsive checks | Six page layouts at 390×844, plus homepage at 320×740, 360×740, 768×1024, 1280×720 and 844×390; no horizontal overflow |
| Final static captures | Desktop/mobile full-page images saved; mobile hero tag clears the headline after the final spacing correction |
| Original intro | Natural completion, sound toggle, Escape, Replay and immediate Skip exercised; one website runtime retained |
| Website flows | Event search/filter/detail/back, schedule pending-day filter, registration validation/draft/disabled submission, mobile menu and optional sound/remix exercised |
| Existing World | Direct entry without old World intro, actual W movement, cockpit switch, HQ store open/exit and website return exercised |
| Gallery with test-only media | Scanner, fullscreen opening, keyboard next/Escape and touch swipe exercised using request-intercepted fixtures; production manifest unchanged |
| Resource release before World | Zero remaining homepage geometries, textures, pending RAFs or shader canvases |
| Failure/lifecycle behavior | Live reduced motion, context loss and unavailable WebGL exercised |
| Preservation | 94 protected hashes unchanged; original root head scripts and intro boot identical |

The latest isolated shader diagnostic used a headless 1440×1000 browser on ANGLE/NVIDIA RTX 3050. Across 179 frame intervals, median was **6.9 ms** and p95 **7.2 ms**; the active artwork used **one draw call, two triangles, one geometry and one texture** at DPR 1. Pending RAF count after settling was zero. These are local headless diagnostics, not a physical-device FPS certification or whole-city performance measurement. Values are recorded in `artifacts/hack/performance.json`.

Browser automation used the existing isolated Brave/Playwright harness after the in-app browser bridge was unavailable. The harness served local copies of the existing Three.js/GSAP versions for CDN requests. Live CDN delivery, Safari/Firefox and physical touch devices were not certified in this run. Automated accessibility scans supplement the keyboard checks; they are not a complete assistive-technology audit. World source is protected, but a new manual run of every Auto Drive route and every store was outside this website-only change.

## Content still awaiting official supply

- BGMI and VALORANT are the two confirmed titles. Dates, times, rules, team sizes, fees, prizes and venues remain explicitly pending. Interfaces use the existing centralized records.
- Registration validation and draft preview work. The existing backend remains unconfigured, actual submission is disabled and no successful registration is simulated.
- Approved festival photographs/videos are absent. The production gallery shows clearly labeled pending spaces. Scanner/viewer behavior is implemented and fixture-tested, ready for approved entries in the existing media manifest.
- Campus Map remains the existing temporary page; no real campus layout was invented.

## Evidence and recovery

Screenshots: [desktop hero](artifacts/hack/final-desktop.png), [desktop full page](artifacts/hack/final-desktop-full.png), [mobile full page](artifacts/hack/final-mobile.png), [mobile hero](artifacts/hack/final-mobile-hero.png), [registration](artifacts/hack/registration.png), [schedule](artifacts/hack/schedule.png). The gallery fixture screenshot is explicitly test media, not a festival photograph.

Machine-readable evidence: `artifacts/hack/browser-report.json`, `lifecycle-report.json`, `performance.json`, `preservation.json` and `logo-palette.json`. Initial static reviews are retained as `static-1440.png` and `static-390.png`.

Pre-change backup: `backups/hack-the-system-2026-12-13/` contains the original page markup, complete prior festival source and protected hash manifest. Recovery should compare and restore only the relevant files from this backup, preserving unrelated work. No repository-wide reset, cleanup or deployment was performed.
