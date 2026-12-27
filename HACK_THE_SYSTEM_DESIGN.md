# ENVISION — HACK THE SYSTEM

Design system and implementation audit · 13 December 2026

## Audit and preservation

The existing project remains browser-native static HTML/CSS/ES modules, Three.js r170 and GSAP 3.12.5. Root pages use shared navigation, central event records, validated registration and a verified-media gate. `/world/` is a separate playable city. The original Rosie intro uses `prepareHome` and `escape:finished`, with its original logo handoff and session controls.

The abandoned `src/festival/spatial/` modules created the scroll-controlled camera, architectural tunnel and floating exhibition. The new startup imports none of them. The files remain recoverable and unreferenced by the website entry point. No Memory Dimension had been implemented. The older `experience/` composition is likewise inactive; no blind repository revert was used.

Backup: `backups/hack-the-system-2026-12-13/`, containing all edited page markup and the complete pre-change festival source. Its protected manifest retains the intro runtime/assets, city runtime/World HTML, central data, registration service and official logo. Existing unrelated uncommitted work was preserved.

## Logo analysis

The actual `logo.png` was viewed and sampled before design. It is 8423×3220. Its personality comes from tightly packed, heavy, slanted letterforms; irregular angular terminals; thick navy outlines and extruded shadows; electric-blue edging; pale-blue internal cuts; yellow paint strokes; and drips. It is graffiti artwork, not a terminal wordmark or a generic geometric sci-fi font.

Opaque exact colors in a 1000px analysis sample, recorded in `artifacts/hack/logo-palette.json`:

| Token | Sampled color | Use |
|---|---|---|
| Chalk | `#FBFCFD` | Editorial paper and main type |
| Deep | `#03275C` | Outline-inspired surfaces, navigation and body ink |
| Electric | `#046AF8` | Architectural cuts, posters and activation |
| Paint | `#FBBC3C` | Actions, tags and manifesto |
| Ice | `#8CD4FC` | Secondary type and fine graphics |

Sampling identifies representative flat colors; antialiasing creates nearby values. The official image is neither recolored nor regenerated. No purple palette was introduced.

## Composition and interaction rules

- Display: existing locally licensed Anton/EnvisionDisplay. Its compressed heavy strokes support the logo without imitating its proprietary hand lettering. Body/navigation: locally licensed Space Grotesk. Distress remains in the actual logo, not body text.
- Layout: broad editorial fields, 4–6vw gutters, 60–100px section spacing, asymmetrical poster placements, hard corners and clipped angular terminals. Large type is balanced by concise 13–18px supporting copy. Mobile reflows the artwork and actions into its own composition.
- The hero has a monumental three-line title, real branding and city-image artwork. The logo remains a separate, crisp DOM image. WebGL only affects selected artwork; essential text/actions remain HTML.
- Four angular corner fragments form a reusable signature frame. Native scroll scrubs a paused GSAP score to separate and reconstruct those fragments. Poster category changes reveal through a short geometric mask; no scroll trapping or second timed opening.
- Event graphics use the actual title/category and original crosshair/diagonal compositions. The shared central data controls filters and URLs. No fabricated rules, dates, fees, venues or prizes are supplied.
- Gallery scanner: grayscale base plus a cursor-positioned full-color circular reveal and a fine scanning line. Mobile uses the original full-color image and touch viewer controls. It is only applied to verified media; no festival photographs have been supplied in production.
- Schedule uses a practical vertical rail, emphasized time/status and interactive markers. Registration retains the real form, validation, service contract and disabled pending submission, with a new brand treatment.
- Navigation remains visible and direct. Native View Transitions use quick angular masks; unsupported/reduced-motion browsers navigate normally. A lightweight custom pointer uses an angular corner and contextual label, with native input cursors and no touch/reduced-motion cursor.
- Optional interface sound is original synthesis, off by default, enabled only by a user gesture. The existing intro sound is independent and unchanged. A single optional tag remix changes graphic treatment; it never gates content.

## Static-first review

The complete homepage was rendered at 1440×1000 and 390×844 in reduced motion before the motion modules were implemented. `artifacts/hack/static-1440.png` and `static-390.png` record that review. The badge/action overlap and overlong archive word were subsequently corrected. The design remains complete with motion disabled, missing WebGL or JavaScript disabled.

## Asset and content limits

No external artwork, models, photographs, audio files or fonts were downloaded for this task. The actual logo, licensed existing fonts and existing World screenshot are reused. Shader surfaces and poster symbols are authored in code. Approved festival photographs/films remain absent. BGMI and VALORANT are confirmed titles; their detailed programme and registration backend remain pending. Those limitations are presented plainly rather than disguised as finished content.
