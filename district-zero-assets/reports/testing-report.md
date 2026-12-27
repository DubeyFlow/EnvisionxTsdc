# District Zero testing report

## Functional verification

- **172 Node tests passed.** The calibrated road simulation exercised 176 A* routes, all eight parking bays, cross-street and diagonal approaches, and the existing 120 km/h collision checks. The source master’s checksum still matches the original. The test that formerly required the retired city renderer now checks District Zero and the shared road envelopes. [Unit output](../../artifacts/district-zero/unit.txt)
- **10 Chromium browser checks passed with zero application and console errors.** The checks exercised free driving, both cameras, reset, an actual Auto Drive arrival, the eight physical entrance links and return-to-car positions and camera modes, touch driving, the camera switch, WebGL fallback, and pause and resume with one city canvas. Sound opted in and muted. Lift access, PNG downloads and bounded view controls worked. [Browser report](../../artifacts/district-zero/browser-report.json)
- The standalone preview loaded compressed assets, switched its lighting and wireframe and played an existing pedestrian’s animation. The browser suite observed the original Signalverse handoff and Skip, the Blue Dimension homepage, the Level 06 renderer and the Room 602 finder. The local fixture used actual source files and mocked transport for the project’s CDN dependencies.
- The preservation audit compared **163 SHA-256 hashes** covering protected site sources, data, map, intro, vehicle, and navigation files. The camera framing change after the full run received a separate gameplay smoke test with the same authored district and lift control. [Final framing smoke test](../../artifacts/district-zero/smoke.json)

## Performance

Local headless Chromium, 1440 × 900, DPR 1. These are warmed samples from a representative parked view after 15 warm-up intervals. Each row records a 30-interval sample. The triangle and draw counts include shadows where enabled. Texture estimates come from resource formats and dimensions, including preserved assets.

| Preset | Mean render Hz | p95 render interval | Draw calls | Triangles | Estimated texture data | Shadows |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Performance | 59.5 | 22.2 ms | 46 | 33,958 | 127.0 MB | Off |
| Balanced | 59.5 | 21.0 ms | 47 | 31,940 | 127.0 MB | 1,024 px |
| High | 60.0 | 21.1 ms | 62 | 37,598 | 135.4 MB | 2,048 px |

An earlier cold-switch run showed a substantial High-preset startup stall. Automatic now begins on Balanced and keeps adaptive pixel ratio. The High measurements exclude initialization. These samples describe the local test view. Physical mobile hardware, Safari, throttled networks, long-session GPU memory and full-route FPS targets remain unverified.

## Visual evidence

[All compositions](../../artifacts/district-zero/contact-sheet.png) · [Arrival](../../artifacts/district-zero/01-spawn.png) · [The Frame](../../artifacts/district-zero/02-plaza.png) · [Guardian](../../artifacts/district-zero/03-guardian.png) · [Observation deck](../../artifacts/district-zero/11-observation-deck.png) · [Reality Break](../../artifacts/district-zero/13-reality-break.png) · [Mobile](../../artifacts/district-zero/15-mobile.png) · [Developer preview](../../artifacts/district-zero/asset-preview.png)
