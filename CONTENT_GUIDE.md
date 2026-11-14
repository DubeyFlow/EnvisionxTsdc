# ENVISION content publishing and registration contract

The city is the homepage. Store views are mounted by `StoreViews.js` after explicit entry or an explicit Quick Browse action. These data files feed those same views; they do not create a second homepage.

## Current publication state

The project owner confirmed during Phase 7 that the current programme, registration configuration and approved media are still pending. Accordingly, `programme.json` has no events and `registration.json` stays unconfigured. Photographs and films are not substituted with stock images. The registration form cannot accept details in this state.

`data/event.json` is historical prototype **sample copy**, and `data/schedule.json` is the previous empty schema. Neither is used to populate the new current programme. Do not promote prototype event/room names into confirmed information.

## Verified college content

`data/institution.json` records short, paraphrased facts and their sources, checked on 13 November 2026:

- [TSDC About](https://www.tsdcmumbai.in/about.php): establishment, affiliation and government approval.
- [TSDC Contact](https://www.tsdcmumbai.in/contact-us.php): college address and general contact information.
- [Official CSI/ENVISION history](https://www.tsdcmumbai.in/CSI-TSDC.php): historical ENVISION **2025** context. The historical IQAC/CSI attribution is not presented as the current edition's organising team.

The college contact is general institutional contact, not a claimed festival helpdesk. Current organiser names require separate approved records. No unverified facilities, achievements, room layouts or rankings were added.

## Current programme

Edit `data/programme.json`. Keep `events`, `categories` and `organisers` empty until approved information exists. Set `edition` only to the approved edition label. `timezone` defaults to `Asia/Kolkata`.

Event records:

| Field | Contract |
| --- | --- |
| `id` | Unique stable string; reused for registration |
| `status` | Must be `verified` to publish |
| `sourceUrl` | Official HTTPS announcement or approved source |
| `title`, `description` | Approved event name and copy |
| `categoryId` | Matches a category's `id`; categories have `id` and `label` |
| `eligibility` | Approved eligibility, rendered as plain text |
| `rules` | Array of approved rule strings |
| `sessions` | Array of sessions with `start`, optional `end`, `venue`, optional `note` |
| `registration.status` | `open` only after the organiser confirms entry is open; otherwise `closed` or pending |
| `registration.url` | Optional verified HTTPS event-specific registration link |

Session timestamps must be ISO 8601 strings **with an explicit offset or Z**. Timings are formatted in the programme timezone. Undated events remain in Events and are listed as timing pending in Schedule. A venue can be an approved label string or `{ "label": "…", "url": "…" }` with an optional HTTPS reference. Do not map an official venue onto an unverified prototype room.

Only categories containing published events appear in filters. Search, category and date filtering operate on that same dataset. Duplicate IDs and records without a verified status/source are excluded.

Current organisers use `name`, `role`, `status: "verified"` and `sourceUrl`. Their absence produces a pending announcement rather than invented personnel.

## Registration modes

Configure `data/registration.json` only after the official service is supplied.

| Mode | Behaviour |
| --- | --- |
| `unconfigured` | Honest closed state; participant form hidden and disabled; no network submission |
| `external` | Requires `verified: true`, `serviceLabel` and an approved HTTPS `formUrl`. Explicit link opens the official service, which owns event selection, participant details and confirmation. ENVISION does not claim to track that external submission. |
| `api` | Requires `verified: true`, `serviceLabel`, an HTTPS `privacyUrl` and valid `endpoint`. Also requires at least one published event with registration open. Shows selection → participant details → review → submit → confirmed reference or error. |

An API endpoint may be a same-origin `/api/...` path or HTTPS service URL. Private credentials belong on the service's server, never in public JSON or browser source. The static development server intentionally does not accept registration POSTs.

### API request

`POST` JSON, with `Content-Type: application/json` and an `Idempotency-Key` header. Credentials are included only for same-origin requests. A cross-origin service must allow the website's origin and those request headers through CORS.

Payload fields are `eventId`, `name`, `email`, `college`, optional `phone`, and `consent: true`. Client validation checks the selected open event, required lengths, email format, optional phone format and consent. The receiving backend must independently validate eligibility and data, handle any fees itself, and deduplicate requests with the same key.

### Confirmation

A successful response must be 2xx JSON containing `status: "confirmed"` and a non-empty string `reference` (up to 160 characters). A 2xx response alone, a pending response, malformed JSON or an HTTP error never creates a success screen. The reference is displayed only from the service response.

HTTP 422 is treated as rejected details. Network errors, timeout and ambiguous responses explain that confirmation was not received and that the organiser should be checked before another attempt. Retries with unchanged details reuse the same idempotency key. Changed details get a new key. Duplicate clicks are locked while a request is in progress. Leaving the page aborts the browser request, but cannot guarantee that a server has not already accepted it.

No participant data is saved in local/session storage. In-memory review data is discarded when the section is disposed. Local best scores belong to the optional games only.

No real backend or external form is connected yet. Integration tests use isolated fixtures and mocked service responses; they do not register anyone or contact a live endpoint.

## Media

Use `data/media.json`: image records in `slots`, video records in `videos`. Each publishable record requires:

- Unique `id`, actual `src`, `status: "verified"`, `credit`, and `rights` describing the college/rights holder's permission.
- `caption` and a useful image `alt`; supply real image `width` and `height` to reserve layout space.
- Optional image `thumbnail` and `variants`, an array of `{ "src": "…", "width": 640 }`-shaped rendition records. Publish real rendition widths, not invented values.
- Videos may provide a real `poster` and `captions`: `{ "src": "…", "language": "…", "label": "…" }` track records.

Only local `assets/...` paths without traversal or HTTPS URLs are accepted. Supply optimized WebP/AVIF/JPEG photographs, actual responsive sizes, compressed MP4/WebM films and WebVTT captions. No dimensions, thumbnails or captions are fabricated by the client.

Photo thumbnails load lazily and decode asynchronously. Videos are not inserted/loaded until explicitly opened; they use `preload="metadata"`, controls, inline playback and no autoplay. The full-screen viewer supports previous/next, keyboard arrows and Escape. Escape closes the viewer first. Closing it or leaving the store pauses video, removes its source and releases it.

## Games and campus

Only the three complete existing modules are registered as playable in `ArcadePage.js`. A new game needs its own complete mount/destroy contract before it is added to that registry. Entering Arcade does not start a game. Returning to the shelf or city cancels the mounted game's loop and listeners.

The campus viewer now uses the normalized schema in `data/campus-map.json`. Its room schematics and provisional markers remain explicitly unverified demonstrations. Real plans/scans still require college-approved assets and accurate metadata. See [CAMPUS_MAP_GUIDE.md](CAMPUS_MAP_GUIDE.md) for image configuration, normalized hotspots, venue gates, sharing links and the optional 3D contract.

## Local testing

The deployed website remains buildless HTML/CSS/JavaScript. Node/npm are optional development tools, not browser runtime requirements.

```powershell
npm ci --ignore-scripts
npm test
node scripts/serve.mjs
```

`jsdom` is a pinned test-only dependency. DOM tests exercise actual page modules and StoreFlow/DestinationManager return paths. They do not establish rendered layout, native modal top-layer behaviour, decoded media quality, animation appearance or mobile usability. Keep `node_modules`, `.test-cache` and `backups` out of any future public deployment artifact.
