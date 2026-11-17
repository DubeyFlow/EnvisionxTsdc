# BREAK THE FRAME — Part 1

17 November 2026. The latest website brief supersedes the earlier city-as-homepage direction.

## Identity

The user-supplied root logo.png is the identity, used unchanged in the header, campaign poster and footer. Electric blue #0866F5, deep navy #071D45, spray yellow #FFC43D, paper #F5F7FC and midnight #0A0D14 form the palette. Anton, locally licensed under OFL, supplies monumental condensed display typography; the system sans stack supplies readable editorial text. A single local display font is preloaded with font-display: swap.

## Composition

Home: left-aligned monumental headline / right-hand tilted logo poster; blue manifesto with yellow print highlight; three distinct campaign posters; isolated dark world feature; pale campus teaser; yellow participation close. About: editorial masthead, contextual story spread, three full-width CREATE / CONNECT / CHALLENGE compositions, numbered experience directory, final CTA. These creative pillars are not confirmed festival categories or events.

Use asymmetric alignment, flat color, restrained halftone, clipped paper edges, physical-looking offsets and whitespace. No gradient cards, glass panels, particle fields or continuously looping decorations. The cyberpunk world retains its existing independent art direction.

## Motion and interaction

Optional GSAP: approximately 1.1-second midnight/blue/logo opening on the first homepage visit in a session; hero type choreography; poster assembly; IntersectionObserver section reveals; one-shot image depth movement; mobile menu staggering; CSS link arrows and poster hover lift. No forced preloader or input-blocking opening. Content is visible without animation; imports fail softly. Reduced-motion skips GSAP entirely and disables CSS motion. Timelines/observers stop on pagehide.

## Responsive/accessibility

Desktop hero is asymmetric; mobile stacks copy before artwork and turns the poster wall into a vertical sequence. Large type scales with clamp. At 800px navigation becomes a native modal dialog with focus containment, Escape close and focus return. Shared components retain static HTML fallbacks. Skip links, semantic headings, labeled existing forms, high-contrast actions and visible focus states are retained. Campus guide claims stay explicitly future-tense.
