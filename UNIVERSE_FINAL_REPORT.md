# ENVISION — One Universe, Different Worlds

## Scope

Shared navigation and motion were refined without rebuilding the individual pages. No deployment was performed. Existing event, registration, gallery, campus and city data and simulation controllers were retained.

## Changes

- Shared navigation has a smaller local logo, clearer active and hover states, a responsive dialog menu and keyboard focus restoration.
- Native document view transitions provide a spray wipe for Events, comic fragmentation for About, a circular time transition for Schedule, exposure for Gallery, a scan for Registration and a signal wipe for Live Campus. Normal links preserve direct URLs and browser history. Browsers without cross-document transitions navigate normally.
- Shared pointer feedback, a subtly magnetic menu control and one-shot heading reveals respect reduced motion and pointer capabilities. Observers and listeners are released on page disposal.
- The shared footer uses a locally resized logo. The full-resolution source remains available for other artwork.
- Existing page-specific GSAP and Three.js controllers remain in place. No new runtime dependencies were added.

## Verification

- `npm.cmd test` passed 179 of 179 tests. These include city navigation, registration behavior, schedule data, campus map interactions and intro lifecycle tests.
- `node scripts/verify-universe.mjs` passed in headless Edge at 1920×1080, 1366×768, 768×1024 and 390×844. Checks covered menu controls, schedule rendering, registration draft review, gallery filtering and available image expansion, campus room selection and closing, and the World canvas.
- `node scripts/verify-universe-motion.mjs` passed. It observed a native transition and back/forward navigation, a World canvas, and no page errors in the sampled run.
- One campus sample recorded 55 resources, 1,281,881 reported transfer bytes and no broken completed images. Its short requestAnimationFrame sample reported 139 callbacks per second. This is a headless callback measurement and does not establish GPU rendering performance.

## Limitations

- Browser tests used local copies of the installed Three.js and GSAP packages for the CDN imports. Live CDN availability was not tested.
- World direct entry intentionally bypasses the legacy city intro. Intro lifecycle and skip behavior were covered by unit tests, while the browser run verified the canvas without playing the complete cinematic.
- Device emulation does not replace physical touch or GPU testing. Long-running memory profiling and real-device frame pacing remain unmeasured.
- Registration remains governed by the existing configured service and verification state. The browser test reviewed a draft without submitting it.

## Run locally

Use `npm.cmd test`, `node scripts/verify-universe.mjs` and `node scripts/verify-universe-motion.mjs` from the project directory. The browser scripts default to the installed Windows Edge location. Set `ENVISION_BROWSER_PATH` to a Chromium executable if needed.
